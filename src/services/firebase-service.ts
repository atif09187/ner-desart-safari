import {
  onAuthStateChanged,
  onIdTokenChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  getFirebaseAuth,
  getFirebaseDb,
  handleFirestoreError,
  isFirebaseClientConfigured,
  OperationType,
  testConnection,
} from '../lib/firebase';
import type { FirebaseConnectionState } from '../lib/firebase-env';
import type {
  AdminActivityLog,
  AdminNotificationRecord,
  BookingRecord,
  PackageOverrideRecord,
  PaymentRecord,
  SupportConversationRecord,
  SupportInquiryRecord,
} from '../types/offers';
import type { ManagedGalleryAsset, SiteSettings, SupportMessage } from '../types/site';

const CONFIGURED_ADMIN_EMAIL = String(
  (import.meta.env as Record<string, string | undefined>).VITE_FIREBASE_ADMIN_EMAIL || ''
)
  .trim()
  .toLowerCase();

export interface FirebaseAdminIdentity {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  idToken: string;
}

export type { FirebaseConnectionState };

let cachedConnectionState: FirebaseConnectionState = {
  checkedAt: null,
  connected: false,
  configured: isFirebaseClientConfigured(),
  code: null,
  message: null,
};

export function getFirebaseConnectionState(): FirebaseConnectionState {
  return cachedConnectionState;
}

export async function testFirebaseConnection(force = false): Promise<FirebaseConnectionState> {
  if (typeof window === 'undefined') {
    return cachedConnectionState;
  }
  if (!force && cachedConnectionState.checkedAt) {
    return cachedConnectionState;
  }

  if (!isFirebaseClientConfigured()) {
    cachedConnectionState = {
      checkedAt: new Date().toISOString(),
      connected: false,
      configured: false,
      code: 'not-configured',
      message: 'Firebase environment variables are not configured yet.',
    };
    return cachedConnectionState;
  }

  const probe = await testConnection();
  cachedConnectionState = {
    checkedAt: new Date().toISOString(),
    connected: probe.connected,
    configured: true,
    code: probe.code,
    message: probe.message,
  };
  return cachedConnectionState;
}

async function resolveAdminIdentityFromUser(
  user: User,
  forceRefreshToken = false
): Promise<FirebaseAdminIdentity | null> {
  if (!user || !user.email || !user.emailVerified) {
    return null;
  }

  const normalizedEmail = user.email.toLowerCase();
  const idToken = await user.getIdToken(forceRefreshToken);

  if (CONFIGURED_ADMIN_EMAIL && normalizedEmail === CONFIGURED_ADMIN_EMAIL) {
    return {
      uid: user.uid,
      email: normalizedEmail,
      role: 'super_admin',
      idToken,
    };
  }

  const db = getFirebaseDb();
  if (!db) return null;

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      email?: string;
      role?: string;
      isActive?: boolean;
    };
    if (data.isActive !== true) return null;
    if (data.role !== 'offer_admin' && data.role !== 'analyst' && data.role !== 'super_admin') return null;
    const role: FirebaseAdminIdentity['role'] = data.role;

    return {
      uid: user.uid,
      email: String(user.email || data.email || '').toLowerCase(),
      role,
      idToken,
    };
  } catch (err) {
    console.warn('[FirebaseAuth] Admin profile lookup denied or failed:', err instanceof Error ? err.message : 'unknown');
    return null;
  }
}

export async function getCurrentFirebaseAdminSession(): Promise<FirebaseAdminIdentity | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  if (auth.currentUser) {
    return resolveAdminIdentityFromUser(auth.currentUser);
  }
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (!user) {
        resolve(null);
        return;
      }
      void resolveAdminIdentityFromUser(user)
        .then(resolve)
        .catch(() => resolve(null));
    });
  });
}

export function subscribeFirebaseAuthChanges(
  onIdentity: (identity: FirebaseAdminIdentity | null) => void
): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    return () => {};
  }
  return onIdTokenChanged(auth, (user) => {
    if (!user) {
      onIdentity(null);
      return;
    }
    void resolveAdminIdentityFromUser(user)
      .then(onIdentity)
      .catch(() => onIdentity(null));
  });
}

export class VerificationRequired extends Error {}
const verificationSentAt = new Map<string, number>();

export async function signInAdminWithFirebase(
  email: string,
  password: string
): Promise<FirebaseAdminIdentity> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Authentication service is not configured yet.');
  }

  let user: User;
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    user = cred.user;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many failed sign-in attempts. Please wait a few minutes and try again.');
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method).'
      );
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('Network error while connecting to Firebase Authentication. Please try again.');
    }
    throw new Error('Invalid email address or password.');
  }

  if (!user.emailVerified) {
    let message = 'A verification email was requested recently. Check your inbox and Spam or try again after one minute.';
    try {
      const last = verificationSentAt.get(user.uid);
      if (!last || Date.now() - last >= 60000) {
        await sendEmailVerification(user);
        verificationSentAt.set(user.uid, Date.now());
        message = 'Verification email sent. Check your inbox and Spam, open the link, then sign in again.';
      }
    } catch (error) {
      const code = (error as { code?: string })?.code;
      message = code === 'auth/too-many-requests'
        ? 'Firebase has temporarily limited verification emails. Please wait before trying again.'
        : code === 'auth/network-request-failed'
          ? 'Network error while requesting verification. Check your connection and sign in again.'
          : 'Could not send verification email. Please try signing in again later.';
    } finally {
      await signOut(auth).catch(() => {});
    }
    throw new VerificationRequired(message);
  }

  const identity = await resolveAdminIdentityFromUser(user, true);
  if (!identity) {
    await signOut(auth).catch(() => {});
    throw new Error('Invalid email address or password.');
  }

  return identity;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth) {
    await signOut(auth);
  }
}

export function subscribePublicOfferChanges(onChange: () => void): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};
  let firstOffers = true;
  let firstPromo = true;
  let firstScratch = true;
  const offs = [
    onSnapshot(query(collection(db, 'offers'), where('isActive', '==', true), limit(100)), () => {
      if (!firstOffers) onChange(); firstOffers = false;
    }, () => {}),
    onSnapshot(doc(db, 'promotion_settings', 'default'), () => {
      if (!firstPromo) onChange(); firstPromo = false;
    }, () => {}),
    onSnapshot(doc(db, 'scratch_settings', 'default'), () => {
      if (!firstScratch) onChange(); firstScratch = false;
    }, () => {}),
  ];
  return () => offs.forEach(off => off());
}

export function subscribePublicSiteSettings(
  onUpdate: (patch: Partial<SiteSettings>) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const ref = doc(db, 'site_settings', 'default');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { data?: Partial<SiteSettings> };
      if (docData?.data && typeof docData.data === 'object') {
        onUpdate(docData.data);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'site_settings/default');
      } catch {
        // Non-fatal fallback to API state
      }
    }
  );
}

export function subscribePublicGallery(
  onUpdate: (items: ManagedGalleryAsset[]) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, 'gallery'),
    where('isPublished', '==', true),
    orderBy('sortOrder', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ManagedGalleryAsset[] = snapshot.docs.map((docSnap) => {
        const g = docSnap.data();
        return {
          id: docSnap.id,
          src: String(g.src || ''),
          alt: String(g.alt || ''),
          caption: String(g.caption || ''),
          title: String(g.title || g.caption || ''),
          category: (String(g.category || 'landscapes') as ManagedGalleryAsset['category']),
          aspect: (String(g.aspect || 'landscape') as ManagedGalleryAsset['aspect']),
          fallbackGradient: String(
            g.fallbackGradient || 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)'
          ),
          sortOrder: Number(g.sortOrder) || 100,
          isPublished: g.isPublished !== false,
          createdAt: g.createdAt ? String(g.createdAt) : undefined,
          updatedAt: g.updatedAt ? String(g.updatedAt) : undefined,
        };
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'gallery');
      } catch {
        // Non-fatal fallback to API state
      }
    }
  );
}

export function subscribePublicPackages(
  onUpdate: (overrides: PackageOverrideRecord[]) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, 'packages'),
    where('isPublished', '==', true),
    orderBy('sortOrder', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const overrides: PackageOverrideRecord[] = snapshot.docs.map((docSnap) => {
        const p = docSnap.data();
        return {
          id: docSnap.id,
          adultPrice: Number(p.adultPrice) || 100,
          sellingPrice:
            p.sellingPrice !== null && p.sellingPrice !== undefined
              ? Number(p.sellingPrice)
              : null,
          privateVehiclePrice:
            p.privateVehiclePrice !== null && p.privateVehiclePrice !== undefined
              ? Number(p.privateVehiclePrice)
              : null,
          availability: (p.availability as PackageOverrideRecord['availability']) || 'Daily',
          featured: Boolean(p.featured),
          isPublished: p.isPublished !== false,
          sortOrder: Number(p.sortOrder) || 100,
          updatedAt: p.updatedAt ? String(p.updatedAt) : undefined,
        };
      });
      onUpdate(overrides);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'packages');
      } catch {
        // Non-fatal fallback to API state
      }
    }
  );
}

export function subscribeAdminSupportMessages(
  conversationId: string,
  onMessages: (messages: SupportMessage[]) => void
): () => void {
  const db = getFirebaseDb();
  if (!db || !conversationId) return () => {};

  const path = `support_conversations/${conversationId}/messages`;
  const q = query(collection(db, path), orderBy('timestamp', 'asc'), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: SupportMessage[] = snapshot.docs.map((docSnap) => {
        const m = docSnap.data();
        return {
          id: docSnap.id,
          conversationId,
          sender: m.sender === 'agent' ? 'agent' : 'customer',
          text: String(m.text || ''),
          timestamp: String(m.timestamp || new Date().toISOString()),
          status: (m.status as SupportMessage['status']) || 'delivered',
          deliveredAt: m.deliveredAt ? String(m.deliveredAt) : undefined,
          seenAt: m.seenAt ? String(m.seenAt) : undefined,
          isAutoAck: Boolean(m.isAutoAck),
        };
      });
      onMessages(msgs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Non-fatal fallback to API polling/SSE
      }
    }
  );
}

export function subscribeAdminFirebaseEvents(onChange: () => void): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  let initializedConvs = false;
  let initializedNotifs = false;

  const convQuery = query(
    collection(db, 'support_conversations'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  const notifQuery = query(
    collection(db, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  const unsubConvs = onSnapshot(
    convQuery,
    () => {
      if (!initializedConvs) {
        initializedConvs = true;
        return;
      }
      onChange();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'support_conversations');
      } catch {
        // Non-fatal fallback
      }
    }
  );

  const unsubNotifs = onSnapshot(
    notifQuery,
    () => {
      if (!initializedNotifs) {
        initializedNotifs = true;
        return;
      }
      onChange();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } catch {
        // Non-fatal fallback
      }
    }
  );

  return () => {
    unsubConvs();
    unsubNotifs();
  };
}

export type {
  AdminActivityLog,
  AdminNotificationRecord,
  BookingRecord,
  PaymentRecord,
  SupportConversationRecord,
  SupportInquiryRecord,
};

