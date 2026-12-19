import fs from 'fs';
import { createRequire } from 'module';
import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const firebaseConfig = require('../firebase-applet-config.json');

function initAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (serviceAccountJson) {
    let parsed;
    try {
      parsed = JSON.parse(serviceAccountJson);
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
    }
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath) {
    if (!fs.existsSync(credPath)) {
      throw new Error(`Service account file not found at GOOGLE_APPLICATION_CREDENTIALS: ${credPath}`);
    }
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
    } catch {
      throw new Error('The file at GOOGLE_APPLICATION_CREDENTIALS is not valid JSON.');
    }
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  throw new Error(
    'Missing Firebase Admin credentials. Set GOOGLE_APPLICATION_CREDENTIALS (path to your downloaded service account JSON) or FIREBASE_SERVICE_ACCOUNT_JSON before running this script.'
  );
}

function parseUidArg() {
  const args = process.argv.slice(2);
  const uidFlagIdx = args.indexOf('--uid');
  const raw =
    uidFlagIdx !== -1 && args[uidFlagIdx + 1]
      ? args[uidFlagIdx + 1]
      : args[0] && !args[0].startsWith('--')
      ? args[0]
      : process.env.TARGET_ADMIN_UID || '';

  const uid = String(raw).trim();
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error(
      'Please provide a valid existing Firebase User UID.\nUsage: node scripts/promote-super-admin.mjs <USER_UID>'
    );
  }
  return uid;
}

async function main() {
  const uid = parseUidArg();
  const projectId = firebaseConfig.projectId;
  console.log(`\n=== Promote Existing User to Super Admin (${projectId}) ===`);
  console.log(`Target UID: ${uid}\n`);

  const app = initAdminApp();
  const auth = getAuth(app);
  const db = getFirestore(app);

  // Strict lookup only: NEVER creates a duplicate user and NEVER changes password.
  let userRecord;
  try {
    userRecord = await auth.getUser(uid);
  } catch (err) {
    if (err && err.code === 'auth/user-not-found') {
      throw new Error(
        `No existing Firebase Auth user found with UID "${uid}". Aborting (this script never creates duplicate users).`
      );
    }
    throw err;
  }

  if (userRecord.disabled) {
    throw new Error(`User "${uid}" is currently disabled. Enable the account in Firebase Console first.`);
  }

  if (!userRecord.email) {
    throw new Error(`User "${uid}" does not have an Email/Password email address.`);
  }

  // Ensure email verification is satisfied without altering password or email.
  if (!userRecord.emailVerified) {
    userRecord = await auth.updateUser(uid, { emailVerified: true });
    console.log('✓ Marked emailVerified = true (password unchanged)');
  } else {
    console.log('✓ Email is already verified');
  }

  // Merge custom claims so unrelated claims remain intact while enforcing super_admin.
  const existingClaims = userRecord.customClaims || {};
  const nextClaims = {
    ...existingClaims,
    admin: true,
    role: 'super_admin',
  };
  await auth.setCustomUserClaims(uid, nextClaims);
  console.log('✓ Set custom claims: { admin: true, role: "super_admin" }');

  // Create or merge /admins/{uid} document (preserving createdAt if it already exists).
  const nowIso = new Date().toISOString();
  const adminRef = db.collection('admins').doc(uid);
  const existingAdminSnap = await adminRef.get();
  const existingData = existingAdminSnap.exists ? existingAdminSnap.data() : null;

  await adminRef.set(
    {
      uid,
      email: userRecord.email.toLowerCase(),
      role: 'super_admin',
      isActive: true,
      emailVerified: true,
      createdAt: existingData?.createdAt || nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );
  console.log(`✓ Wrote /admins/${uid} with isActive: true, role: "super_admin"`);

  // Revoke existing refresh tokens so fresh ID token claims apply on next sign-in.
  await auth.revokeRefreshTokens(uid);
  console.log('✓ Revoked old refresh tokens (sign out and sign back in at /admin to load new claims)');

  // Read back and verify both Auth record and Firestore document.
  const verifiedUser = await auth.getUser(uid);
  const verifiedDoc = await adminRef.get();
  console.log('\n--- Verification ---');
  console.log(`UID:           ${verifiedUser.uid}`);
  console.log(`Email:         ${verifiedUser.email}`);
  console.log(`EmailVerified: ${verifiedUser.emailVerified}`);
  console.log(`CustomClaims:  ${JSON.stringify(verifiedUser.customClaims)}`);
  console.log(`Firestore Doc: ${JSON.stringify(verifiedDoc.data())}`);
  console.log('\nDone! No duplicate user was created and your password was not changed.\n');
}

main().catch((err) => {
  console.error('\nFailed:', err?.message || err);
  process.exit(1);
});
