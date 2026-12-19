import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { App, applicationDefault, cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

function loadFirebaseAppletConfig(): { projectId?: string } {
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(thisDir, '../firebase-applet-config.json'),
    path.resolve(thisDir, '../../firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as { projectId?: string };
      }
    } catch {
      // Try next candidate
    }
  }
  return {};
}

const firebaseConfig = loadFirebaseAppletConfig();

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

export interface FirebaseAdminVerificationResult {
  admin: VerifiedFirebaseAdmin | null;
  stage:
    | 'ok'
    | 'token_malformed'
    | 'firebase_token_invalid'
    | 'email_unverified'
    | 'missing_claims_and_no_admin_credentials'
    | 'admin_doc_not_found'
    | 'admin_doc_inactive'
    | 'admin_doc_invalid_role'
    | 'admin_doc_rest_denied'
    | 'admin_doc_lookup_failed';
  code?: string;
  uid?: string;
  emailVerified?: boolean;
  hasCustomClaim?: boolean;
  hasServiceCredentials?: boolean;
  authSource?: 'custom_claims' | 'admin_sdk_firestore' | 'firestore_rest_verified_token';
}

const VALID_ADMIN_ROLES = new Set<VerifiedFirebaseAdmin['role']>([
  'super_admin',
  'offer_admin',
  'analyst',
]);

async function lookupAdminDocViaVerifiedTokenRest(
  uid: string,
  idToken: string
): Promise<
  | { ok: true; role: VerifiedFirebaseAdmin['role'] }
  | {
      ok: false;
      stage:
        | 'admin_doc_not_found'
        | 'admin_doc_inactive'
        | 'admin_doc_invalid_role'
        | 'admin_doc_rest_denied'
        | 'admin_doc_lookup_failed';
      code?: string;
    }
> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    return { ok: false, stage: 'admin_doc_lookup_failed', code: 'missing_project_id' };
  }
  const databaseId = (process.env.FIREBASE_DATABASE_ID || '(default)').trim() || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/admins/${encodeURIComponent(uid)}`;

  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (resp.status === 404) {
      return { ok: false, stage: 'admin_doc_not_found', code: 'http_404' };
    }
    if (resp.status === 403 || resp.status === 401) {
      return { ok: false, stage: 'admin_doc_rest_denied', code: `http_${resp.status}` };
    }
    if (!resp.ok) {
      return { ok: false, stage: 'admin_doc_lookup_failed', code: `http_${resp.status}` };
    }

    const docJson = (await resp.json().catch(() => null)) as {
      fields?: {
        isActive?: { booleanValue?: boolean };
        role?: { stringValue?: string };
      };
    } | null;
    const isActive = docJson?.fields?.isActive?.booleanValue === true;
    if (!isActive) {
      return { ok: false, stage: 'admin_doc_inactive', code: 'inactive_admin' };
    }

    const rawRole = String(docJson?.fields?.role?.stringValue || '').trim() as VerifiedFirebaseAdmin['role'];
    if (!VALID_ADMIN_ROLES.has(rawRole)) {
      return { ok: false, stage: 'admin_doc_invalid_role', code: 'invalid_role' };
    }

    return { ok: true, role: rawRole };
  } catch {
    return { ok: false, stage: 'admin_doc_lookup_failed', code: 'network_error' };
  }
}

export async function verifyFirebaseAdminTokenDetailed(
  idToken: string
): Promise<FirebaseAdminVerificationResult> {
  if (!idToken || idToken.split('.').length !== 3) {
    return { admin: null, stage: 'token_malformed' };
  }
  const hasCreds = hasFirebaseServiceCredentials();
  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded || !decoded.uid) {
      return { admin: null, stage: 'firebase_token_invalid', code: 'missing_uid' };
    }

    const claims = decoded as Record<string, unknown>;
    const isVerified = Boolean(decoded.email_verified);
    const isClaimAdmin =
      claims.admin === true ||
      claims.role === 'super_admin' ||
      claims.role === 'offer_admin';

    if (!isVerified) {
      return {
        admin: null,
        stage: 'email_unverified',
        uid: decoded.uid,
        emailVerified: false,
        hasCustomClaim: isClaimAdmin,
        hasServiceCredentials: hasCreds,
      };
    }

    let resolvedRole: VerifiedFirebaseAdmin['role'] =
      claims.role === 'offer_admin'
        ? 'offer_admin'
        : claims.role === 'analyst'
        ? 'analyst'
        : 'super_admin';
    let authSource: FirebaseAdminVerificationResult['authSource'] = 'custom_claims';

    if (!isClaimAdmin) {
      const fsDb = getFirebaseAdminFirestore();
      if (fsDb) {
        try {
          const snap = await fsDb.collection('admins').doc(decoded.uid).get();
          const data = snap.data();
          if (!snap.exists) {
            return {
              admin: null,
              stage: 'admin_doc_not_found',
              uid: decoded.uid,
              emailVerified: true,
              hasCustomClaim: false,
              hasServiceCredentials: true,
            };
          }
          if (data?.isActive !== true) {
            return {
              admin: null,
              stage: 'admin_doc_inactive',
              uid: decoded.uid,
              emailVerified: true,
              hasCustomClaim: false,
              hasServiceCredentials: true,
            };
          }
          const docRole = String(data?.role || '').trim() as VerifiedFirebaseAdmin['role'];
          if (!VALID_ADMIN_ROLES.has(docRole)) {
            return {
              admin: null,
              stage: 'admin_doc_invalid_role',
              uid: decoded.uid,
              emailVerified: true,
              hasCustomClaim: false,
              hasServiceCredentials: true,
            };
          }
          resolvedRole = docRole;
          authSource = 'admin_sdk_firestore';
        } catch (err) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code || '')
              : 'firestore_error';
          return {
            admin: null,
            stage: 'admin_doc_lookup_failed',
            code,
            uid: decoded.uid,
            emailVerified: true,
            hasCustomClaim: false,
            hasServiceCredentials: true,
          };
        }
      } else {
        // Secure fallback: verify caller's own /admins/{uid} document via Firestore REST
        // using the already cryptographically verified Firebase ID token.
        // Firestore rules strictly require email_verified == true and deny non-owners.
        const restResult = await lookupAdminDocViaVerifiedTokenRest(decoded.uid, idToken);
        if (!restResult.ok) {
          return {
            admin: null,
            stage: restResult.stage,
            code: restResult.code,
            uid: decoded.uid,
            emailVerified: true,
            hasCustomClaim: false,
            hasServiceCredentials: false,
          };
        }
        resolvedRole = restResult.role;
        authSource = 'firestore_rest_verified_token';
      }
    }

    return {
      admin: {
        uid: decoded.uid,
        email: String(decoded.email || ''),
        role: resolvedRole,
        emailVerified: true,
      },
      stage: 'ok',
      uid: decoded.uid,
      emailVerified: true,
      hasCustomClaim: isClaimAdmin,
      hasServiceCredentials: hasCreds,
      authSource,
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : 'verify_failed';
    return {
      admin: null,
      stage: 'firebase_token_invalid',
      code,
      hasServiceCredentials: hasCreds,
    };
  }
}

export async function verifyFirebaseAdminToken(
  idToken: string
): Promise<VerifiedFirebaseAdmin | null> {
  const result = await verifyFirebaseAdminTokenDetailed(idToken);
  return result.admin;
}

export function getFirebaseProjectId(): string {
  return (process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || '').trim();
}
