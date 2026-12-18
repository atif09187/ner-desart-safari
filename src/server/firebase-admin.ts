import fs from 'fs';
import { createRequire } from 'module';
import { App, applicationDefault, cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const firebaseConfig = require('../../firebase-applet-config.json');

let cachedApp: App | null = null;
let hasServiceCredentials = false;

export function getFirebaseAdminApp(): App {
  if (cachedApp) return cachedApp;
  if (getApps().length) {
    cachedApp = getApp();
    return cachedApp;
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || '').trim();
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

  if (saJson) {
    try {
      const parsed = JSON.parse(saJson);
      hasServiceCredentials = true;
      cachedApp = initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id || projectId,
      });
      return cachedApp;
    } catch {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[Firebase Admin] Invalid server credential payload.');
      }
    }
  }

  if (credPath && fs.existsSync(credPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
      hasServiceCredentials = true;
      cachedApp = initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id || projectId,
      });
      return cachedApp;
    } catch {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[Firebase Admin] Failed to load server credential file.');
      }
    }
  }

  // Note: Initializing with projectId alone supports verifyIdToken(idToken)
  // on any project without IAM credentials!
  try {
    if (process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT) {
      cachedApp = initializeApp({
        credential: applicationDefault(),
        projectId,
      });
    } else {
      cachedApp = initializeApp({ projectId });
    }
  } catch {
    cachedApp = initializeApp({ projectId });
  }
  return cachedApp;
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}

export function hasFirebaseServiceCredentials(): boolean {
  getFirebaseAdminApp();
  return hasServiceCredentials;
}

export function getFirebaseAdminFirestore(): Firestore | null {
  if (!hasFirebaseServiceCredentials()) {
    return null;
  }
  return getFirestore(getFirebaseAdminApp());
}

export interface VerifiedFirebaseAdmin {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  emailVerified: boolean;
}

export async function verifyFirebaseAdminToken(
  idToken: string
): Promise<VerifiedFirebaseAdmin | null> {
  if (!idToken || idToken.split('.').length !== 3) {
    return null;
  }
  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded || !decoded.uid) return null;

    const claims = decoded as Record<string, unknown>;
    const isClaimAdmin =
      claims.admin === true ||
      claims.role === 'super_admin' ||
      claims.role === 'offer_admin';

    let resolvedRole: VerifiedFirebaseAdmin['role'] =
      claims.role === 'offer_admin'
        ? 'offer_admin'
        : claims.role === 'analyst'
        ? 'analyst'
        : 'super_admin';

    if (!isClaimAdmin) {
      // Check /admins/{uid} if Admin Firestore credentials are available
      const fsDb = getFirebaseAdminFirestore();
      if (fsDb) {
        const snap = await fsDb.collection('admins').doc(decoded.uid).get();
        const data = snap.data();
        if (!snap.exists || data?.isActive !== true) {
          return null;
        }
        if (data?.role === 'offer_admin' || data?.role === 'analyst' || data?.role === 'super_admin') {
          resolvedRole = data.role;
        }
      } else {
        return null;
      }
    }

    return {
      uid: decoded.uid,
      email: String(decoded.email || ''),
      role: resolvedRole,
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    return null;
  }
}

export function getFirebaseProjectId(): string {
  return (process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || '').trim();
}
