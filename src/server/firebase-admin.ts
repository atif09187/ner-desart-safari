import { cert, getApp, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const AUTH_APP_NAME = 'ddst-auth-verify';
const FIRESTORE_APP_NAME = 'ddst-firestore-admin';

export interface FirebaseAdminDiagnostics {
  projectIdConfigured: boolean;
  databaseId: string;
  credentialSource: 'service_account_json' | 'separate_env_vars' | 'none';
  credentialsPresent: boolean;
  firestoreReady: boolean;
  authReady: boolean;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
}

const diagnostics: FirebaseAdminDiagnostics = {
  projectIdConfigured: false,
  databaseId: '(default)',
  credentialSource: 'none',
  credentialsPresent: false,
  firestoreReady: false,
  authReady: false,
  lastErrorCode: null,
  lastErrorMessage: null,
};

function recordAdminError(code: string, message: string) {
  diagnostics.lastErrorCode = code;
  diagnostics.lastErrorMessage = message;
  console.error(
    `[FirebaseAdmin] errorCode=${code} message=${message} source=${diagnostics.credentialSource} db=${diagnostics.databaseId}`
  );
}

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

function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizePrivateKey(raw: string): string {
  let key = stripSurroundingQuotes(raw);
  // Handle single- or double-escaped newlines common in Vercel env UI pastes
  key = key.replace(/\\\\r\\\\n/g, '\n').replace(/\\\\n/g, '\n');
  key = key.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n');
  key = key.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return key.trim();
}

function isValidPemPrivateKey(key: string): boolean {
  return (
    key.includes('-----BEGIN') &&
    key.includes('PRIVATE KEY-----') &&
    key.includes('-----END')
  );
}

function tryParseJsonServiceAccount(rawJson: string): Record<string, unknown> | null {
  const candidates: string[] = [];
  const trimmed = stripSurroundingQuotes(rawJson);
  candidates.push(trimmed);

  // Support base64-encoded service account JSON (sometimes used on Vercel)
  if (!trimmed.startsWith('{') && /^[A-Za-z0-9+/=_\-\s]+$/.test(trimmed) && trimmed.length > 64) {
    try {
      const decoded = Buffer.from(trimmed.replace(/\s+/g, ''), 'base64').toString('utf8').trim();
      if (decoded.startsWith('{')) {
        candidates.push(decoded);
      }
    } catch {
      // Ignore base64 decode errors
    }
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as Record<string, unknown>;
    } catch {
      // Retry with escaped literal newlines inside private_key strings
      try {
        const fixed = candidate.replace(/\r?\n/g, '\\n');
        return JSON.parse(fixed) as Record<string, unknown>;
      } catch {
        // Continue
      }
    }
  }
  return null;
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  diagnostics.projectIdConfigured = Boolean(getFirebaseProjectId());
  diagnostics.databaseId = getFirebaseDatabaseId() || '(default)';
  const clientProject = (process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const serverProject = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientDb = (process.env.VITE_FIREBASE_DATABASE_ID || '').trim() || '(default)';
  const serverDb = (process.env.FIREBASE_DATABASE_ID || '').trim() || clientDb;
  if ((clientProject && serverProject && clientProject !== serverProject) ||
      (process.env.VITE_FIREBASE_DATABASE_ID && clientDb !== serverDb)) {
    recordAdminError('firebase_config_mismatch', 'Firebase client and server must use the same project and database.');
    return null;
  }

  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    diagnostics.credentialSource = 'service_account_json';
    const parsed = tryParseJsonServiceAccount(rawJson);
    if (!parsed) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        'invalid_service_account_json',
        'FIREBASE_SERVICE_ACCOUNT_JSON could not be parsed as valid JSON (or base64 JSON).'
      );
      return null;
    }
    const projectId = String(parsed.project_id || parsed.projectId || getFirebaseProjectId() || '').trim();
    const clientEmail = String(parsed.client_email || parsed.clientEmail || '').trim();
    const privateKeyRaw = String(parsed.private_key || parsed.privateKey || '').trim();
    const privateKey = normalizePrivateKey(privateKeyRaw);
    if (!projectId || !clientEmail || !privateKey) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        'incomplete_service_account_json',
        'FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id, client_email, or private_key.'
      );
      return null;
    }
    if (!isValidPemPrivateKey(privateKey)) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        'invalid_private_key_pem',
        'FIREBASE_SERVICE_ACCOUNT_JSON private_key is not a valid PEM private key.'
      );
      return null;
    }
    diagnostics.projectIdConfigured = true;
    diagnostics.credentialsPresent = true;
    const configuredProject = getFirebaseProjectId();
    if (configuredProject && configuredProject !== projectId) {
      recordAdminError('project_id_mismatch', 'Firebase service account and configured project IDs must match.');
      return null;
    }
    return { projectId, clientEmail, privateKey };
  }

  const projectId = getFirebaseProjectId();
  const clientEmail = stripSurroundingQuotes(process.env.FIREBASE_CLIENT_EMAIL || '');
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY || '';
  if (clientEmail || privateKeyRaw.trim()) {
    diagnostics.credentialSource = 'separate_env_vars';
    diagnostics.credentialsPresent = true;
    if (!projectId || !clientEmail || !privateKeyRaw.trim()) {
      recordAdminError(
        'incomplete_separate_env_vars',
        'FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY must all be set together.'
      );
      return null;
    }
    const privateKey = normalizePrivateKey(privateKeyRaw);
    if (!isValidPemPrivateKey(privateKey)) {
      recordAdminError(
        'invalid_private_key_pem',
        'FIREBASE_PRIVATE_KEY is not a valid PEM private key (check \\n escapes and full BEGIN/END lines).'
      );
      return null;
    }
    return { projectId, clientEmail, privateKey };
  }

  diagnostics.credentialSource = 'none';
  diagnostics.credentialsPresent = false;
  diagnostics.lastErrorCode = 'missing_credentials';
  diagnostics.lastErrorMessage =
    'Set FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY).';
  return null;
}

export function getFirebaseAdminDiagnostics(): FirebaseAdminDiagnostics {
  const sa = parseServiceAccountFromEnv();
  return {
    ...diagnostics,
    projectIdConfigured: Boolean(getFirebaseProjectId() || sa?.projectId),
    databaseId: getFirebaseDatabaseId() || '(default)',
  };
}

/**
 * True when server-side Firebase Admin SDK credentials are validly configured via environment variables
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
  const serviceAccount = parseServiceAccountFromEnv();
  const projectId = serviceAccount?.projectId || '';
  if (!projectId || !serviceAccount) return null;
  if (cachedAuthClient) return cachedAuthClient;
  try {
    const existing = getApps().find((a) => a.name === AUTH_APP_NAME);
    if (existing) {
      cachedAuthApp = existing;
    } else {
      cachedAuthApp = initializeApp({ projectId, credential: cert(serviceAccount) }, AUTH_APP_NAME);
    }
    cachedAuthClient = getAuth(cachedAuthApp);
    diagnostics.authReady = true;
    return cachedAuthClient;
  } catch (err) {
    diagnostics.authReady = false;
    recordAdminError(
      'auth_init_failed',
      err instanceof Error ? err.message : 'Unable to initialize Firebase Auth verifier.'
    );
    return null;
  }
}

let cachedFirestoreApp: App | null = null;
let cachedFirestoreClient: Firestore | null = null;
let cachedFirestoreKey = '';

/**
 * Returns a Firestore Admin SDK instance ONLY when explicit, valid service account credentials
 * are supplied via environment variables. Never throws synchronously on malformed credentials.
 */
export function getFirebaseAdminFirestore(): Firestore | null {
  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    diagnostics.firestoreReady = false;
    return null;
  }
  const dbId = getFirebaseDatabaseId();
  const key = `${sa.projectId}::${sa.clientEmail}::${dbId || '(default)'}`;
  if (cachedFirestoreClient && cachedFirestoreKey === key) {
    return cachedFirestoreClient;
  }
  try {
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
    diagnostics.firestoreReady = false;
    diagnostics.lastErrorCode = null;
    diagnostics.lastErrorMessage = null;
    return cachedFirestoreClient;
  } catch (err) {
    cachedFirestoreClient = null;
    cachedFirestoreKey = '';
    diagnostics.firestoreReady = false;
    recordAdminError(
      'firestore_init_failed',
      err instanceof Error ? err.message : 'Failed to initialize Firebase Admin Firestore.'
    );
    return null;
  }
}

export async function probeFirebaseFirestore(): Promise<FirebaseAdminDiagnostics> {
  const db = getFirebaseAdminFirestore();
  if (!db) {
    diagnostics.firestoreReady = false;
    return getFirebaseAdminDiagnostics();
  }
  try {
    // Reading a nonexistent document still verifies a genuine authenticated connection.
    await db.collection('test').doc('connection').get();
    diagnostics.firestoreReady = true;
    diagnostics.lastErrorCode = null;
    diagnostics.lastErrorMessage = null;
  } catch (err) {
    diagnostics.firestoreReady = false;
    const code = (err as { code?: string | number })?.code;
    recordAdminError(String(code || 'firestore_probe_failed'), 'Cloud Firestore probe failed.');
  }
  return getFirebaseAdminDiagnostics();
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
 * Verifies a Firebase Auth ID token and resolves admin role from Firestore admins/{uid}
 * (when Admin SDK credentials are configured), custom claims, or optional FIREBASE_ADMIN_EMAIL.
 */
export async function verifyFirebaseAdminToken(
  idToken: string,
  onUnavailable?: () => void
): Promise<VerifiedFirebaseAdmin | null> {
  if (!idToken || idToken.split('.').length !== 3) {
    return null;
  }
  const auth = getVerificationAuth();
  if (!auth) return null;

  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    const email = String(decoded.email || '').trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    if (!email || !emailVerified) {
      return null;
    }

    const db = getFirebaseAdminFirestore();
    const configuredAdminEmail = getConfiguredAdminEmail();

    // Require an active Firestore admin profile. An email hint is allowed only for
    // initial bootstrap, never to bypass an existing disabled or invalid admin.
    if (!db) return null;
    const adminRef = db.collection('admins').doc(decoded.uid);
    let snap = await adminRef.get();
    if (!snap.exists && configuredAdminEmail && email === configuredAdminEmail) {
      const nowIso = new Date().toISOString();
      try {
        await adminRef.create({ email, role: 'super_admin', isActive: true, createdAt: nowIso, updatedAt: nowIso });
      } catch {
        // Re-read after a concurrent bootstrap; never grant access on write failure.
      }
      snap = await adminRef.get();
    }
    if (!snap.exists) return null;
    const data = snap.data() as { role?: string; isActive?: boolean; email?: string } | undefined;
    if (!data || data.isActive !== true || (data.email && data.email.trim().toLowerCase() !== email)) return null;
    const role = String(data.role || '').trim() as VerifiedFirebaseAdmin['role'];
    if (!VALID_ROLES.has(role)) return null;
    return { uid: decoded.uid, email, role, emailVerified: true };
  } catch (err) {
    const code = String((err as { code?: unknown })?.code ?? '');
    if (['8', '14', '4', 'RESOURCE_EXHAUSTED', 'UNAVAILABLE'].includes(code)) onUnavailable?.();
    console.warn(
      '[FirebaseAdmin] verifyIdToken failed:',
      err instanceof Error ? err.message : 'unknown'
    );
    return null;
  }
}

// Use the same verified service account and project as Firestore.
export function getMediaApp() {
  return getFirebaseAdminFirestore() ? cachedFirestoreApp : null;
}

export { getApp };

