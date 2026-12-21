import { cert, getApp, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const AUTH_APP_NAME = 'ddst-auth-verify';
const FIRESTORE_APP_NAME = 'ddst-firestore-admin';

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    ''
  ).trim();
}

export function getFirebaseDatabaseId(): string | undefined {
  const raw = (
    process.env.FIREBASE_DATABASE_ID ||
    process.env.VITE_FIREBASE_DATABASE_ID ||
    ''
  ).trim();
  if (!raw || raw === '(default)') return undefined;
  return raw;
}

function getConfiguredAdminEmail(): string {
  return (process.env.FIREBASE_ADMIN_EMAIL || '').trim().toLowerCase();
}

function normalizePrivateKey(raw: string): string {
  const trimmed = raw.trim();
  const unquoted =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ? trimmed.slice(1, -1)
      : trimmed;
  return unquoted.replace(/\\n/g, '\n');
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const normalizedJson =
        (rawJson.startsWith('"') && rawJson.endsWith('"')) ||
        (rawJson.startsWith("'") && rawJson.endsWith("'"))
          ? rawJson.slice(1, -1)
          : rawJson;
      const parsed = JSON.parse(normalizedJson) as Record<string, unknown>;
      const projectId = String(parsed.project_id || parsed.projectId || '').trim();
      const clientEmail = String(parsed.client_email || parsed.clientEmail || '').trim();
      const privateKeyRaw = String(parsed.private_key || parsed.privateKey || '').trim();
      if (projectId && clientEmail && privateKeyRaw) {
        return {
          projectId,
          clientEmail,
          privateKey: normalizePrivateKey(privateKeyRaw),
        };
      }
    } catch {
      console.warn('[FirebaseAdmin] Invalid FIREBASE_SERVICE_ACCOUNT_JSON format; falling back safely.');
    }
  }

  const projectId = getFirebaseProjectId();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKeyRaw = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
  if (projectId && clientEmail && privateKeyRaw) {
    return {
      projectId,
      clientEmail,
      privateKey: normalizePrivateKey(privateKeyRaw),
    };
  }

  return null;
}

/**
 * True when server-side Firebase Admin SDK credentials are configured via environment variables
 * (either FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY).
 */
export function hasFirebaseServerCredentials(): boolean {
  return Boolean(parseServiceAccountFromEnv());
}

/**
 * True when either FIREBASE_PROJECT_ID (for ID token verification) or full service account credentials are available.
 */
export function isFirebaseTokenVerificationConfigured(): boolean {
  return Boolean(getFirebaseProjectId() || parseServiceAccountFromEnv());
}

let cachedAuthApp: App | null = null;
let cachedAuthClient: Auth | null = null;

function getVerificationAuth(): Auth | null {
  const projectId = getFirebaseProjectId() || parseServiceAccountFromEnv()?.projectId || '';
  if (!projectId) return null;
  if (cachedAuthClient) return cachedAuthClient;
  const existing = getApps().find((a) => a.name === AUTH_APP_NAME);
  if (existing) {
    cachedAuthApp = existing;
  } else {
    cachedAuthApp = initializeApp({ projectId }, AUTH_APP_NAME);
  }
  cachedAuthClient = getAuth(cachedAuthApp);
  return cachedAuthClient;
}

let cachedFirestoreApp: App | null = null;
let cachedFirestoreClient: Firestore | null = null;
let cachedFirestoreKey = '';

/**
 * Returns a Firestore Admin SDK instance ONLY when explicit service account credentials
 * are supplied via environment variables.
 */
export function getFirebaseAdminFirestore(): Firestore | null {
  const sa = parseServiceAccountFromEnv();
  if (!sa) return null;
  const dbId = getFirebaseDatabaseId();
  const key = `${sa.projectId}::${sa.clientEmail}::${dbId || '(default)'}`;
  if (cachedFirestoreClient && cachedFirestoreKey === key) {
    return cachedFirestoreClient;
  }
  const existing = getApps().find((a) => a.name === FIRESTORE_APP_NAME);
  if (existing) {
    cachedFirestoreApp = existing;
  } else {
    cachedFirestoreApp = initializeApp(
      {
        credential: cert(sa),
        projectId: sa.projectId,
      },
      FIRESTORE_APP_NAME
    );
  }
  cachedFirestoreClient = dbId
    ? getFirestore(cachedFirestoreApp, dbId)
    : getFirestore(cachedFirestoreApp);
  cachedFirestoreKey = key;
  return cachedFirestoreClient;
}

export interface VerifiedFirebaseAdmin {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  emailVerified: boolean;
}

const VALID_ROLES = new Set<VerifiedFirebaseAdmin['role']>([
  'super_admin',
  'offer_admin',
  'analyst',
]);

/**
 * Verifies a Firebase Auth ID token and resolves admin role from custom claims,
 * Firestore admins/{uid} (when Admin SDK credentials are configured), or optional FIREBASE_ADMIN_EMAIL.
 */
export async function verifyFirebaseAdminToken(
  idToken: string
): Promise<VerifiedFirebaseAdmin | null> {
  if (!idToken || idToken.split('.').length !== 3) {
    return null;
  }
  const auth = getVerificationAuth();
  if (!auth) return null;

  try {
    const decoded = await auth.verifyIdToken(idToken, false);
    const email = String(decoded.email || '').trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    if (!email || !emailVerified) {
      return null;
    }

    const db = getFirebaseAdminFirestore();
    const configuredAdminEmail = getConfiguredAdminEmail();

    if (db) {
      const adminRef = db.collection('admins').doc(decoded.uid);
      const snap = await adminRef.get();
      if (snap.exists) {
        const data = snap.data() as { role?: string; isActive?: boolean } | undefined;
        if (!data || data.isActive !== true) return null;
        const role = String(data.role || '').trim() as VerifiedFirebaseAdmin['role'];
        if (!VALID_ROLES.has(role)) return null;
        return {
          uid: decoded.uid,
          email,
          role,
          emailVerified: true,
        };
      }

      if (configuredAdminEmail && email === configuredAdminEmail) {
        const nowIso = new Date().toISOString();
        try {
          await adminRef.create({
            email,
            role: 'super_admin',
            isActive: true,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        } catch {
          // Concurrent bootstrap race — safe to ignore if document was just created.
        }
        return {
          uid: decoded.uid,
          email,
          role: 'super_admin',
          emailVerified: true,
        };
      }
    } else if (configuredAdminEmail && email === configuredAdminEmail) {
      return {
        uid: decoded.uid,
        email,
        role: 'super_admin',
        emailVerified: true,
      };
    }

    const claimRole = String((decoded as Record<string, unknown>).role || '').trim() as VerifiedFirebaseAdmin['role'];
    if (VALID_ROLES.has(claimRole)) {
      return {
        uid: decoded.uid,
        email,
        role: claimRole,
        emailVerified: true,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export { getApp };
