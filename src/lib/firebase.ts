import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { doc, Firestore, getDocFromServer, getFirestore } from 'firebase/firestore';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

export const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() || defaultFirebaseConfig.apiKey,
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    defaultFirebaseConfig.authDomain,
  projectId:
    (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() ||
    defaultFirebaseConfig.projectId,
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() ||
    defaultFirebaseConfig.messagingSenderId,
  appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() || defaultFirebaseConfig.appId,
  measurementId:
    (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined)?.trim() ||
    defaultFirebaseConfig.measurementId,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.projectId.includes('your-project')
);

// Initialize Firebase strictly once across HMR / module reloads
export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);

const databaseId = (import.meta.env.VITE_FIREBASE_DATABASE_ID as string | undefined)?.trim();
export const db: Firestore =
  databaseId && databaseId !== '(default)' ? getFirestore(app, databaseId) : getFirestore(app);

let analyticsPromise: Promise<Analytics | null> | null = null;

export function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !firebaseConfig.measurementId) {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((supported) => (supported ? getAnalytics(app) : null))
      .catch(() => null);
  }
  return analyticsPromise;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface FirebaseConnectionState {
  checkedAt: string | null;
  firestoreReachable: boolean;
  firestoreCode: string | null;
  firestoreMessage: string | null;
  analyticsSupported: boolean;
  projectId: string;
}

let connectionState: FirebaseConnectionState = {
  checkedAt: null,
  firestoreReachable: false,
  firestoreCode: null,
  firestoreMessage: null,
  analyticsSupported: false,
  projectId: firebaseConfig.projectId,
};

export function getFirebaseConnectionState(): FirebaseConnectionState {
  return connectionState;
}

let inFlightConnectionCheck: Promise<FirebaseConnectionState> | null = null;

export async function testConnection(force = false): Promise<FirebaseConnectionState> {
  if (typeof window === 'undefined') {
    return connectionState;
  }

  if (!force && connectionState.checkedAt && !inFlightConnectionCheck) {
    return connectionState;
  }
  if (!force && inFlightConnectionCheck) {
    return inFlightConnectionCheck;
  }

  inFlightConnectionCheck = (async () => {
    const analytics = await getFirebaseAnalytics();
    const analyticsSupported = Boolean(analytics);

    // Pre-flight check via REST so disabled Cloud Firestore APIs do not spawn
    // noisy WebChannel retry loops or console.error messages on public visitors.
    try {
      const dbPath = databaseId && databaseId !== '(default)' ? databaseId : '(default)';
      const probeUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(dbPath)}/documents/test/connection?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`;
      const probeResp = await fetch(probeUrl, { method: 'GET', cache: 'no-store' });

      if (!probeResp.ok) {
        const probeBody = await probeResp.text().catch(() => '');
        const lowerBody = probeBody.toLowerCase();

        // Distinguish between:
        // 1) Service/database not enabled yet ("permission denied on the service", "not been used", "does not exist")
        // 2) Firestore IS active and Security Rules rejected unauthenticated read
        const isServiceDisabled =
          probeResp.status === 404 ||
          lowerBody.includes('permission denied on the service') ||
          lowerBody.includes('has not been used in project') ||
          lowerBody.includes('is disabled') ||
          lowerBody.includes('does not exist');

        if (isServiceDisabled) {
          connectionState = {
            checkedAt: new Date().toISOString(),
            firestoreReachable: false,
            firestoreCode: 'service-not-enabled',
            firestoreMessage:
              'Cloud Firestore is not enabled yet in Firebase Console. Using local backend store until enabled.',
            analyticsSupported,
            projectId: firebaseConfig.projectId,
          };
          return connectionState;
        }
      }
    } catch {
      // Proceed to SDK check if REST probe was blocked by network/proxy
    }

    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      connectionState = {
        checkedAt: new Date().toISOString(),
        firestoreReachable: true,
        firestoreCode: 'ok',
        firestoreMessage: 'Connected to Cloud Firestore',
        analyticsSupported,
        projectId: firebaseConfig.projectId,
      };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'unknown';
      const message = error instanceof Error ? error.message : String(error);

      // permission-denied means Firestore IS active and security rules are enforced
      const reachableViaServerResponse = code === 'permission-denied';
      connectionState = {
        checkedAt: new Date().toISOString(),
        firestoreReachable: reachableViaServerResponse,
        firestoreCode: reachableViaServerResponse ? 'ok-rules-active' : code,
        firestoreMessage: reachableViaServerResponse
          ? 'Connected to Cloud Firestore (security rules active)'
          : 'Cloud Firestore unreachable; using local backend store.',
        analyticsSupported,
        projectId: firebaseConfig.projectId,
      };
    }

    return connectionState;
  })().finally(() => {
    inFlightConnectionCheck = null;
  });

  return inFlightConnectionCheck;
}

