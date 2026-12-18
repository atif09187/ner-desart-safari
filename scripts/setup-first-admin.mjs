import fs from 'fs';
import { createRequire } from 'module';
import readline from 'readline';
import { initializeApp, cert, applicationDefault, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const firebaseConfig = require('../firebase-applet-config.json');

function initAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath && fs.existsSync(credPath)) {
    const parsed = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  });
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

async function main() {
  console.log(`\n=== First Admin Setup (${firebaseConfig.projectId}) ===\n`);

  const emailArg = process.argv[2] || process.env.FIRST_ADMIN_EMAIL || '';
  const passwordArg = process.argv[3] || process.env.FIRST_ADMIN_PASSWORD || '';

  const email = (emailArg || (await ask('Admin email address: '))).trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('A valid admin email address is required.');
  }

  const app = initAdminApp();
  const auth = getAuth(app);
  const db = getFirestore(app);

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`Found existing Firebase Auth user: ${userRecord.uid}`);
    if (!userRecord.emailVerified) {
      userRecord = await auth.updateUser(userRecord.uid, { emailVerified: true });
      console.log('✓ Marked emailVerified = true');
    }
  } catch (err) {
    if (err && err.code === 'auth/user-not-found') {
      const password =
        passwordArg || (await ask('Password for new admin user (min 8 chars): '));
      if (!password || password.length < 8) {
        throw new Error('Password must be at least 8 characters.');
      }
      userRecord = await auth.createUser({
        email,
        password,
        emailVerified: true,
        displayName: 'Safari Super Admin',
      });
      console.log(`✓ Created Firebase Auth user: ${userRecord.uid}`);
    } else {
      throw err;
    }
  }

  // Assign secure custom claims
  await auth.setCustomUserClaims(userRecord.uid, {
    admin: true,
    role: 'super_admin',
  });
  console.log('✓ Assigned custom claims { admin: true, role: "super_admin" }');

  // Register in /admins/{uid} for Firestore RBAC lookup and audit trail
  const nowIso = new Date().toISOString();
  await db.collection('admins').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email,
      role: 'super_admin',
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );
  console.log(`✓ Saved /admins/${userRecord.uid} in Firestore`);
  console.log('\nSetup complete! You can now sign in at /admin with this email and password.\n');
}

main().catch((err) => {
  console.error('\nFailed to configure first admin:', err?.message || err);
  process.exit(1);
});
