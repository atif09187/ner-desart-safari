import type { Firestore } from 'firebase-admin/firestore';
import type {
  AdminActivityLog,
  AdminNotificationRecord,
  AdminTestimonial,
  BookingRecord,
  CustomerSummaryRecord,
  DynamicOffer,
  OfferRedemptionRecord,
  PackageOverrideRecord,
  PaymentRecord,
  PromotionSettings,
  ScratchClaim,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
  SupportConversationRecord,
  SupportInquiryRecord,
} from '../types/offers.ts';
import type {
  CustomerReview,
  SiteSettings,
  SupportMessage,
} from '../types/site.ts';

export interface FirestoreSyncConversation extends SupportConversationRecord {
  messages: SupportMessage[];
}

export interface FirestoreSyncStoreState {
  offers: DynamicOffer[];
  redemptions: OfferRedemptionRecord[];
  analyticsEvents: unknown[];
  promotionSettings: PromotionSettings;
  visitorTimers: unknown[];
  testimonials: AdminTestimonial[];
  reviews: CustomerReview[];
  scratchSettings: ScratchSettings;
  scratchRewards: ScratchReward[];
  scratchClaims: ScratchClaim[];
  scratchRedemptions: ScratchRedemptionRecord[];
  bookings: BookingRecord[];
  supportInquiries: SupportInquiryRecord[];
  packageOverrides: PackageOverrideRecord[];
  siteSettings: Partial<SiteSettings>;
  notifications: AdminNotificationRecord[];
  paymentRecords: PaymentRecord[];
  galleryItems: Array<Record<string, unknown> & { id: string }>;
  activityLogs: AdminActivityLog[];
  supportConversations: FirestoreSyncConversation[];
}

export interface FirestoreBatchOp {
  type: 'set' | 'delete';
  path: string;
  data?: Record<string, unknown>;
}

export class FirestorePersistenceError extends Error {
  statusCode: number;
  constructor(message = 'Unable to save changes to the database. Please try again.') {
    super(message);
    this.name = 'FirestorePersistenceError';
    this.statusCode = 503;
  }
}

export function sanitizeFirestoreDocId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 120) || 'doc_invalid';
}

export function stripUndefinedDeep<T>(value: T): T {
  if (value === undefined) {
    return null as T;
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefinedDeep(v);
    }
  }
  return out as T;
}

function stableJson(value: unknown): string {
  return JSON.stringify(stripUndefinedDeep(value));
}

function splitReviewPrivacy(review: CustomerReview & { clientRequestId?: string }): {
  publicDoc: Record<string, unknown>;
  verificationDoc: Record<string, unknown> | null;
} {
  const { bookingReference, clientRequestId, ...rest } = review;
  const safePhoto =
    typeof rest.photoUrl === 'string' && rest.photoUrl.startsWith('data:')
      ? null
      : (rest.photoUrl ?? null);
  const publicDoc = stripUndefinedDeep({
    ...rest,
    photoUrl: safePhoto,
  }) as Record<string, unknown>;
  const verificationDoc =
    bookingReference || clientRequestId
      ? (stripUndefinedDeep({
          reviewId: sanitizeFirestoreDocId(review.id),
          ...(bookingReference ? { bookingReference } : {}),
          ...(clientRequestId ? { clientRequestId } : {}),
          updatedAt: review.updatedAt || review.createdAt,
        }) as Record<string, unknown>)
      : null;
  return { publicDoc, verificationDoc };
}

function diffCollectionByKey(
  collectionPath: string,
  prevItems: Array<{ id: string; data: Record<string, unknown> }>,
  nextItems: Array<{ id: string; data: Record<string, unknown> }>,
  ops: FirestoreBatchOp[]
): void {
  const prevMap = new Map<string, string>();
  for (const item of prevItems) {
    const id = sanitizeFirestoreDocId(item.id);
    prevMap.set(id, stableJson(item.data));
  }
  const nextIds = new Set<string>();
  for (const item of nextItems) {
    const id = sanitizeFirestoreDocId(item.id);
    nextIds.add(id);
    const serialized = stableJson(item.data);
    if (prevMap.get(id) !== serialized) {
      ops.push({
        type: 'set',
        path: `${collectionPath}/${id}`,
        data: JSON.parse(serialized) as Record<string, unknown>,
      });
    }
  }
  for (const prevId of prevMap.keys()) {
    if (!nextIds.has(prevId)) {
      ops.push({
        type: 'delete',
        path: `${collectionPath}/${prevId}`,
      });
    }
  }
}

export function computeStoreFirestoreDiff(
  prev: FirestoreSyncStoreState,
  next: FirestoreSyncStoreState,
  deriveCustomers: (bookings: BookingRecord[]) => CustomerSummaryRecord[]
): FirestoreBatchOp[] {
  const ops: FirestoreBatchOp[] = [];

  // Singletons
  if (stableJson(prev.promotionSettings) !== stableJson(next.promotionSettings)) {
    ops.push({
      type: 'set',
      path: 'promotion_settings/default',
      data: stripUndefinedDeep({ ...next.promotionSettings }) as Record<string, unknown>,
    });
  }
  if (stableJson(prev.scratchSettings) !== stableJson(next.scratchSettings)) {
    ops.push({
      type: 'set',
      path: 'scratch_settings/default',
      data: stripUndefinedDeep({ ...next.scratchSettings }) as Record<string, unknown>,
    });
  }
  if (stableJson(prev.siteSettings) !== stableJson(next.siteSettings)) {
    ops.push({
      type: 'set',
      path: 'site_settings/default',
      data: stripUndefinedDeep({ id: 'default', ...next.siteSettings }) as Record<string, unknown>,
    });
  }

  // Standard collections
  diffCollectionByKey(
    'offers',
    prev.offers.map((o) => ({ id: o.id, data: o as unknown as Record<string, unknown> })),
    next.offers.map((o) => ({ id: o.id, data: o as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'offer_redemptions',
    prev.redemptions.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    next.redemptions.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'testimonials',
    prev.testimonials.map((t) => ({ id: t.id, data: t as unknown as Record<string, unknown> })),
    next.testimonials.map((t) => ({ id: t.id, data: t as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'scratch_rewards',
    prev.scratchRewards.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    next.scratchRewards.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'scratch_claims',
    prev.scratchClaims.map((c) => ({ id: c.id, data: c as unknown as Record<string, unknown> })),
    next.scratchClaims.map((c) => ({ id: c.id, data: c as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'scratch_redemptions',
    prev.scratchRedemptions.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    next.scratchRedemptions.map((r) => ({ id: r.id, data: r as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'bookings',
    prev.bookings.map((b) => ({ id: b.id, data: b as unknown as Record<string, unknown> })),
    next.bookings.map((b) => ({ id: b.id, data: b as unknown as Record<string, unknown> })),
    ops
  );

  // Customers derived cleanly from bookings (prevents duplicates & stays synchronized)
  const prevCustomers = deriveCustomers(prev.bookings);
  const nextCustomers = deriveCustomers(next.bookings);
  diffCollectionByKey(
    'customers',
    prevCustomers.map((c) => ({
      id: sanitizeFirestoreDocId(c.key),
      data: c as unknown as Record<string, unknown>,
    })),
    nextCustomers.map((c) => ({
      id: sanitizeFirestoreDocId(c.key),
      data: c as unknown as Record<string, unknown>,
    })),
    ops
  );

  diffCollectionByKey(
    'payment_records',
    prev.paymentRecords.map((p) => ({ id: p.id, data: p as unknown as Record<string, unknown> })),
    next.paymentRecords.map((p) => ({ id: p.id, data: p as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'contact_inquiries',
    prev.supportInquiries.map((i) => ({ id: i.id, data: i as unknown as Record<string, unknown> })),
    next.supportInquiries.map((i) => ({ id: i.id, data: i as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'packages',
    prev.packageOverrides.map((p) => ({ id: p.id, data: p as unknown as Record<string, unknown> })),
    next.packageOverrides.map((p) => ({ id: p.id, data: p as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'gallery',
    prev.galleryItems
      .filter((g) => !String(g.src || '').startsWith('data:'))
      .map((g) => ({ id: g.id, data: g })),
    next.galleryItems
      .filter((g) => !String(g.src || '').startsWith('data:'))
      .map((g) => ({ id: g.id, data: g })),
    ops
  );
  diffCollectionByKey(
    'notifications',
    prev.notifications.map((n) => ({ id: n.id, data: n as unknown as Record<string, unknown> })),
    next.notifications.map((n) => ({ id: n.id, data: n as unknown as Record<string, unknown> })),
    ops
  );
  diffCollectionByKey(
    'admin_activity_logs',
    prev.activityLogs.map((l) => ({ id: l.id, data: l as unknown as Record<string, unknown> })),
    next.activityLogs.map((l) => ({ id: l.id, data: l as unknown as Record<string, unknown> })),
    ops
  );

  // Reviews (public fields ONLY) + review_verifications (private bookingReference/clientRequestId)
  const prevPublicReviews: Array<{ id: string; data: Record<string, unknown> }> = [];
  const prevVerifications: Array<{ id: string; data: Record<string, unknown> }> = [];
  for (const r of prev.reviews as Array<CustomerReview & { clientRequestId?: string }>) {
    const split = splitReviewPrivacy(r);
    prevPublicReviews.push({ id: r.id, data: split.publicDoc });
    if (split.verificationDoc) {
      prevVerifications.push({ id: r.id, data: split.verificationDoc });
    }
  }
  const nextPublicReviews: Array<{ id: string; data: Record<string, unknown> }> = [];
  const nextVerifications: Array<{ id: string; data: Record<string, unknown> }> = [];
  for (const r of next.reviews as Array<CustomerReview & { clientRequestId?: string }>) {
    const split = splitReviewPrivacy(r);
    nextPublicReviews.push({ id: r.id, data: split.publicDoc });
    if (split.verificationDoc) {
      nextVerifications.push({ id: r.id, data: split.verificationDoc });
    }
  }
  diffCollectionByKey('reviews', prevPublicReviews, nextPublicReviews, ops);
  diffCollectionByKey('review_verifications', prevVerifications, nextVerifications, ops);

  // Support conversations headers + nested messages subcollection
  const prevConvHeaders = prev.supportConversations.map(({ messages: _m, ...header }) => ({
    id: header.id,
    data: header as unknown as Record<string, unknown>,
  }));
  const nextConvHeaders = next.supportConversations.map(({ messages: _m, ...header }) => ({
    id: header.id,
    data: header as unknown as Record<string, unknown>,
  }));
  diffCollectionByKey('support_conversations', prevConvHeaders, nextConvHeaders, ops);

  const prevConvMap = new Map<string, SupportMessage[]>();
  for (const c of prev.supportConversations) {
    prevConvMap.set(sanitizeFirestoreDocId(c.id), c.messages || []);
  }
  const nextConvIds = new Set<string>();
  for (const c of next.supportConversations) {
    const convId = sanitizeFirestoreDocId(c.id);
    nextConvIds.add(convId);
    const prevMsgs = prevConvMap.get(convId) || [];
    const nextMsgs = c.messages || [];
    diffCollectionByKey(
      `support_conversations/${convId}/messages`,
      prevMsgs.map((m) => ({
        id: m.id,
        data: { ...m, createdAt: m.timestamp || new Date().toISOString() } as unknown as Record<string, unknown>,
      })),
      nextMsgs.map((m) => ({
        id: m.id,
        data: { ...m, createdAt: m.timestamp || new Date().toISOString() } as unknown as Record<string, unknown>,
      })),
      ops
    );
  }
  // Delete orphaned messages if a conversation was removed
  for (const [prevConvId, prevMsgs] of prevConvMap.entries()) {
    if (!nextConvIds.has(prevConvId)) {
      for (const m of prevMsgs) {
        ops.push({
          type: 'delete',
          path: `support_conversations/${prevConvId}/messages/${sanitizeFirestoreDocId(m.id)}`,
        });
      }
    }
  }

  return ops;
}

export async function commitFirestoreBatchOps(
  db: Firestore,
  ops: FirestoreBatchOp[]
): Promise<void> {
  if (ops.length === 0) return;
  const CHUNK_SIZE = 400; // Stay safely under Firestore's 500-op WriteBatch limit
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const slice = ops.slice(i, i + CHUNK_SIZE);
    const batch = db.batch();
    for (const op of slice) {
      const ref = db.doc(op.path);
      if (op.type === 'delete') {
        batch.delete(ref);
      } else {
        batch.set(ref, op.data || {}, { merge: false });
      }
    }
    await batch.commit();
  }
}

export async function hydrateStoreFromFirestore(
  db: Firestore,
  defaults: FirestoreSyncStoreState
): Promise<FirestoreSyncStoreState> {
  const [
    offersSnap,
    redemptionsSnap,
    promoSnap,
    testimonialsSnap,
    scratchSettingsSnap,
    scratchRewardsSnap,
    scratchClaimsSnap,
    scratchRedemptionsSnap,
    bookingsSnap,
    inquiriesSnap,
    packagesSnap,
    siteSettingsSnap,
    notificationsSnap,
    paymentsSnap,
    gallerySnap,
    activityLogsSnap,
    reviewsSnap,
    reviewVerificationsSnap,
    conversationsSnap,
  ] = await Promise.all([
    db.collection('offers').get(),
    db.collection('offer_redemptions').get(),
    db.doc('promotion_settings/default').get(),
    db.collection('testimonials').get(),
    db.doc('scratch_settings/default').get(),
    db.collection('scratch_rewards').get(),
    db.collection('scratch_claims').get(),
    db.collection('scratch_redemptions').get(),
    db.collection('bookings').get(),
    db.collection('contact_inquiries').get(),
    db.collection('packages').get(),
    db.doc('site_settings/default').get(),
    db.collection('notifications').get(),
    db.collection('payment_records').get(),
    db.collection('gallery').get(),
    db.collection('admin_activity_logs').get(),
    db.collection('reviews').get(),
    db.collection('review_verifications').get(),
    db.collection('support_conversations').get(),
  ]);

  const verificationById = new Map<string, Record<string, unknown>>();
  for (const d of reviewVerificationsSnap.docs) {
    verificationById.set(d.id, d.data() as Record<string, unknown>);
  }

  const reviews: CustomerReview[] = reviewsSnap.docs.map((d) => {
    const pub = d.data() as CustomerReview;
    const priv = verificationById.get(d.id);
    return {
      ...pub,
      id: pub.id || d.id,
      ...(priv?.bookingReference ? { bookingReference: String(priv.bookingReference) } : {}),
      ...(priv?.clientRequestId ? { clientRequestId: String(priv.clientRequestId) } : {}),
    } as CustomerReview;
  });

  const supportConversations: FirestoreSyncConversation[] = await Promise.all(
    conversationsSnap.docs.map(async (convDoc) => {
      const header = convDoc.data() as SupportConversationRecord;
      const msgsSnap = await convDoc.ref.collection('messages').get();
      const messages = msgsSnap.docs
        .map((m) => m.data() as SupportMessage)
        .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));
      return {
        ...header,
        id: header.id || convDoc.id,
        messages,
      };
    })
  );

  // Preserve package overrides keyed by canonical package id
  const packageOverrides: PackageOverrideRecord[] = packagesSnap.docs
    .map((d) => {
      const raw = d.data() as Partial<PackageOverrideRecord> & { id?: string; packageId?: string };
      const id = String(raw.id || raw.packageId || d.id);
      return {
        ...raw,
        id,
      } as PackageOverrideRecord;
    })
    .filter((p) => Boolean(p.id));

  const offers =
    offersSnap.docs.length > 0
      ? offersSnap.docs.map((d) => ({ ...(d.data() as DynamicOffer), id: (d.data() as DynamicOffer).id || d.id }))
      : defaults.offers;
  const scratchRewards =
    scratchRewardsSnap.docs.length > 0
      ? scratchRewardsSnap.docs.map((d) => ({ ...(d.data() as ScratchReward), id: (d.data() as ScratchReward).id || d.id }))
      : defaults.scratchRewards;
  const galleryItems =
    gallerySnap.docs.length > 0
      ? gallerySnap.docs.map((d) => ({ ...(d.data() as Record<string, unknown>), id: String(d.data().id || d.id) }))
      : defaults.galleryItems;

  return {
    offers,
    redemptions: redemptionsSnap.docs.map((d) => d.data() as OfferRedemptionRecord),
    analyticsEvents: [],
    promotionSettings: promoSnap.exists
      ? (promoSnap.data() as PromotionSettings)
      : defaults.promotionSettings,
    visitorTimers: [],
    testimonials: testimonialsSnap.docs.map((d) => d.data() as AdminTestimonial),
    reviews,
    scratchSettings: scratchSettingsSnap.exists
      ? (scratchSettingsSnap.data() as ScratchSettings)
      : defaults.scratchSettings,
    scratchRewards,
    scratchClaims: scratchClaimsSnap.docs.map((d) => d.data() as ScratchClaim),
    scratchRedemptions: scratchRedemptionsSnap.docs.map((d) => d.data() as ScratchRedemptionRecord),
    bookings: bookingsSnap.docs.map((d) => d.data() as BookingRecord),
    supportInquiries: inquiriesSnap.docs.map((d) => d.data() as SupportInquiryRecord),
    packageOverrides,
    siteSettings: siteSettingsSnap.exists
      ? (siteSettingsSnap.data() as Partial<SiteSettings>)
      : defaults.siteSettings,
    notifications: notificationsSnap.docs.map((d) => d.data() as AdminNotificationRecord),
    paymentRecords: paymentsSnap.docs.map((d) => d.data() as PaymentRecord),
    galleryItems,
    activityLogs: activityLogsSnap.docs.map((d) => d.data() as AdminActivityLog),
    supportConversations,
  };
}
