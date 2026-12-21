/**
 * Lightweight, zero-SDK Firebase client environment helper.
 * Keeping env checks separate from firebase/app, firebase/auth, and firebase/firestore
 * prevents pulling the full Firebase SDK into the initial landing-page bundle.
 */

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
  firestoreDatabaseId?: string;
}

export interface FirebaseConnectionState {
  checkedAt: string | null;
  connected: boolean;
  configured: boolean;
  code: string | null;
  message: string | null;
}

function readEnv(key: string): string {
  const val = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

export function getFirebaseClientConfig(): FirebaseClientConfig {
  const rawDbId = readEnv('VITE_FIREBASE_DATABASE_ID');
  return {
    apiKey: readEnv('VITE_FIREBASE_API_KEY'),
    authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: readEnv('VITE_FIREBASE_APP_ID'),
    measurementId: readEnv('VITE_FIREBASE_MEASUREMENT_ID'),
    firestoreDatabaseId: rawDbId && rawDbId !== '(default)' ? rawDbId : undefined,
  };
}

export function isFirebaseClientConfigured(): boolean {
  const cfg = getFirebaseClientConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export function getInitialFirebaseConnectionState(): FirebaseConnectionState {
  return {
    checkedAt: null,
    connected: false,
    configured: isFirebaseClientConfigured(),
    code: null,
    message: null,
  };
}
