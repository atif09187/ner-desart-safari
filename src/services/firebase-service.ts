import {
  sendEmailVerification,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  AdminActivityLog,
  AdminNotificationRecord,
  AdminTestimonial,
  BookingOrderStatus,
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingRecord,
  CustomerSummaryRecord,
  DynamicOffer,
  PackageOverrideRecord,
  PaymentRecord,
  PromotionSettings,
  ScratchClaim,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
  SupportChatStatus,
  SupportConversationRecord,
  SupportInquiryRecord,
  SupportInquiryStatus,
} from '../types/offers';
import {
  CustomerReview,
  CustomerReviewStatus,
  ManagedGalleryAsset,
  SiteSettings,
  SupportMessage,
  SupportMessageDeliveryStatus,
} from '../types/site';
import { DEFAULT_MANAGED_GALLERY, DEFAULT_SITE_SETTINGS } from './site-data';
import { SAFARI_PACKAGES } from '../config/package-data';
import { CONFIGURED_OFFERS } from '../config/website-config';

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate?: unknown }).toDate === 'function') {
    return ((val as { toDate: () => Date }).toDate()).toISOString();
  }
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned.slice(0, 120) || `id-${Date.now()}`;
}

export interface FirebaseAdminIdentity {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  idToken: string;
}

export class AdminAuthDiagnosticError extends Error {
  stage: string;
  code: string;
  constructor(userMessage: string, stage: string, code = '') {
    super(userMessage);
    this.name = 'AdminAuthDiagnosticError';
    this.stage = stage;
    this.code = code;
  }
}

interface ClientAdminCheckResult {
  identity: FirebaseAdminIdentity | null;
  stage: string;
  code: string;
}

async function inspectCurrentUserAdmin(user: User | null): Promise<ClientAdminCheckResult> {
  if (!user) return { identity: null, stage: 'no_firebase_user', code: '' };
  if (user.isAnonymous) return { identity: null, stage: 'anonymous_user_rejected', code: '' };
  try {
    const tokenResult = await user.getIdTokenResult(true);
    if (!user.emailVerified) {
      return { identity: null, stage: 'client_email_unverified', code: 'email_not_verified' };
    }

    const claims = tokenResult.claims as Record<string, unknown>;
    const hasAdminClaim =
      claims.admin === true ||
      claims.role === 'super_admin' ||
      claims.role === 'offer_admin';

    let role: FirebaseAdminIdentity['role'] =
      claims.role === 'offer_admin'
        ? 'offer_admin'
        : claims.role === 'analyst'
        ? 'analyst'
        : 'super_admin';

    if (!hasAdminClaim) {
      // Fallback check against /admins/{uid} document (only permitted when email_verified == true in Firestore rules)
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!adminSnap.exists()) {
          return { identity: null, stage: 'client_admin_doc_not_found', code: 'missing_doc' };
        }
        const data = adminSnap.data();
        if (data?.isActive !== true) {
          return { identity: null, stage: 'client_admin_doc_inactive', code: 'inactive_admin' };
        }
        if (data?.role === 'offer_admin' || data?.role === 'analyst' || data?.role === 'super_admin') {
          role = data.role;
        }
      } catch (fsErr) {
        const fsCode =
          typeof fsErr === 'object' && fsErr !== null && 'code' in fsErr
            ? String((fsErr as { code?: unknown }).code || '')
            : 'firestore_read_failed';
        return { identity: null, stage: 'client_firestore_admin_read_denied', code: fsCode };
      }
    }

    return {
      identity: {
        uid: user.uid,
        email: user.email || '',
        role,
        idToken: tokenResult.token,
      },
      stage: hasAdminClaim ? 'ok_custom_claims' : 'ok_admin_doc',
      code: '',
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : 'token_refresh_failed';
    return { identity: null, stage: 'client_token_refresh_failed', code };
  }
}

export async function verifyCurrentUserAdmin(user: User | null): Promise<FirebaseAdminIdentity | null> {
  const result = await inspectCurrentUserAdmin(user);
  return result.identity;
}

function mapAdminAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/too-many-requests') {
    return new AdminAuthDiagnosticError(
      'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      'firebase_rate_limited',
      code
    );
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email' ||
    code === 'auth/user-disabled'
  ) {
    return new AdminAuthDiagnosticError(
      'Invalid email address or password.',
      'firebase_signin_failed',
      code
    );
  }
  if (code === 'auth/network-request-failed') {
    return new AdminAuthDiagnosticError(
      'Unable to reach authentication service. Please check your connection and try again.',
      'firebase_network_error',
      code
    );
  }
  return new AdminAuthDiagnosticError(
    'Invalid email address or password.',
    'firebase_signin_failed',
    code || 'unknown'
  );
}

export async function signInAdminWithFirebase(
  email: string,
  password: string
): Promise<FirebaseAdminIdentity> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const check = await inspectCurrentUserAdmin(cred.user);
    if (!check.identity) {
      if (check.stage === 'client_email_unverified') {
        await sendEmailVerification(cred.user).catch(() => {});
        await signOut(auth);
        throw new AdminAuthDiagnosticError(
          'Please verify your email address first. Check your inbox (and Spam/Junk) for the verification link, click it, then sign in again.',
          check.stage,
          check.code
        );
      }
      if (check.stage === 'client_firestore_admin_read_denied') {
        await signOut(auth);
        throw new AdminAuthDiagnosticError(
          'Sign-in could not be verified yet. Please publish the security rules in Firebase Console and try again.',
          check.stage,
          check.code
        );
      }
      await signOut(auth);
      throw new AdminAuthDiagnosticError(
        'Invalid email address or password.',
        check.stage,
        check.code
      );
    }
    return check.identity;
  } catch (err) {
    if (err instanceof AdminAuthDiagnosticError) {
      throw err;
    }
    if (err instanceof Error && err.message === 'Invalid email address or password.') {
      throw new AdminAuthDiagnosticError('Invalid email address or password.', 'client_unknown', '');
    }
    throw mapAdminAuthError(err);
  }
}

export async function signOutFirebaseAdmin(): Promise<void> {
  await signOut(auth);
}

// ----------------------------------------------------------------------------
// Activity Logging (Immutable Audit Trail)
// ----------------------------------------------------------------------------
export async function logAdminActivity(params: {
  action: string;
  targetCollection: string;
  targetId?: string | null;
  summary: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = 'admin_activity_logs';
  try {
    await setDoc(doc(db, path, logId), {
      id: logId,
      actorUid: user.uid,
      actorEmail: user.email || 'admin',
      action: params.action.slice(0, 80),
      targetCollection: params.targetCollection.slice(0, 80),
      targetId: params.targetId ? String(params.targetId).slice(0, 128) : null,
      summary: params.summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Activity logs must never block primary operations if Firestore rules are pending
  }
}

// ----------------------------------------------------------------------------
// Public Storefront Subscriptions (Firestore Realtime)
// ----------------------------------------------------------------------------
export function subscribePublicSiteSettings(
  onData: (settings: Partial<SiteSettings>) => void
): () => void {
  const refDoc = doc(db, 'site_settings', 'default');
  return onSnapshot(
    refDoc,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as Partial<SiteSettings>);
      }
    },
    () => {
      // Fallback gracefully when Firestore rules/db aren't active yet
    }
  );
}

export function subscribePublicGallery(
  onData: (items: ManagedGalleryAsset[]) => void
): () => void {
  const q = query(
    collection(db, 'gallery'),
    where('isPublished', '==', true),
    orderBy('sortOrder', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const items: ManagedGalleryAsset[] = snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: String(raw.id || d.id),
          src: String(raw.src || ''),
          fallbackGradient: 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)',
          alt: String(raw.alt || ''),
          title: String(raw.caption || raw.alt || 'Desert Photography'),
          caption: String(raw.caption || ''),
          category: (raw.category as ManagedGalleryAsset['category']) || 'landscapes',
          aspect: 'landscape',
          sortOrder: Number(raw.sortOrder) || 100,
          isPublished: raw.isPublished !== false,
          createdAt: raw.createdAt ? toIsoString(raw.createdAt) : undefined,
          updatedAt: raw.updatedAt ? toIsoString(raw.updatedAt) : undefined,
        };
      });
      onData(items);
    },
    () => {
      // Fallback gracefully to bundled gallery
    }
  );
}

export function subscribePublicPackages(
  onData: (overrides: PackageOverrideRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'packages'),
    where('isPublished', '==', true),
    orderBy('sortOrder', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const overrides: PackageOverrideRecord[] = snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: String(raw.id || d.id),
          adultPrice: Number(raw.adultPrice) || 100,
          sellingPrice:
            raw.sellingPrice !== null && raw.sellingPrice !== undefined
              ? Number(raw.sellingPrice)
              : null,
          privateVehiclePrice:
            raw.privateVehiclePrice !== null && raw.privateVehiclePrice !== undefined
              ? Number(raw.privateVehiclePrice)
              : null,
          availability:
            (raw.availability as PackageOverrideRecord['availability']) || 'Daily',
          featured: Boolean(raw.featured),
          isPublished: raw.isPublished !== false,
          sortOrder: Number(raw.sortOrder) || 100,
          updatedAt: raw.updatedAt ? toIsoString(raw.updatedAt) : undefined,
        };
      });
      onData(overrides);
    },
    () => {
      // Fallback gracefully
    }
  );
}

// ----------------------------------------------------------------------------
// Customer Writes (Bookings, Inquiries, Real-Time Support Chat, Reviews)
// ----------------------------------------------------------------------------
export async function syncBookingToFirestore(_booking: BookingRecord): Promise<void> {
  // Bookings, prices, coupons, and scratch claims are validated and persisted
  // exclusively by the trusted Express backend (Admin SDK) to prevent client tampering.
  return;
}

export async function syncContactInquiryToFirestore(inquiry: SupportInquiryRecord): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const inquiryId = sanitizeId(inquiry.id || `inq_${Date.now()}`);
  try {
    await setDoc(doc(db, 'contact_inquiries', inquiryId), {
      id: inquiryId,
      inquiryReference: inquiry.inquiryReference || `INQ-${Date.now().toString().slice(-6)}`,
      source: inquiry.source === 'contact' ? 'contact' : 'support',
      customerName: inquiry.customerName,
      customerEmail: inquiry.customerEmail || '',
      customerPhone: inquiry.customerPhone || '',
      topic: inquiry.topic || 'General Inquiry',
      message: inquiry.message,
      status: 'new',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[Firebase Inquiry Sync]', (err as Error).message);
  }
}

export async function ensureCustomerChatAuth(): Promise<string | null> {
  if (auth.currentUser) {
    return auth.currentUser.uid;
  }
  try {
    const conn = await testConnection();
    if (!conn.firestoreReachable) return null;
    const cred = await signInAnonymously(auth);
    return cred.user.uid;
  } catch {
    return null;
  }
}

export async function createOrResumeSupportConversationInFirestore(params: {
  conversationId: string;
  visitorKey: string;
  customerName: string;
  customerEmail: string;
  topic?: string;
}): Promise<string | null> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return null;
  const ownerUid = await ensureCustomerChatAuth();
  if (!ownerUid) return null;
  const convId = sanitizeId(params.conversationId);
  const convRef = doc(db, 'support_conversations', convId);

  try {
    const existingSnap = await getDoc(convRef);
    if (!existingSnap.exists()) {
      await setDoc(convRef, {
        id: convId,
        ownerUid: ownerUid || null,
        visitorKey: params.visitorKey,
        customerName: params.customerName,
        customerEmail: params.customerEmail,
        topic: params.topic || 'Support',
        status: 'open',
        lastMessageText: '',
        lastSender: 'customer',
        unreadByAdmin: false,
        unreadCount: 0,
        ackSent: false,
        customerTypingAt: null,
        agentTypingAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        customerName: params.customerName,
        customerEmail: params.customerEmail,
        ...(ownerUid ? { ownerUid } : {}),
        updatedAt: serverTimestamp(),
      });
    }
    return ownerUid;
  } catch (err) {
    console.warn('[Firebase Support Start]', (err as Error).message);
    return ownerUid;
  }
}

export async function sendSupportMessageToFirestore(params: {
  conversationId: string;
  visitorKey: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp?: string;
  topic?: string;
  text: string;
  messageId: string;
}): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const ownerUid = await ensureCustomerChatAuth();
  if (!ownerUid) return;
  const convId = sanitizeId(params.conversationId);
  const msgId = sanitizeId(params.messageId);
  const convRef = doc(db, 'support_conversations', convId);
  const nowIso = new Date().toISOString();

  try {
    const existingSnap = await getDoc(convRef);
    const existingData = existingSnap.exists() ? (existingSnap.data() as Record<string, unknown>) : null;
    const prevUnread = Number(existingData?.unreadCount) || 0;

    if (!existingSnap.exists()) {
      await setDoc(convRef, {
        id: convId,
        ownerUid,
        visitorKey: params.visitorKey,
        customerName: params.customerName,
        customerEmail: params.customerEmail || '',
        customerWhatsapp: params.customerWhatsapp || '',
        topic: params.topic || 'Support',
        status: 'open',
        lastMessageText: params.text.slice(0, 1000),
        lastSender: 'customer',
        unreadByAdmin: true,
        unreadCount: 1,
        ackSent: false,
        customerTypingAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        lastMessageText: params.text.slice(0, 1000),
        lastSender: 'customer',
        unreadByAdmin: true,
        unreadCount: prevUnread + 1,
        status: existingData?.status === 'resolved' ? 'open' : (existingData?.status || 'open'),
        customerTypingAt: null,
        updatedAt: serverTimestamp(),
      });
    }

    // Customers strictly write messages with sender: 'customer' and NEVER isAutoAck.
    // Automatic acknowledgments are generated exclusively by the trusted Express backend.
    await setDoc(doc(db, 'support_conversations', convId, 'messages', msgId), {
      id: msgId,
      conversationId: convId,
      ownerUid,
      sender: 'customer',
      text: params.text.slice(0, 2000),
      visitorKey: params.visitorKey,
      status: 'delivered',
      deliveredAt: nowIso,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[Firebase Support Chat]', (err as Error).message);
  }
}

export async function setSupportTypingInFirestore(
  conversationId: string,
  role: 'customer' | 'agent',
  isTyping: boolean
): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const convId = sanitizeId(conversationId);
  if (!convId) return;
  try {
    await updateDoc(doc(db, 'support_conversations', convId), {
      ...(role === 'customer'
        ? { customerTypingAt: isTyping ? new Date().toISOString() : null }
        : { agentTypingAt: isTyping ? new Date().toISOString() : null }),
    });
  } catch {
    // Silent fallback when conversation doc isn't created in Firestore yet
  }
}

export async function markSupportMessagesSeenInFirestore(
  conversationId: string,
  viewer: 'customer' | 'agent'
): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const convId = sanitizeId(conversationId);
  if (!convId) return;

  try {
    const targetSender = viewer === 'customer' ? 'agent' : 'customer';
    const q = query(
      collection(db, 'support_conversations', convId, 'messages'),
      where('sender', '==', targetSender),
      limit(150)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    let hasUpdates = false;
    snap.docs.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      if (data.status !== 'seen') {
        hasUpdates = true;
        batch.update(d.ref, { status: 'seen', seenAt: nowIso });
      }
    });
    if (viewer === 'agent') {
      hasUpdates = true;
      batch.update(doc(db, 'support_conversations', convId), {
        unreadByAdmin: false,
        unreadCount: 0,
        adminLastSeenAt: nowIso,
      });
    } else {
      batch.update(doc(db, 'support_conversations', convId), {
        customerLastSeenAt: nowIso,
      });
    }
    if (hasUpdates) {
      await batch.commit();
    }
  } catch {
    // Non-fatal receipt update
  }
}

export function subscribeSupportConversationHeader(
  conversationId: string,
  onHeader: (header: Partial<SupportConversationRecord>) => void
): () => void {
  const convId = sanitizeId(conversationId);
  if (!convId) return () => undefined;

  let disposed = false;
  let unsub: (() => void) | null = null;

  void testConnection().then(async (conn) => {
    if (disposed || !conn.firestoreReachable) return;
    const uid = await ensureCustomerChatAuth();
    if (disposed || !uid) return;
    unsub = onSnapshot(
      doc(db, 'support_conversations', convId),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        onHeader({
          id: String(raw.id || snap.id),
          status: (raw.status as SupportChatStatus) || 'open',
          agentTypingAt: typeof raw.agentTypingAt === 'string' ? raw.agentTypingAt : null,
          customerTypingAt: typeof raw.customerTypingAt === 'string' ? raw.customerTypingAt : null,
          unreadCount: Number(raw.unreadCount) || 0,
          ackSent: Boolean(raw.ackSent),
          updatedAt: toIsoString(raw.updatedAt),
        });
      },
      () => undefined
    );
  });

  return () => {
    disposed = true;
    unsub?.();
  };
}

export function subscribeSupportConversationMessages(
  conversationId: string,
  onMessages: (messages: SupportMessage[], status?: SupportInquiryStatus) => void
): () => void {
  const convId = sanitizeId(conversationId);
  if (!convId) return () => undefined;

  let disposed = false;
  let unsubMsgs: (() => void) | null = null;

  void testConnection().then(async (conn) => {
    if (disposed || !conn.firestoreReachable) return;
    const uid = await ensureCustomerChatAuth();
    if (disposed || !uid) return;
    const q = query(
      collection(db, 'support_conversations', convId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150)
    );
    unsubMsgs = onSnapshot(
      q,
      (snap) => {
        const msgs: SupportMessage[] = snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          const status = (['sent', 'delivered', 'seen'].includes(String(raw.status))
            ? String(raw.status)
            : 'delivered') as SupportMessageDeliveryStatus;
          return {
            id: String(raw.id || d.id),
            conversationId: convId,
            sender: raw.sender === 'agent' ? 'agent' : 'customer',
            text: String(raw.text || ''),
            timestamp: toIsoString(raw.createdAt),
            status,
            deliveredAt: raw.deliveredAt ? String(raw.deliveredAt) : undefined,
            seenAt: raw.seenAt ? String(raw.seenAt) : undefined,
            isAutoAck: Boolean(raw.isAutoAck),
          };
        });
        onMessages(msgs);
      },
      () => {
        // Quietly handle when Firestore isn't enabled yet
      }
    );
  });

  return () => {
    disposed = true;
    unsubMsgs?.();
  };
}

export async function syncReviewToFirestore(review: CustomerReview): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const reviewId = sanitizeId(review.id);
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      customerName: review.customerName,
      customerLocation: review.customerLocation || null,
      source: 'company',
      status: 'pending',
      isFeatured: false,
      rating: review.rating,
      reviewText: review.reviewText,
      packageId: review.packageId || null,
      packageName: review.packageName || null,
      travelDate: review.travelDate || null,
      travelerType: review.travelerType || null,
      photoUrl: review.photoUrl && !review.photoUrl.startsWith('data:') ? review.photoUrl : null,
      isVerifiedBooking: false,
      importedByAdmin: false,
      submittedAt: review.submittedAt || new Date().toISOString(),
      createdAt: review.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[Firebase Review Sync]', (err as Error).message);
  }
}

// ----------------------------------------------------------------------------
// Admin Realtime Subscriptions & CRUD
// ----------------------------------------------------------------------------
export interface AdminFirestoreSnapshotPayload {
  bookings?: BookingRecord[];
  customers?: CustomerSummaryRecord[];
  inquiries?: SupportInquiryRecord[];
  supportConversations?: SupportConversationRecord[];
  offers?: DynamicOffer[];
  reviews?: CustomerReview[];
  gallery?: ManagedGalleryAsset[];
  notifications?: AdminNotificationRecord[];
  paymentRecords?: PaymentRecord[];
  activityLogs?: AdminActivityLog[];
}

export function subscribeAdminFirestoreCollections(
  onUpdate: (patch: AdminFirestoreSnapshotPayload) => void,
  onPermissionError?: (err: unknown) => void
): () => void {
  const unsubs: Array<() => void> = [];

  const handleErr = (path: string, op: OperationType) => (err: unknown) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onPermissionError?.(wrapped);
    }
  };

  unsubs.push(
    onSnapshot(
      query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(250)),
      (snap) => {
        const bookings = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as BookingRecord),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
            updatedAt: r.updatedAt ? toIsoString(r.updatedAt) : undefined,
          };
        });
        onUpdate({ bookings });
      },
      handleErr('bookings', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'customers'), orderBy('updatedAt', 'desc'), limit(250)),
      (snap) => {
        const customers = snap.docs.map((d) => d.data() as CustomerSummaryRecord);
        onUpdate({ customers });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'contact_inquiries'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        const inquiries = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as SupportInquiryRecord),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
            updatedAt: r.updatedAt ? toIsoString(r.updatedAt) : undefined,
          };
        });
        onUpdate({ inquiries });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'support_conversations'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        const supportConversations = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as SupportConversationRecord),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
            updatedAt: toIsoString(r.updatedAt),
          };
        });
        onUpdate({ supportConversations });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        const notifications = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as AdminNotificationRecord),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
          };
        });
        onUpdate({ notifications });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'payment_records'), orderBy('createdAt', 'desc'), limit(300)),
      (snap) => {
        const paymentRecords = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as PaymentRecord),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
            updatedAt: r.updatedAt ? toIsoString(r.updatedAt) : undefined,
          };
        });
        onUpdate({ paymentRecords });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'admin_activity_logs'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        const activityLogs = snap.docs.map((d) => {
          const r = d.data() as Record<string, unknown>;
          return {
            ...(r as unknown as AdminActivityLog),
            id: String(r.id || d.id),
            createdAt: toIsoString(r.createdAt),
          };
        });
        onUpdate({ activityLogs });
      },
      () => undefined
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gallery'), orderBy('sortOrder', 'asc'), limit(250)),
      (snap) => {
        const gallery = snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            id: String(raw.id || d.id),
            src: String(raw.src || ''),
            fallbackGradient: 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)',
            alt: String(raw.alt || ''),
            title: String(raw.caption || raw.alt || ''),
            caption: String(raw.caption || ''),
            category: (raw.category as ManagedGalleryAsset['category']) || 'landscapes',
            aspect: 'landscape' as const,
            sortOrder: Number(raw.sortOrder) || 100,
            isPublished: raw.isPublished !== false,
            createdAt: raw.createdAt ? toIsoString(raw.createdAt) : undefined,
            updatedAt: raw.updatedAt ? toIsoString(raw.updatedAt) : undefined,
          };
        });
        onUpdate({ gallery });
      },
      () => undefined
    )
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

export async function updateBookingAndPaymentInFirestore(
  booking: BookingRecord,
  patch: {
    bookingStatus?: BookingOrderStatus;
    paymentStatus?: BookingPaymentStatus;
    paymentMethod?: BookingPaymentMethod;
    adminNotes?: string;
  }
): Promise<void> {
  const bookingId = sanitizeId(booking.id);
  const path = `bookings/${bookingId}`;
  const nextStatus = patch.bookingStatus ?? booking.bookingStatus;
  const nextPaymentStatus = patch.paymentStatus ?? booking.paymentStatus;
  const nextPaymentMethod = patch.paymentMethod ?? booking.paymentMethod;
  const nextNotes = patch.adminNotes !== undefined ? patch.adminNotes : booking.adminNotes;

  try {
    await setDoc(
      doc(db, 'bookings', bookingId),
      {
        ...booking,
        id: bookingId,
        bookingStatus: nextStatus,
        paymentStatus: nextPaymentStatus,
        paymentMethod: nextPaymentMethod,
        adminNotes: nextNotes,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const payId = `pay_${bookingId}`;
    await setDoc(
      doc(db, 'payment_records', payId),
      {
        id: payId,
        bookingId,
        bookingReference: booking.bookingReference,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail || '',
        amountAed: booking.finalAmountAed,
        discountAed: (booking.packageDiscountAed || 0) + (booking.promoDiscountAed || 0),
        paymentMethod: nextPaymentMethod,
        paymentStatus: nextPaymentStatus,
        recordedBy: auth.currentUser?.email || 'admin',
        paidAt: nextPaymentStatus === 'paid' || nextPaymentStatus === 'deposit_paid' ? new Date().toISOString() : null,
        createdAt: booking.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    await logAdminActivity({
      action: 'update_booking',
      targetCollection: 'bookings',
      targetId: bookingId,
      summary: `Updated ${booking.bookingReference}: status=${nextStatus}, payment=${nextPaymentStatus} (${nextPaymentMethod})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function sendAdminSupportReplyInFirestore(
  conversationId: string,
  replyText: string,
  nextStatus: SupportInquiryStatus | SupportChatStatus = 'open'
): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const convId = sanitizeId(conversationId);
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `support_conversations/${convId}/messages/${msgId}`;
  const nowIso = new Date().toISOString();

  try {
    await updateDoc(doc(db, 'support_conversations', convId), {
      lastMessageText: replyText.slice(0, 1000),
      lastSender: 'agent',
      unreadByAdmin: false,
      unreadCount: 0,
      agentTypingAt: null,
      adminLastSeenAt: nowIso,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'support_conversations', convId, 'messages', msgId), {
      id: msgId,
      conversationId: convId,
      sender: 'agent',
      text: replyText.slice(0, 2000),
      status: 'delivered',
      deliveredAt: nowIso,
      createdAt: serverTimestamp(),
    });
    await markSupportMessagesSeenInFirestore(convId, 'agent');
    await logAdminActivity({
      action: 'support_reply',
      targetCollection: 'support_conversations',
      targetId: convId,
      summary: `Sent live support reply (${nextStatus})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateSupportConversationStatusInFirestore(
  conversationId: string,
  status: SupportInquiryStatus | SupportChatStatus
): Promise<void> {
  const conn = await testConnection();
  if (!conn.firestoreReachable) return;
  const convId = sanitizeId(conversationId);
  try {
    await updateDoc(doc(db, 'support_conversations', convId), {
      status,
      unreadByAdmin: false,
      unreadCount: 0,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      action: 'support_status',
      targetCollection: 'support_conversations',
      targetId: convId,
      summary: `Set support conversation status to ${status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `support_conversations/${convId}`);
  }
}

export async function upsertGalleryItemInFirestore(item: {
  id?: string;
  src: string;
  alt: string;
  caption: string;
  category: ManagedGalleryAsset['category'];
  sortOrder: number;
  isPublished: boolean;
}): Promise<ManagedGalleryAsset> {
  const id = sanitizeId(item.id || `gal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const nowIso = new Date().toISOString();
  const payload = {
    id,
    src: item.src.trim(),
    alt: item.alt.trim(),
    caption: item.caption.trim(),
    category: item.category,
    sortOrder: Number(item.sortOrder) || 100,
    isPublished: Boolean(item.isPublished),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  try {
    await setDoc(doc(db, 'gallery', id), payload, { merge: true });
    await logAdminActivity({
      action: item.id ? 'update_gallery' : 'create_gallery',
      targetCollection: 'gallery',
      targetId: id,
      summary: `${item.id ? 'Updated' : 'Added'} gallery item "${payload.caption || payload.alt}"`,
    });
    return {
      ...payload,
      title: payload.caption || payload.alt,
      fallbackGradient: 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)',
      aspect: 'landscape',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gallery/${id}`);
  }
}

export async function deleteGalleryItemInFirestore(id: string): Promise<void> {
  const cleanId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'gallery', cleanId));
    await logAdminActivity({
      action: 'delete_gallery',
      targetCollection: 'gallery',
      targetId: cleanId,
      summary: `Deleted gallery item ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gallery/${cleanId}`);
  }
}

export async function upsertPackageInFirestore(pkg: PackageOverrideRecord & { title?: string }): Promise<void> {
  const cleanId = sanitizeId(pkg.id);
  try {
    await setDoc(
      doc(db, 'packages', cleanId),
      {
        ...pkg,
        id: cleanId,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    await logAdminActivity({
      action: 'update_package',
      targetCollection: 'packages',
      targetId: cleanId,
      summary: `Updated package ${pkg.title || cleanId} (Adult: AED ${pkg.adultPrice}, Sale: ${pkg.sellingPrice ?? '—'})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `packages/${cleanId}`);
  }
}

export async function saveSiteSettingsInFirestore(settings: Partial<SiteSettings>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'site_settings', 'default'),
      {
        ...settings,
        id: 'default',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    await logAdminActivity({
      action: 'update_site_settings',
      targetCollection: 'site_settings',
      targetId: 'default',
      summary: 'Updated website contact, announcement, hero, and pricing settings',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_settings/default');
  }
}

export async function moderateReviewInFirestore(
  review: CustomerReview,
  patch: { status?: CustomerReviewStatus; isFeatured?: boolean; isVerifiedBooking?: boolean }
): Promise<void> {
  const cleanId = sanitizeId(review.id);
  const { bookingReference, ...publicReviewFields } = review;
  try {
    await setDoc(
      doc(db, 'reviews', cleanId),
      {
        ...publicReviewFields,
        id: cleanId,
        status: patch.status ?? review.status,
        isFeatured: patch.isFeatured !== undefined ? patch.isFeatured : review.isFeatured,
        isVerifiedBooking:
          patch.isVerifiedBooking !== undefined ? patch.isVerifiedBooking : review.isVerifiedBooking,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    if (bookingReference) {
      await setDoc(
        doc(db, 'review_verifications', cleanId),
        { reviewId: cleanId, bookingReference, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    }
    await logAdminActivity({
      action: 'moderate_review',
      targetCollection: 'reviews',
      targetId: cleanId,
      summary: `Moderated review by ${review.customerName}: status=${patch.status ?? review.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${cleanId}`);
  }
}

export async function deleteReviewInFirestore(id: string): Promise<void> {
  const cleanId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'reviews', cleanId));
    await logAdminActivity({
      action: 'delete_review',
      targetCollection: 'reviews',
      targetId: cleanId,
      summary: `Deleted review ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${cleanId}`);
  }
}

export async function markNotificationReadInFirestore(id: string, isRead = true): Promise<void> {
  const cleanId = sanitizeId(id);
  try {
    await updateDoc(doc(db, 'notifications', cleanId), { isRead });
  } catch {
    // Fallback handled by Express API
  }
}

export async function markAllNotificationsReadInFirestore(): Promise<void> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('isRead', '==', false), limit(100))
    );
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.update(d.ref, { isRead: true }));
    await batch.commit();
  } catch {
    // Fallback handled by Express API
  }
}

export async function seedFirestoreDefaultsNonDestructive(existingData?: {
  bookings?: BookingRecord[];
  offers?: DynamicOffer[];
  reviews?: CustomerReview[];
  inquiries?: SupportInquiryRecord[];
  scratchSettings?: ScratchSettings;
  scratchRewards?: ScratchReward[];
  testimonials?: AdminTestimonial[];
  promotionSettings?: PromotionSettings;
  siteSettings?: SiteSettings | null;
}): Promise<{ createdCount: number }> {
  let createdCount = 0;
  const nowIso = new Date().toISOString();

  // Site settings
  const ssRef = doc(db, 'site_settings', 'default');
  if (!(await getDoc(ssRef)).exists()) {
    await setDoc(ssRef, { ...(existingData?.siteSettings || DEFAULT_SITE_SETTINGS), id: 'default', updatedAt: nowIso });
    createdCount += 1;
  }

  // Promotion settings
  const promoRef = doc(db, 'promotion_settings', 'default');
  if (!(await getDoc(promoRef)).exists()) {
    await setDoc(promoRef, existingData?.promotionSettings || { promoSectionEnabled: true, featuredOfferId: null, updatedAt: nowIso });
    createdCount += 1;
  }

  // Scratch settings
  const scrSetRef = doc(db, 'scratch_settings', 'default');
  if (!(await getDoc(scrSetRef)).exists()) {
    await setDoc(
      scrSetRef,
      existingData?.scratchSettings || {
        isEnabled: true,
        popupDelaySeconds: 3,
        expiryMinutes: 10,
        dailyScratchLimit: 1,
        soundEnabled: true,
        updatedAt: nowIso,
      }
    );
    createdCount += 1;
  }

  // Packages
  for (let i = 0; i < SAFARI_PACKAGES.length; i += 1) {
    const pkg = SAFARI_PACKAGES[i];
    const id = sanitizeId(pkg.id);
    const refDoc = doc(db, 'packages', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, {
        id,
        slug: pkg.slug,
        routePath: pkg.routePath,
        title: pkg.name,
        adultPrice: pkg.adultPrice,
        sellingPrice: pkg.sellingPrice ?? null,
        privateVehiclePrice: pkg.privateVehiclePrice ?? null,
        discountPercentage: pkg.discountPercentage ?? 0,
        availability: pkg.availability,
        featured: Boolean(pkg.featured),
        isPublished: true,
        sortOrder: (i + 1) * 10,
        updatedAt: nowIso,
      });
      createdCount += 1;
    }
  }

  // Gallery
  for (let i = 0; i < DEFAULT_MANAGED_GALLERY.length; i += 1) {
    const g = DEFAULT_MANAGED_GALLERY[i];
    const id = sanitizeId(g.id);
    const refDoc = doc(db, 'gallery', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, {
        id,
        src: g.src,
        alt: g.alt,
        caption: g.caption || g.title,
        category: g.category,
        sortOrder: (i + 1) * 10,
        isPublished: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      createdCount += 1;
    }
  }

  // Offers
  const offersToSync = existingData?.offers?.length ? existingData.offers : [];
  for (const o of offersToSync) {
    const id = sanitizeId(o.id);
    const refDoc = doc(db, 'offers', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, { ...o, id });
      createdCount += 1;
    }
  }
  if (offersToSync.length === 0) {
    for (let i = 0; i < CONFIGURED_OFFERS.length; i += 1) {
      const o = CONFIGURED_OFFERS[i];
      const id = sanitizeId(o.id);
      const refDoc = doc(db, 'offers', id);
      if (!(await getDoc(refDoc)).exists()) {
        await setDoc(refDoc, {
          id,
          title: o.title,
          subtitle: o.subtitle,
          description: o.subtitle,
          badge: o.badge,
          discountType: o.offerType || 'percentage',
          discountValue: o.discountPercentage || 0,
          status: o.isActive ? 'active' : 'paused',
          priority: (i + 1) * 10,
          updatedAt: nowIso,
        });
        createdCount += 1;
      }
    }
  }

  // Existing bookings, inquiries, reviews
  for (const b of existingData?.bookings || []) {
    const id = sanitizeId(b.id);
    const refDoc = doc(db, 'bookings', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, { ...b, id });
      createdCount += 1;
    }
  }
  for (const inq of existingData?.inquiries || []) {
    const id = sanitizeId(inq.id);
    const refDoc = doc(db, 'contact_inquiries', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, { ...inq, id });
      createdCount += 1;
    }
  }
  for (const rev of existingData?.reviews || []) {
    const id = sanitizeId(rev.id);
    const { bookingReference, ...publicRev } = rev;
    const refDoc = doc(db, 'reviews', id);
    if (!(await getDoc(refDoc)).exists()) {
      await setDoc(refDoc, { ...publicRev, id });
      createdCount += 1;
    }
    if (bookingReference) {
      await setDoc(
        doc(db, 'review_verifications', id),
        { reviewId: id, bookingReference, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    }
  }

  await logAdminActivity({
    action: 'sync_firestore',
    targetCollection: 'system',
    summary: `Non-destructive Firestore sync completed (${createdCount} new records initialized)`,
  });

  return { createdCount };
}

export type { ScratchClaim, ScratchRedemptionRecord };
