import { createHash, randomUUID } from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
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
import type { CustomerReview, SiteSettings, SupportMessage } from '../types/site.ts';

export interface SyncConversation extends SupportConversationRecord {
  messages: SupportMessage[];
}

export interface SyncStoreState {
  offers: DynamicOffer[];
  redemptions: OfferRedemptionRecord[];
  analyticsEvents: Array<{ id: string } & Record<string, unknown>>;
  promotionSettings: PromotionSettings;
  visitorTimers: Array<{ visitorKey: string; offerId: string; timerVersion: number } & Record<string, unknown>>;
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
  supportConversations: SyncConversation[];
}

export class FirestorePersistenceError extends Error {
  statusCode: number;
  constructor(message = 'Unable to save changes to Cloud Firestore. Please try again.') {
    super(message);
    this.name = 'FirestorePersistenceError';
    this.statusCode = 503;
  }
}

export function sanitizeDocId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 120) || 'doc_invalid';
}

function stableJson(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function stripDataUrl(val?: string | null): string | null {
  if (!val || typeof val !== 'string') return null;
  return val.trim().startsWith('data:') ? null : val.trim();
}

function removeUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(removeUndefinedDeep) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = removeUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export interface FirestoreSyncOp {
  path: string; // Firestore collection path (supports subcollections)
  upserts: Array<{ id: string; data: Record<string, unknown> }>;
  deletes: string[];
}

function diffCollectionDocs(
  collectionPath: string,
  prevDocs: Array<{ id: string; data: Record<string, unknown> }>,
  nextDocs: Array<{ id: string; data: Record<string, unknown> }>
): FirestoreSyncOp | null {
  const prevMap = new Map<string, string>();
  for (const item of prevDocs) {
    prevMap.set(item.id, stableJson(item.data));
  }
  const upserts: Array<{ id: string; data: Record<string, unknown> }> = [];
  const nextIds = new Set<string>();
  for (const item of nextDocs) {
    nextIds.add(item.id);
    if (prevMap.get(item.id) !== stableJson(item.data)) {
      upserts.push({ id: item.id, data: removeUndefinedDeep(item.data) });
    }
  }
  const deletes: string[] = [];
  for (const prevId of prevMap.keys()) {
    if (!nextIds.has(prevId)) {
      deletes.push(prevId);
    }
  }
  if (upserts.length === 0 && deletes.length === 0) return null;
  return { path: collectionPath, upserts, deletes };
}

function splitReview(r: CustomerReview & { clientRequestId?: string }): {
  id: string;
  publicDoc: Record<string, unknown>;
  verificationDoc: Record<string, unknown> | null;
} {
  const id = sanitizeDocId(r.id);
  const publicDoc: Record<string, unknown> = removeUndefinedDeep({
    id,
    customerName: r.customerName,
    customerLocation: r.customerLocation || null,
    source: r.source === 'google' ? 'google' : 'company',
    status: r.status || 'pending',
    isFeatured: Boolean(r.isFeatured),
    rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
    reviewText: r.reviewText,
    packageId: r.packageId || null,
    packageName: r.packageName || null,
    travelDate: r.travelDate || null,
    travelerType: r.travelerType || null,
    photoUrl: stripDataUrl(r.photoUrl),
    isVerifiedBooking: Boolean(r.isVerifiedBooking),
    importedByAdmin: Boolean(r.importedByAdmin),
    submittedAt: r.submittedAt || r.createdAt || new Date().toISOString(),
    createdAt: r.createdAt || new Date().toISOString(),
    updatedAt: r.updatedAt || r.createdAt || new Date().toISOString(),
  });
  const verificationDoc =
    r.bookingReference || r.clientRequestId
      ? removeUndefinedDeep({
          reviewId: id,
          bookingReference: r.bookingReference || null,
          clientRequestId: r.clientRequestId || null,
          updatedAt: r.updatedAt || r.createdAt || new Date().toISOString(),
        })
      : null;
  return { id, publicDoc, verificationDoc };
}

function mapGalleryItem(g: Record<string, unknown> & { id: string }): { id: string; data: Record<string, unknown> } | null {
  const safeSrc = stripDataUrl(typeof g.src === 'string' ? g.src : '');
  if (!safeSrc) return null;
  const id = sanitizeDocId(g.id);
  return {
    id,
    data: removeUndefinedDeep({
      id,
      src: safeSrc,
      alt: String(g.alt || ''),
      caption: String(g.caption || g.title || ''),
      title: String(g.title || g.caption || ''),
      category: String(g.category || 'landscapes'),
      aspect: String(g.aspect || 'landscape'),
      fallbackGradient: String(
        g.fallbackGradient || 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)'
      ),
      sortOrder: Number(g.sortOrder) || 100,
      isPublished: g.isPublished !== false,
      createdAt: typeof g.createdAt === 'string' ? g.createdAt : new Date().toISOString(),
      updatedAt: typeof g.updatedAt === 'string' ? g.updatedAt : new Date().toISOString(),
    }),
  };
}

function mapConversationHeader(c: SupportConversationRecord): { id: string; data: Record<string, unknown> } {
  const id = sanitizeDocId(c.id);
  return {
    id,
    data: removeUndefinedDeep({
      id,
      ownerUid: c.ownerUid || null,
      visitorKey: c.visitorKey || '',
      customerName: c.customerName || 'Guest',
      customerEmail: c.customerEmail || '',
      customerWhatsapp: c.customerWhatsapp || '',
      topic: c.topic || 'Support',
      status: c.status || 'open',
      lastMessageText: c.lastMessageText || '',
      lastSender: c.lastSender === 'agent' ? 'agent' : 'customer',
      unreadByAdmin: Boolean(c.unreadByAdmin),
      unreadCount: Math.max(0, Number(c.unreadCount) || 0),
      ackSent: Boolean(c.ackSent),
      customerTypingAt: c.customerTypingAt || null,
      agentTypingAt: c.agentTypingAt || null,
      customerLastSeenAt: c.customerLastSeenAt || null,
      adminLastSeenAt: c.adminLastSeenAt || null,
      createdAt: c.createdAt || new Date().toISOString(),
      updatedAt: c.updatedAt || new Date().toISOString(),
    }),
  };
}

export function computeStoreFirestoreDiff(
  prev: SyncStoreState,
  next: SyncStoreState,
  deriveCustomers: (bookings: BookingRecord[]) => CustomerSummaryRecord[]
): FirestoreSyncOp[] {
  const ops: FirestoreSyncOp[] = [];
  const push = (op: FirestoreSyncOp | null) => {
    if (op) ops.push(op);
  };

  if (stableJson(prev.siteSettings) !== stableJson(next.siteSettings)) {
    ops.push({
      path: 'site_settings',
      upserts: [
        {
          id: 'default',
          data: removeUndefinedDeep({
            data: next.siteSettings || {},
            updatedAt: new Date().toISOString(),
          }),
        },
      ],
      deletes: [],
    });
  }

  if (stableJson(prev.promotionSettings) !== stableJson(next.promotionSettings)) {
    ops.push({
      path: 'promotion_settings',
      upserts: [
        {
          id: 'default',
          data: removeUndefinedDeep({
            promoSectionEnabled: next.promotionSettings.promoSectionEnabled !== false,
            featuredOfferId: next.promotionSettings.featuredOfferId ?? null,
            updatedAt: next.promotionSettings.updatedAt || new Date().toISOString(),
          }),
        },
      ],
      deletes: [],
    });
  }

  if (stableJson(prev.scratchSettings) !== stableJson(next.scratchSettings)) {
    ops.push({
      path: 'scratch_settings',
      upserts: [
        {
          id: 'default',
          data: removeUndefinedDeep({
            isEnabled: next.scratchSettings.isEnabled !== false,
            popupDelaySeconds: Number(next.scratchSettings.popupDelaySeconds ?? 3),
            expiryMinutes: Number(next.scratchSettings.expiryMinutes ?? 10),
            dailyScratchLimit: Number(next.scratchSettings.dailyScratchLimit ?? 1),
            soundEnabled: next.scratchSettings.soundEnabled !== false,
            updatedAt: next.scratchSettings.updatedAt || new Date().toISOString(),
          }),
        },
      ],
      deletes: [],
    });
  }

  push(
    diffCollectionDocs(
      'packages',
      prev.packageOverrides.map((p) => ({
        id: sanitizeDocId(p.id),
        data: { ...p, id: sanitizeDocId(p.id) },
      })),
      next.packageOverrides.map((p) => ({
        id: sanitizeDocId(p.id),
        data: { ...p, id: sanitizeDocId(p.id) },
      }))
    )
  );

  push(
    diffCollectionDocs(
      'gallery',
      prev.galleryItems.map(mapGalleryItem).filter(Boolean) as Array<{ id: string; data: Record<string, unknown> }>,
      next.galleryItems.map(mapGalleryItem).filter(Boolean) as Array<{ id: string; data: Record<string, unknown> }>
    )
  );

  push(
    diffCollectionDocs(
      'testimonials',
      prev.testimonials.map((t) => ({ id: sanitizeDocId(t.id), data: { ...t, id: sanitizeDocId(t.id) } })),
      next.testimonials.map((t) => ({ id: sanitizeDocId(t.id), data: { ...t, id: sanitizeDocId(t.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'offers',
      prev.offers.map((o) => ({ id: sanitizeDocId(o.id), data: { ...o, id: sanitizeDocId(o.id) } })),
      next.offers.map((o) => ({ id: sanitizeDocId(o.id), data: { ...o, id: sanitizeDocId(o.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'offer_redemptions',
      prev.redemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.redemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );

  const mapTimer = (t: SyncStoreState['visitorTimers'][number]) => ({
    id: createHash('sha256').update(JSON.stringify([t.visitorKey, t.offerId, t.timerVersion])).digest('hex'),
    data: t,
  });
  push(diffCollectionDocs('visitor_offer_timers', prev.visitorTimers.map(mapTimer), next.visitorTimers.map(mapTimer)));
  const mapEvent = (e: SyncStoreState['analyticsEvents'][number]) => ({ id: sanitizeDocId(e.id), data: e });
  push(diffCollectionDocs('offer_analytics', prev.analyticsEvents.map(mapEvent), next.analyticsEvents.map(mapEvent)));

  push(
    diffCollectionDocs(
      'scratch_rewards',
      prev.scratchRewards.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.scratchRewards.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'scratch_claims',
      prev.scratchClaims.map((c) => ({ id: sanitizeDocId(c.id), data: { ...c, id: sanitizeDocId(c.id) } })),
      next.scratchClaims.map((c) => ({ id: sanitizeDocId(c.id), data: { ...c, id: sanitizeDocId(c.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'scratch_redemptions',
      prev.scratchRedemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.scratchRedemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );

  const prevCustomers = deriveCustomers(prev.bookings);
  const nextCustomers = deriveCustomers(next.bookings);
  push(
    diffCollectionDocs(
      'customers',
      prevCustomers.map((c) => ({ id: sanitizeDocId(c.key), data: { ...c, customerKey: sanitizeDocId(c.key) } })),
      nextCustomers.map((c) => ({ id: sanitizeDocId(c.key), data: { ...c, customerKey: sanitizeDocId(c.key) } }))
    )
  );

  push(
    diffCollectionDocs(
      'bookings',
      prev.bookings.map((b) => ({ id: sanitizeDocId(b.id), data: { ...b, id: sanitizeDocId(b.id) } })),
      next.bookings.map((b) => ({ id: sanitizeDocId(b.id), data: { ...b, id: sanitizeDocId(b.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'payment_records',
      prev.paymentRecords.map((p) => ({ id: sanitizeDocId(p.id), data: { ...p, id: sanitizeDocId(p.id) } })),
      next.paymentRecords.map((p) => ({ id: sanitizeDocId(p.id), data: { ...p, id: sanitizeDocId(p.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'contact_inquiries',
      prev.supportInquiries.map((i) => ({ id: sanitizeDocId(i.id), data: { ...i, id: sanitizeDocId(i.id) } })),
      next.supportInquiries.map((i) => ({ id: sanitizeDocId(i.id), data: { ...i, id: sanitizeDocId(i.id) } }))
    )
  );

  const prevRevSplit = (prev.reviews as Array<CustomerReview & { clientRequestId?: string }>).map(splitReview);
  const nextRevSplit = (next.reviews as Array<CustomerReview & { clientRequestId?: string }>).map(splitReview);
  push(
    diffCollectionDocs(
      'reviews',
      prevRevSplit.map((s) => ({ id: s.id, data: s.publicDoc })),
      nextRevSplit.map((s) => ({ id: s.id, data: s.publicDoc }))
    )
  );
  push(
    diffCollectionDocs(
      'review_verifications',
      prevRevSplit
        .filter((s) => s.verificationDoc)
        .map((s) => ({ id: s.id, data: s.verificationDoc as Record<string, unknown> })),
      nextRevSplit
        .filter((s) => s.verificationDoc)
        .map((s) => ({ id: s.id, data: s.verificationDoc as Record<string, unknown> }))
    )
  );

  // Support conversations + messages subcollection
  push(
    diffCollectionDocs(
      'support_conversations',
      prev.supportConversations.map(mapConversationHeader),
      next.supportConversations.map(mapConversationHeader)
    )
  );

  const prevConvMap = new Map(prev.supportConversations.map((c) => [sanitizeDocId(c.id), c]));
  const nextConvMap = new Map(next.supportConversations.map((c) => [sanitizeDocId(c.id), c]));
  const allConvIds = new Set([...prevConvMap.keys(), ...nextConvMap.keys()]);
  for (const convId of allConvIds) {
    const prevMsgs = (prevConvMap.get(convId)?.messages || []).map((m) => ({
      id: sanitizeDocId(m.id),
      data: removeUndefinedDeep({ ...m, id: sanitizeDocId(m.id), conversationId: convId }),
    }));
    const nextMsgs = (nextConvMap.get(convId)?.messages || []).map((m) => ({
      id: sanitizeDocId(m.id),
      data: removeUndefinedDeep({ ...m, id: sanitizeDocId(m.id), conversationId: convId }),
    }));
    push(diffCollectionDocs(`support_conversations/${convId}/messages`, prevMsgs, nextMsgs));
  }

  push(
    diffCollectionDocs(
      'notifications',
      prev.notifications.map((n) => ({ id: sanitizeDocId(n.id), data: { ...n, id: sanitizeDocId(n.id) } })),
      next.notifications.map((n) => ({ id: sanitizeDocId(n.id), data: { ...n, id: sanitizeDocId(n.id) } }))
    )
  );

  push(
    diffCollectionDocs(
      'admin_activity_logs',
      prev.activityLogs.map((l) => ({ id: sanitizeDocId(l.id), data: { ...l, id: sanitizeDocId(l.id) } })),
      next.activityLogs.map((l) => ({ id: sanitizeDocId(l.id), data: { ...l, id: sanitizeDocId(l.id) } }))
    )
  );

  return ops;
}

// The server-only revision serializes store writes across separate Vercel instances.
export async function readStoreRevision(db: Firestore): Promise<string | null> {
  const snap = await db.collection('server_state').doc('store').get();
  return typeof snap.data()?.revision === 'string' ? snap.data()!.revision : null;
}
export class FirestoreStoreConflictError extends FirestorePersistenceError {
  constructor() {
    super('Data changed during this request. Please retry.');
    this.statusCode = 409;
  }
}

export async function commitFirestoreOps(
  db: Firestore,
  ops: FirestoreSyncOp[],
  expectedRevision: string | null,
  additionalWrites?: (tx: Transaction) => Promise<void>
): Promise<string | null> {
  if (ops.length === 0 && !additionalWrites) return expectedRevision;
  // One atomic transaction. Never let a large operation partially commit.
  const count = ops.reduce((n, op) => n + op.upserts.length + op.deletes.length, 0);
  if (count > 450) throw new FirestorePersistenceError('Too many changes for one operation. Please use smaller batches.');
  const ref = db.collection('server_state').doc('store');
  const revision = randomUUID();
  await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data()?.revision ?? null;
    if (current !== expectedRevision) throw new FirestoreStoreConflictError();
    // Scratch transaction reads must happen before ANY writes.
    if (additionalWrites) await additionalWrites(tx);
    for (const op of ops) {
      for (const item of op.upserts) tx.set(db.collection(op.path).doc(item.id), removeUndefinedDeep(item.data), { merge: false });
      for (const id of op.deletes) tx.delete(db.collection(op.path).doc(id));
    }
    tx.set(ref, { revision, updatedAt: new Date().toISOString() });
  });
  return revision;
}

export interface MissingFirestoreDefaults {
  connectionProbe: boolean;
  siteSettings: boolean;
  promotionSettings: boolean;
  scratchSettings: boolean;
  offers: boolean;
  scratchRewards: boolean;
  gallery: boolean;
}

export interface HydratedFirestoreResult {
  state: SyncStoreState;
  missingDefaults: MissingFirestoreDefaults;
}

export interface FirestoreInitResult {
  createdCount: number;
  initializedCollections: string[];
}

function isAlreadyExistsError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  if (code === 6 || code === '6' || code === 'already-exists' || code === 'ALREADY_EXISTS') {
    return true;
  }
  const msg = String((err as { message?: unknown }).message || '');
  return /already.?exists/i.test(msg);
}

/**
 * Idempotently creates ONLY missing baseline configuration/catalog documents in Firestore.
 * Uses Admin SDK create() semantics (never overwrites existing documents) and zero extra reads.
 * Also handles concurrent cold-start races on Vercel gracefully.
 */
export async function ensureFirestoreDefaults(
  db: Firestore,
  missing: MissingFirestoreDefaults,
  defaults: SyncStoreState
): Promise<FirestoreInitResult> {
  const docsToCreate: Array<{ collection: string; id: string; data: Record<string, unknown> }> = [];
  const initializedCollections = new Set<string>();
  const nowIso = new Date().toISOString();

  if (missing.connectionProbe) {
    docsToCreate.push({
      collection: 'test',
      id: 'connection',
      data: { ok: true, initializedAt: nowIso },
    });
    initializedCollections.add('test');
  }

  if (missing.siteSettings) {
    docsToCreate.push({
      collection: 'site_settings',
      id: 'default',
      data: removeUndefinedDeep({
        data: defaults.siteSettings || {},
        updatedAt: nowIso,
      }),
    });
    initializedCollections.add('site_settings');
  }

  if (missing.promotionSettings) {
    docsToCreate.push({
      collection: 'promotion_settings',
      id: 'default',
      data: removeUndefinedDeep({
        promoSectionEnabled: defaults.promotionSettings.promoSectionEnabled !== false,
        featuredOfferId: defaults.promotionSettings.featuredOfferId ?? null,
        updatedAt: defaults.promotionSettings.updatedAt || nowIso,
      }),
    });
    initializedCollections.add('promotion_settings');
  }

  if (missing.scratchSettings) {
    docsToCreate.push({
      collection: 'scratch_settings',
      id: 'default',
      data: removeUndefinedDeep({
        isEnabled: defaults.scratchSettings.isEnabled !== false,
        popupDelaySeconds: Number(defaults.scratchSettings.popupDelaySeconds ?? 3),
        expiryMinutes: Number(defaults.scratchSettings.expiryMinutes ?? 10),
        dailyScratchLimit: Number(defaults.scratchSettings.dailyScratchLimit ?? 1),
        soundEnabled: defaults.scratchSettings.soundEnabled !== false,
        updatedAt: defaults.scratchSettings.updatedAt || nowIso,
      }),
    });
    initializedCollections.add('scratch_settings');
  }

  if (missing.offers && defaults.offers.length > 0) {
    for (const offer of defaults.offers) {
      const id = sanitizeDocId(offer.id);
      docsToCreate.push({
        collection: 'offers',
        id,
        data: removeUndefinedDeep({ ...offer, id }),
      });
    }
    initializedCollections.add('offers');
  }

  if (missing.scratchRewards && defaults.scratchRewards.length > 0) {
    for (const reward of defaults.scratchRewards) {
      const id = sanitizeDocId(reward.id);
      docsToCreate.push({
        collection: 'scratch_rewards',
        id,
        data: removeUndefinedDeep({ ...reward, id }),
      });
    }
    initializedCollections.add('scratch_rewards');
  }

  if (missing.gallery && defaults.galleryItems.length > 0) {
    for (const item of defaults.galleryItems) {
      const mapped = mapGalleryItem(item);
      if (mapped) {
        docsToCreate.push({
          collection: 'gallery',
          id: mapped.id,
          data: mapped.data,
        });
      }
    }
    if (docsToCreate.some((d) => d.collection === 'gallery')) {
      initializedCollections.add('gallery');
    }
  }

  if (docsToCreate.length === 0) {
    return { createdCount: 0, initializedCollections: [] };
  }

  let createdCount = 0;
  try {
    const batch = db.batch();
    for (const entry of docsToCreate) {
      batch.create(db.collection(entry.collection).doc(entry.id), entry.data);
    }
    await batch.commit();
    createdCount = docsToCreate.length;
  } catch (err) {
    if (!isAlreadyExistsError(err)) {
      throw err;
    }
    // Race condition across concurrent cold starts: create missing docs individually and skip existing ones.
    for (const entry of docsToCreate) {
      try {
        await db.collection(entry.collection).doc(entry.id).create(entry.data);
        createdCount += 1;
      } catch (singleErr) {
        if (!isAlreadyExistsError(singleErr)) {
          throw singleErr;
        }
      }
    }
  }

  return {
    createdCount,
    initializedCollections: Array.from(initializedCollections),
  };
}

function normalizeFirestoreValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeFirestoreValue) as T;
  if (value && typeof value === 'object') {
    const item = value as { toDate?: () => Date };
    if (typeof item.toDate === 'function') return item.toDate().toISOString() as T;
    if (value instanceof Date) return value.toISOString() as T;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeFirestoreValue(v)])) as T;
  }
  return value;
}

export async function hydrateStoreFromFirestore(
  db: Firestore,
  defaults: SyncStoreState,
  publicOnly = false
): Promise<HydratedFirestoreResult> {
  const fetchCollection = async <T extends Record<string, unknown>>(name: string): Promise<T[]> => {
    // Scratch has its own transactional repository. Never hydrate visitor
    // claims or redemption histories into unrelated API calls.
    if (name === 'scratch_claims' || name === 'scratch_redemptions') return [];
    if (publicOnly && !['packages', 'gallery', 'testimonials', 'offers', 'reviews'].includes(name)) return [];
    const snap = await db.collection(name).get();
    return snap.docs.map((d) => ({ ...normalizeFirestoreValue(d.data() as T), id: d.id }));
  };

  const [
    connectionProbeSnap,
    siteSettingsSnap,
    promoSnap,
    scratchSettingsSnap,
    packagesRows,
    galleryRows,
    testimonialRows,
    offerRows,
    redemptionRows,
    scratchRewardRows,
    scratchClaimRows,
    scratchRedemptionRows,
    bookingRows,
    paymentRows,
    inquiryRows,
    reviewRows,
    reviewVerRows,
    convRows,
    notificationRows,
    activityLogRows,
    analyticsRows,
    visitorTimerRows,
  ] = await Promise.all([
    db.collection('test').doc('connection').get(),
    db.collection('site_settings').doc('default').get(),
    db.collection('promotion_settings').doc('default').get(),
    db.collection('scratch_settings').doc('default').get(),
    fetchCollection('packages'),
    fetchCollection('gallery'),
    fetchCollection('testimonials'),
    fetchCollection('offers'),
    fetchCollection('offer_redemptions'),
    fetchCollection('scratch_rewards'),
    fetchCollection('scratch_claims'),
    fetchCollection('scratch_redemptions'),
    fetchCollection('bookings'),
    fetchCollection('payment_records'),
    fetchCollection('contact_inquiries'),
    fetchCollection('reviews'),
    fetchCollection('review_verifications'),
    fetchCollection('support_conversations'),
    fetchCollection('notifications'),
    fetchCollection('admin_activity_logs'),
    fetchCollection('offer_analytics'),
    fetchCollection('visitor_offer_timers'),
  ]);

  const verById = new Map<string, Record<string, unknown>>();
  for (const v of reviewVerRows) {
    verById.set(String(v.reviewId || v.id), v);
  }

  const supportConversations: SyncConversation[] = await Promise.all(
    convRows.map(async (c) => {
      const msgSnap = await db
        .collection('support_conversations')
        .doc(String(c.id))
        .collection('messages')
        .orderBy('timestamp', 'asc')
        .get();
      const messages: SupportMessage[] = msgSnap
        ? msgSnap.docs.map((d) => ({ ...normalizeFirestoreValue(d.data() as SupportMessage), id: d.id }))
        : [];
      return {
        ...(c as unknown as SupportConversationRecord),
        id: String(c.id),
        messages,
      };
    })
  );

  const siteData = siteSettingsSnap.exists
    ? ((normalizeFirestoreValue(siteSettingsSnap.data()) as { data?: Partial<SiteSettings> })?.data || defaults.siteSettings)
    : defaults.siteSettings;

  const promoData = promoSnap.exists
    ? normalizeFirestoreValue(promoSnap.data() as PromotionSettings)
    : defaults.promotionSettings;

  const scratchData = scratchSettingsSnap.exists
    ? normalizeFirestoreValue(scratchSettingsSnap.data() as ScratchSettings)
    : defaults.scratchSettings;

  const missingDefaults: MissingFirestoreDefaults = {
    connectionProbe: !connectionProbeSnap.exists,
    siteSettings: !siteSettingsSnap.exists,
    promotionSettings: !promoSnap.exists,
    scratchSettings: !scratchSettingsSnap.exists,
    offers: !connectionProbeSnap.exists && offerRows.length === 0,
    scratchRewards: !connectionProbeSnap.exists && scratchRewardRows.length === 0,
    gallery: !connectionProbeSnap.exists && galleryRows.length === 0,
  };

  return {
    state: {
      offers: missingDefaults.offers ? defaults.offers : (offerRows as unknown as DynamicOffer[]),
      redemptions: redemptionRows as unknown as OfferRedemptionRecord[],
      analyticsEvents: analyticsRows.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))) as SyncStoreState['analyticsEvents'],
      promotionSettings: {
        promoSectionEnabled: promoData.promoSectionEnabled !== false,
        featuredOfferId: promoData.featuredOfferId ?? null,
        updatedAt: promoData.updatedAt,
      },
      visitorTimers: visitorTimerRows.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt))) as SyncStoreState['visitorTimers'],
      testimonials: testimonialRows as unknown as AdminTestimonial[],
      reviews: reviewRows.map((r) => {
        const priv = verById.get(String(r.id));
        return {
          ...(r as unknown as CustomerReview),
          ...(priv?.bookingReference ? { bookingReference: String(priv.bookingReference) } : {}),
          ...(priv?.clientRequestId ? { clientRequestId: String(priv.clientRequestId) } : {}),
        };
      }),
      scratchSettings: {
        isEnabled: scratchData.isEnabled !== false,
        popupDelaySeconds: Number(scratchData.popupDelaySeconds ?? 3),
        expiryMinutes: Number(scratchData.expiryMinutes ?? 10),
        dailyScratchLimit: Number(scratchData.dailyScratchLimit ?? 1),
        soundEnabled: scratchData.soundEnabled !== false,
        updatedAt: scratchData.updatedAt,
      },
      scratchRewards:
        missingDefaults.scratchRewards
          ? defaults.scratchRewards
          : (scratchRewardRows as unknown as ScratchReward[]),
      scratchClaims: scratchClaimRows as unknown as ScratchClaim[],
      scratchRedemptions: scratchRedemptionRows as unknown as ScratchRedemptionRecord[],
      bookings: bookingRows as unknown as BookingRecord[],
      supportInquiries: inquiryRows as unknown as SupportInquiryRecord[],
      packageOverrides: packagesRows as unknown as PackageOverrideRecord[],
      siteSettings: siteData,
      notifications: notificationRows as unknown as AdminNotificationRecord[],
      paymentRecords: paymentRows as unknown as PaymentRecord[],
      galleryItems:
        missingDefaults.gallery
          ? defaults.galleryItems
          : (galleryRows as Array<Record<string, unknown> & { id: string }>),
      activityLogs: activityLogRows as unknown as AdminActivityLog[],
      supportConversations,
    },
    missingDefaults,
  };
}

