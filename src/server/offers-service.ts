import crypto from 'crypto';
import { uploadAdminImage, uploadsConfigured } from './admin-media.ts';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'fs';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import { BUSINESS_CONFIG, getCleanWhatsAppNumber } from '../config/business.js';
import { CONTACT_CONFIG } from '../config/contact-config.ts';
import { SAFARI_PACKAGES, SHARED_ADD_ONS, SafariPackage, calculatePackagePricing } from '../config/package-data.ts';
import { GALLERY_LIST } from '../config/image-config.ts';
import { CONFIGURED_OFFERS } from '../config/website-config.ts';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import {
  getFirebaseAdminDiagnostics,
  getFirebaseAdminFirestore,
  hasFirebaseServerCredentials,
  isFirebaseTokenVerificationConfigured,
  verifyFirebaseAdminToken,
} from './firebase-admin.ts';
import {
  deleteScratchRewardInFirestore,
  findScratchCouponInFirestore,
  getScratchAdminOverviewFromFirestore,
  getScratchPublicStateFromFirestore,
  getScratchRewardsFromFirestore,
  getScratchSettingsFromFirestore,
  redeemScratchCouponInFirestore,
  revealScratchRewardInFirestore,
  ScratchServiceError,
  updateScratchSettingsInFirestore,
  upsertScratchRewardInFirestore,
} from './firestore-scratch.ts';
import {
  commitFirestoreOps,
  computeStoreFirestoreDiff,
  ensureFirestoreDefaults,
  FirestorePersistenceError,
  FirestoreStoreConflictError,
  readStoreRevision,
  hydrateStoreFromFirestore,
  type SyncStoreState,
} from './firestore-store.ts';
import { durationToMs, getDubaiDateIso, parseDubaiTimestampMs } from '../lib/dubai-time.ts';
import { isSecureRequest } from '../lib/site-url.ts';
import {
  calculateBookingPrice,
  diagnoseOfferEligibility,
  isOfferCurrentlyLiveInDubai,
} from '../utils/pricing-engine.ts';
import {
  AdminActivityLog,
  AdminAnalyticsDashboard,
  AdminNotificationRecord,
  AdminNotificationType,
  AdminTestimonial,
  applyPackageOverrides,
  BookingAddOnItem,
  BookingOrderStatus,
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingRecord,
  buildOfferFromScratchData,
  CustomerSummaryRecord,
  DynamicOffer,
  isValidSafeAssetOrHttpUrl,
  OfferAnalyticsRow,
  OfferCountdownMode,
  OfferDiscountType,
  OfferDisplayPosition,
  OfferDurationUnit,
  OfferEligibilityRules,
  OfferRedemptionRecord,
  OfferStatus,
  OfferValidationResponse,
  PackageOverrideRecord,
  PaymentRecord,
  PromotionSettings,
  RevenueReportSummary,
  ScratchAdminOverview,
  ScratchClaim,
  ScratchPublicState,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
  SupportChatStatus,
  SupportConversationRecord,
  SupportInquiryRecord,
  SupportInquiryStatus,
  VisitorOfferTimerRecord,
} from '../types/offers.ts';
import type {
  CustomerReview,
  CustomerReviewSource,
  CustomerReviewStatus,
  ManagedGalleryAsset,
  ReviewStats,
  SiteSettings,
  SupportMessage,
} from '../types/site.ts';

interface StoredAnalyticsEvent {
  id: string;
  offerId: string;
  eventType: 'impression' | 'click' | 'eligibility_check' | 'checkout_apply';
  position?: string;
  packageId?: string;
  createdAt: string;
}

interface StoredVisitorTimer {
  visitorKey: string;
  offerId: string;
  timerVersion: number;
  startedAt: string;
  expiresAt: string;
}

interface LocalAdminCredential {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface LocalSupportConversation extends SupportConversationRecord {
  messages: SupportMessage[];
}

interface LocalOffersStore {
  offers: DynamicOffer[];
  redemptions: OfferRedemptionRecord[];
  analyticsEvents: StoredAnalyticsEvent[];
  promotionSettings: PromotionSettings;
  visitorTimers: StoredVisitorTimer[];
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
  galleryItems: ManagedGalleryAsset[];
  activityLogs: AdminActivityLog[];
  supportConversations: LocalSupportConversation[];
  adminCredential?: LocalAdminCredential | null;
}

interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  authMode: 'firebase' | 'local';
}

declare global {
  // eslint-disable-next-line no-var
  var __ddstAdminSessionSecret: string | undefined;
}

const VALID_POSITIONS: OfferDisplayPosition[] = [
  'announcement_bar',
  'hero_banner',
  'offers_grid',
  'booking_auto',
  'eligibility_checker',
];

const VALID_STATUSES: OfferStatus[] = [
  'draft',
  'scheduled',
  'active',
  'paused',
  'expired',
  'archived',
];

const VALID_DISCOUNT_TYPES: OfferDiscountType[] = [
  'percentage',
  'fixed_amount',
  'custom',
  'bogo_adults',
];

const VALID_COUNTDOWN_MODES: OfferCountdownMode[] = ['fixed_deadline', 'evergreen_visitor'];
const VALID_DURATION_UNITS: OfferDurationUnit[] = ['seconds', 'minutes', 'hours', 'days'];

const STORE_FILE = process.env.VERCEL
  ? path.resolve('/tmp', '.data', 'offers-store.json')
  : path.resolve(process.cwd(), '.data', 'offers-store.json');

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalThis.__ddstAdminSessionSecret) {
    globalThis.__ddstAdminSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__ddstAdminSessionSecret;
}


// Unified persistence engine state: Cloud Firestore primary when service account credentials are provided, safe local JSON fallback otherwise.
let storageMode: 'firestore' | 'local_fallback' = 'local_fallback';
let firestoreAdminInstance: Firestore | null = null;
let committedStore: LocalOffersStore | null = null;
let pendingStore: LocalOffersStore | null = null;
const mutationContext = new AsyncLocalStorage<boolean>();
let storeRevision: string | null = null;
let lastRefreshMs = 0;
let lastRevisionCheck = 0;
let quotaRetryAt = 0;
const allowLocalStore = () => !process.env.VERCEL && process.env.NODE_ENV !== 'production' && process.env.ALLOW_LOCAL_JSON_STORE === 'true';
let pendingBroadcast = false;
let lastHydratedAt: string | null = null;
let lastInitSummary: {
  initializedAt: string;
  createdCount: number;
  initializedCollections: string[];
} | null = null;


// Mutex queue for atomic store mutations (Firestore batch commit or local JSON file)
let storeQueue: Promise<unknown> = Promise.resolve();

// SSE subscribers for instant public website updates
const sseClients = new Set<Response>();

function emitOffersUpdatedEvent() {
  const payload = `event: offers_updated\ndata: ${JSON.stringify({ updatedAt: new Date().toISOString() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function broadcastOffersUpdated() {
  if (mutationContext.getStore() && storageMode === 'firestore') {
    pendingBroadcast = true;
    return;
  }
  emitOffersUpdatedEvent();
}

function safeDeepClone<T>(value: T): T {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(
      JSON.stringify(value, (_k, v) => {
        if (v && typeof v === 'object' && typeof (v as { toDate?: unknown }).toDate === 'function') {
          try {
            return (v as { toDate: () => Date }).toDate().toISOString();
          } catch {
            return null;
          }
        }
        if (typeof v === 'bigint') return Number(v);
        return v;
      })
    ) as T;
  }
}

function safeGetBody(req: Request): Record<string, unknown> {
  const raw = (req as { body?: unknown }).body;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

let warnedMissingScratchCreds = false;

function requireScratchFirestoreDb(): Firestore {
  const db = getFirebaseAdminFirestore();
  if (!db) {
    const diag = getFirebaseAdminDiagnostics();
    throw new ScratchServiceError(
      'Scratch reward service is temporarily unavailable because Cloud Firestore is not connected. Please verify Firebase Admin environment variables and redeploy.',
      503,
      diag.lastErrorCode || 'firestore_unavailable'
    );
  }
  warnedMissingScratchCreds = false;
  return db;
}

function logScratchApiError(req: Request, endpoint: string, err: unknown): string {
  const requestId =
    String(req.headers['x-vercel-id'] || '').trim() ||
    `scr_${crypto.randomBytes(6).toString('hex')}`;
  const errObj = err as { name?: string; code?: string | number; message?: string; statusCode?: number; stack?: string } | null;
  const diag = getFirebaseAdminDiagnostics();
  const isExpectedMissingCredsRead =
    endpoint === '/api/scratch/state' &&
    req.method === 'GET' &&
    (errObj?.code === 'missing_credentials' || diag.lastErrorCode === 'missing_credentials');

  if (isExpectedMissingCredsRead) {
    if (!warnedMissingScratchCreds) {
      warnedMissingScratchCreds = true;
      console.warn(
        `[ScratchAPI] Cloud Firestore credentials are not configured (code=missing_credentials, db=${diag.databaseId}). Returning 503 until Firebase Admin environment variables are set.`
      );
    }
    return requestId;
  }

  console.error(
    JSON.stringify({
      tag: 'ScratchAPIError',
      requestId,
      endpoint,
      method: req.method,
      statusCode: resolveErrorHttpStatus(err, 500),
      errorName: errObj?.name || typeof err,
      errorCode: errObj?.code ?? null,
      errorMessage: String(errObj?.message || err || 'unknown').slice(0, 500),
      firestoreReady: diag.firestoreReady,
      credentialSource: diag.credentialSource,
      projectIdConfigured: diag.projectIdConfigured,
      databaseId: diag.databaseId,
      firebaseErrorCode: diag.lastErrorCode,
    })
  );
  return requestId;
}

function classifyFirestoreErrorForScratch(err: unknown): {
  status: number;
  code: string;
  message: string;
} | null {
  const errObj = err as { code?: unknown; message?: unknown } | null;
  if (!errObj) return null;
  const rawCode = errObj.code;
  const numericCode =
    typeof rawCode === 'number'
      ? rawCode
      : typeof rawCode === 'string' && /^\d+$/.test(rawCode.trim())
        ? Number(rawCode.trim())
        : null;
  const stringCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  const msg = String(errObj.message || '');

  if (numericCode === 5 || stringCode === 'NOT_FOUND' || /\b5 NOT_FOUND\b/i.test(msg)) {
    return {
      status: 503,
      code: 'firestore_database_not_found',
      message:
        'Configured Cloud Firestore database was not found. Please verify FIREBASE_DATABASE_ID matches your Firebase project and that Firestore is enabled.',
    };
  }
  if (
    numericCode === 7 ||
    stringCode === 'PERMISSION_DENIED' ||
    /\b7 PERMISSION_DENIED\b/i.test(msg)
  ) {
    return {
      status: 503,
      code: 'firestore_permission_denied',
      message:
        'Firebase Admin service account does not have permission to access Cloud Firestore. Check IAM roles and Firestore API enablement.',
    };
  }
  if (
    numericCode === 16 ||
    stringCode === 'UNAUTHENTICATED' ||
    /\b16 UNAUTHENTICATED\b/i.test(msg) ||
    /invalid[_\s-]?grant|decoder routines|ERR_OSSL_/i.test(msg)
  ) {
    return {
      status: 503,
      code: 'firestore_unauthenticated',
      message:
        'Firebase Admin credentials were rejected or invalid. Please regenerate and update FIREBASE_SERVICE_ACCOUNT_JSON (or private key) in environment variables.',
    };
  }
  if (
    numericCode === 9 ||
    stringCode === 'FAILED_PRECONDITION' ||
    /\b9 FAILED_PRECONDITION\b/i.test(msg)
  ) {
    return {
      status: 503,
      code: 'firestore_failed_precondition',
      message:
        'Cloud Firestore precondition failed. Verify Firestore is in Native mode and required indexes are ready.',
    };
  }
  if (numericCode === 8 || stringCode === 'RESOURCE_EXHAUSTED') {
    return {
      status: 429,
      code: 'firestore_quota_exceeded',
      message: 'Cloud Firestore quota temporarily exceeded. Please try again shortly.',
    };
  }
  if (numericCode === 14 || stringCode === 'UNAVAILABLE') {
    return {
      status: 503,
      code: 'firestore_unavailable',
      message: 'Cloud Firestore is temporarily unavailable. Please try again.',
    };
  }
  if (numericCode === 4 || stringCode === 'DEADLINE_EXCEEDED') {
    return {
      status: 504,
      code: 'firestore_timeout',
      message: 'Cloud Firestore request timed out. Please try again.',
    };
  }
  if (numericCode === 10 || stringCode === 'ABORTED') {
    return {
      status: 409,
      code: 'firestore_transaction_aborted',
      message: 'Scratch reward request conflicted with another update. Please try again.',
    };
  }
  if (numericCode === 6 || stringCode === 'ALREADY_EXISTS') {
    return {
      status: 409,
      code: 'firestore_already_exists',
      message: 'A conflicting scratch reward record already exists. Please retry.',
    };
  }
  if (numericCode === 3 || stringCode === 'INVALID_ARGUMENT') {
    return {
      status: 400,
      code: 'firestore_invalid_argument',
      message: 'Invalid Cloud Firestore query or data format.',
    };
  }
  return null;
}

function sendScratchJsonError(res: Response, req: Request, endpoint: string, err: unknown, fallbackStatus: number) {
  const requestId = logScratchApiError(req, endpoint, err);
  const isScratchErr = err instanceof ScratchServiceError;
  const firestoreClassified = isScratchErr ? null : classifyFirestoreErrorForScratch(err);

  const status = isScratchErr
    ? err.statusCode
    : firestoreClassified
      ? firestoreClassified.status
      : resolveErrorHttpStatus(err, fallbackStatus);
  const code = isScratchErr
    ? err.code
    : firestoreClassified
      ? firestoreClassified.code
      : typeof (err as { code?: unknown } | null)?.code === 'string'
        ? String((err as { code: string }).code)
        : 'scratch_request_failed';
  const message = isScratchErr
    ? err.message
    : firestoreClassified
      ? firestoreClassified.message
      : sanitizeServerErrorMessage(err, 'Unable to process scratch reward request. Please try again.');

  if (!res.headersSent) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(status).json({
      error: message,
      code,
      requestId,
    });
  }
}

function enqueueStore<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeQueue.then(fn, fn);
  storeQueue = next.catch(() => undefined);
  return next;
}

function withStoreLock<T>(
  fn: () => Promise<T>,
  additionalWrites?: (tx: Transaction, result: T) => Promise<void>
): Promise<T> {
  return enqueueStore(async () => {
    await refreshStore();
    return mutationContext.run(true, async () => {
      const previous = committedStore;
      pendingStore = null;
      pendingBroadcast = false;
      try {
        const result = await fn();
        if (storageMode === 'firestore' && firestoreAdminInstance && pendingStore && previous) {
          const ops = computeStoreFirestoreDiff(
            previous as unknown as SyncStoreState,
            pendingStore as unknown as SyncStoreState,
            aggregateCustomersFromBookings
          );
          try {
            storeRevision = await commitFirestoreOps(
              firestoreAdminInstance, ops, storeRevision,
              additionalWrites ? (tx) => additionalWrites(tx, result) : undefined
            );
          } catch (err) {
            if (err instanceof ScratchServiceError || err instanceof FirestorePersistenceError) throw err;
            console.error('[FirestorePersistError]', (err as { code?: unknown })?.code || 'unavailable');
            throw new FirestorePersistenceError('Database could not save this request. Please try again.');
          }
          committedStore = pendingStore;
          publicUntil = 0;
          if (additionalWrites) lastRefreshMs = 0;
        }
        if (pendingBroadcast) emitOffersUpdatedEvent();
        return result;
      } catch (err) {
        committedStore = previous;
        // Force a fresh read after any failed commit, even if the caller retries immediately.
        lastRefreshMs = 0;
        throw err;
      } finally {
        pendingStore = null;
        pendingBroadcast = false;
      }
    });
  });
}

function mapLegacyOfferToDynamic(o: (typeof CONFIGURED_OFFERS)[number], index: number): DynamicOffer {
  const packageId = o.packageId || 'all';
  return {
    id: o.id,
    slug: o.id,
    badge: o.badge,
    title: o.title,
    subtitle: o.subtitle,
    description: o.subtitle,
    packageId,
    packageSlug: o.packageSlug || '/packages',
    discountPercentage: o.discountPercentage,
    discountValue:
      o.offerType === 'fixed_amount'
        ? o.fixedDiscountAed ?? 0
        : o.offerType === 'custom'
        ? o.promoUnitPriceAed ?? o.discountedPriceAed
        : o.discountPercentage,
    discountType: o.offerType || 'percentage',
    maxDiscountAed: o.maxDiscountAed ?? null,
    fixedDiscountAed: o.fixedDiscountAed,
    promoUnitPriceAed: o.promoUnitPriceAed,
    originalPriceAed: o.originalPriceAed,
    discountedPriceAed: o.discountedPriceAed,
    expiryDate: o.expiryDate || '2026-12-31',
    startDate: o.startDate,
    couponCode: o.couponCode,
    bannerImageUrl: o.bannerImageUrl ?? null,
    ctaLabel: 'Claim Offer & Book',
    ctaUrl: null,
    displayPositions: o.displayPositions ?? ['offers_grid', 'booking_auto', 'eligibility_checker'],
    status: o.isActive ? 'active' : 'paused',
    isActive: Boolean(o.isActive),
    priority: (index + 1) * 10,
    autoApply: Boolean(!o.couponCode),
    stackable: false,
    startAt: o.startDate ? `${o.startDate}T00:00:00+04:00` : null,
    endAt: o.expiryDate ? `${o.expiryDate}T23:59:59+04:00` : null,
    countdownMode: o.countdownMode || 'fixed_deadline',
    countdownDurationValue: o.countdownDurationValue ?? null,
    countdownDurationUnit: o.countdownDurationUnit ?? null,
    timerVersion: o.timerVersion ?? 1,
    maxTotalUses: null,
    currentUses: 0,
    perCustomerLimit: 1,
    rules: {
      allowedPackageIds: packageId === 'all' ? [] : [packageId],
      excludedPackageIds: [],
      minAdults: o.minAdults ?? 1,
      minGuests: o.minGuests ?? 1,
      maxGuests: o.maxGuests ?? null,
      minBookingAmountAed: o.minBookingAmountAed ?? 0,
      applicableTravelDays: o.applicableTravelDays ?? [],
      travelDateStart: o.travelDateStart ?? null,
      travelDateEnd: o.travelDateEnd ?? null,
      requirePrivateVehicle: Boolean(o.requirePrivateVehicle),
    },
    allowedPackageIds: packageId === 'all' ? [] : [packageId],
    excludedPackageIds: [],
    minAdults: o.minAdults ?? 1,
    minGuests: o.minGuests ?? 1,
    maxGuests: o.maxGuests ?? null,
    minBookingAmountAed: o.minBookingAmountAed ?? 0,
    applicableTravelDays: o.applicableTravelDays ?? [],
    travelDateStart: o.travelDateStart ?? null,
    travelDateEnd: o.travelDateEnd ?? null,
    requirePrivateVehicle: Boolean(o.requirePrivateVehicle),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function defaultPromotionSettings(): PromotionSettings {
  return {
    promoSectionEnabled: true,
    featuredOfferId: null,
    updatedAt: new Date().toISOString(),
  };
}

function defaultScratchSettings(): ScratchSettings {
  return {
    isEnabled: true,
    popupDelaySeconds: 3,
    expiryMinutes: 10,
    dailyScratchLimit: 1,
    soundEnabled: true,
    updatedAt: new Date().toISOString(),
  };
}

function defaultScratchRewards(): ScratchReward[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'scr-aed10',
      title: 'AED 10 Off Any Safari',
      badge: 'Welcome Gift',
      couponCode: 'LAHBAB10',
      discountAed: 10,
      weight: 40,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 10,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'scr-aed20',
      title: 'AED 20 Off Red Dunes',
      badge: 'Golden Bonus',
      couponCode: 'DUNES20',
      discountAed: 20,
      weight: 30,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 20,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'scr-aed35',
      title: 'AED 35 Off Safari Fare',
      badge: 'Explorer Pass',
      couponCode: 'SAFARI35',
      discountAed: 35,
      weight: 20,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'scr-aed50',
      title: 'AED 50 VIP Desert Treat',
      badge: 'Grand Jackpot',
      couponCode: 'GOLD50',
      discountAed: 50,
      weight: 10,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 40,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

function buildDefaultStore(): LocalOffersStore {
  return {
    offers: CONFIGURED_OFFERS.map((o, idx) => mapLegacyOfferToDynamic(o, idx)),
    redemptions: [],
    analyticsEvents: [],
    promotionSettings: defaultPromotionSettings(),
    visitorTimers: [],
    testimonials: [],
    reviews: [],
    scratchSettings: defaultScratchSettings(),
    scratchRewards: defaultScratchRewards(),
    scratchClaims: [],
    scratchRedemptions: [],
    bookings: [],
    supportInquiries: [],
    packageOverrides: [],
    siteSettings: {},
    notifications: [],
    paymentRecords: [],
    galleryItems: GALLERY_LIST.map((item, idx) => ({
      ...item,
      sortOrder: (idx + 1) * 10,
      isPublished: true,
    })),
    activityLogs: [],
    supportConversations: [],
    adminCredential: null,
  };
}

function readLocalFallbackFile(): LocalOffersStore {
  if (!fs.existsSync(STORE_FILE)) {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    const initial = buildDefaultStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalOffersStore>;
    const defaults = buildDefaultStore();
    return {
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
      analyticsEvents: Array.isArray(parsed.analyticsEvents) ? parsed.analyticsEvents : [],
      promotionSettings:
        parsed.promotionSettings && typeof parsed.promotionSettings === 'object'
          ? {
              promoSectionEnabled: parsed.promotionSettings.promoSectionEnabled !== false,
              featuredOfferId: parsed.promotionSettings.featuredOfferId ?? null,
              updatedAt: parsed.promotionSettings.updatedAt,
            }
          : defaults.promotionSettings,
      visitorTimers: Array.isArray(parsed.visitorTimers) ? parsed.visitorTimers : [],
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      scratchSettings:
        parsed.scratchSettings && typeof parsed.scratchSettings === 'object'
          ? {
              isEnabled: parsed.scratchSettings.isEnabled !== false,
              popupDelaySeconds: Math.min(60, Math.max(0, Number(parsed.scratchSettings.popupDelaySeconds ?? 3))),
              expiryMinutes: Math.min(1440, Math.max(1, Number(parsed.scratchSettings.expiryMinutes ?? 10))),
              dailyScratchLimit: Math.min(20, Math.max(1, Number(parsed.scratchSettings.dailyScratchLimit ?? 1))),
              soundEnabled: parsed.scratchSettings.soundEnabled !== false,
              updatedAt: parsed.scratchSettings.updatedAt,
            }
          : defaults.scratchSettings,
      scratchRewards:
        Array.isArray(parsed.scratchRewards) && parsed.scratchRewards.length > 0
          ? parsed.scratchRewards
          : defaults.scratchRewards,
      scratchClaims: Array.isArray(parsed.scratchClaims) ? parsed.scratchClaims : [],
      scratchRedemptions: Array.isArray(parsed.scratchRedemptions) ? parsed.scratchRedemptions : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      supportInquiries: Array.isArray(parsed.supportInquiries) ? parsed.supportInquiries : [],
      packageOverrides: Array.isArray(parsed.packageOverrides) ? parsed.packageOverrides : [],
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object' ? parsed.siteSettings : {},
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      paymentRecords: Array.isArray(parsed.paymentRecords) ? parsed.paymentRecords : [],
      galleryItems:
        Array.isArray(parsed.galleryItems) && parsed.galleryItems.length > 0
          ? parsed.galleryItems
          : defaults.galleryItems,
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      supportConversations: Array.isArray(parsed.supportConversations) ? parsed.supportConversations : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    return buildDefaultStore();
  }
}

async function refreshStore(forceRefresh = false): Promise<{
  storageMode: 'firestore' | 'local_fallback';
  lastHydratedAt: string | null;
}> {
  const db = getFirebaseAdminFirestore();
  if (!db && allowLocalStore()) {
    storageMode = 'local_fallback';
    firestoreAdminInstance = null;
    committedStore = null;
    readLocalFallbackFile();
    return { storageMode, lastHydratedAt: null };
  }
  if (!db) throw new FirestorePersistenceError('Database is temporarily unavailable. Please try again.');
  try {
    const now = Date.now();
    if (now < quotaRetryAt) throw new FirestorePersistenceError('Database is temporarily unavailable. Please try again.');
    // Deduplicate reads in the same burst. The commit transaction still checks the revision.
    const warm = committedStore && firestoreAdminInstance === db && lastRefreshMs > 0;
    if (!forceRefresh && warm && now - lastRevisionCheck < 3000) return { storageMode, lastHydratedAt };
    const current = await readStoreRevision(db);
    lastRevisionCheck = now;
    if (!forceRefresh && committedStore && firestoreAdminInstance === db &&
        current === storeRevision && Date.now() - lastRefreshMs < 600_000) {
      return { storageMode, lastHydratedAt };
    }
    // If another instance writes during hydration, discard the mixed snapshot and retry.
    for (let attempt = 0; attempt < 3; attempt++) {
      const before = attempt === 0 ? current : await readStoreRevision(db);
      const defaults = buildDefaultStore();
      const { state, missingDefaults } = await hydrateStoreFromFirestore(db, defaults as unknown as SyncStoreState);
      const after = await readStoreRevision(db);
      if (before !== after) continue;
      const initRes = await ensureFirestoreDefaults(db, missingDefaults, defaults as unknown as SyncStoreState);
      if (initRes.createdCount) {
        lastInitSummary = { initializedAt: new Date().toISOString(), ...initRes };
      }
      firestoreAdminInstance = db;
      storageMode = 'firestore';
      committedStore = { ...(state as unknown as LocalOffersStore), adminCredential: null };
      storeRevision = after;
      lastRefreshMs = Date.now();
      lastHydratedAt = new Date().toISOString();
      return { storageMode, lastHydratedAt };
    }
    throw new FirestoreStoreConflictError();
  } catch (err) {
    lastRefreshMs = 0;
    if (Number((err as { code?: unknown })?.code) === 8) quotaRetryAt = Date.now() + 60_000;
    console.error('[Persistence] Firestore refresh failed:', (err as { code?: unknown })?.code || 'unavailable');
    if (err instanceof FirestorePersistenceError) throw err;
    throw new FirestorePersistenceError('Database is temporarily unavailable. Please try again.');
  }
}

export function initializePersistenceStore(forceRefresh = false) {
  return enqueueStore(() => refreshStore(forceRefresh));
}

// Public GET requests never need booking, payment, chat or admin histories.
// Keep their short-lived, read-only snapshot separate from mutation state.
const publicContext = new AsyncLocalStorage<LocalOffersStore>();
let publicRead: Promise<LocalOffersStore> | undefined;
let publicUntil = 0;
async function publicSnapshot(db: Firestore): Promise<LocalOffersStore> {
  if (publicRead && Date.now() < publicUntil) return publicRead;
  if (Date.now() < quotaRetryAt) throw new Error('Database unavailable');
  const defaults = buildDefaultStore();
  publicUntil = Date.now() + 30_000;
  publicRead = hydrateStoreFromFirestore(db, defaults as unknown as SyncStoreState, true)
    .then(({ state }) => ({ ...(state as unknown as LocalOffersStore), adminCredential: null }))
    .catch(error => {
      publicUntil = 0;
      if (Number(error?.code) === 8) quotaRetryAt = Date.now() + 60_000;
      throw error;
    });
  return publicRead;
}

function readLocalStore(): LocalOffersStore {
  const view = publicContext.getStore();
  if (view && !mutationContext.getStore()) return safeDeepClone(view);
  if (storageMode === 'firestore' && committedStore) {
    return safeDeepClone(mutationContext.getStore() && pendingStore ? pendingStore : committedStore);
  }
  if (allowLocalStore()) return readLocalFallbackFile();
  throw new FirestorePersistenceError('Database is temporarily unavailable. Please try again.');
}

function writeLocalStore(store: LocalOffersStore) {
  if (storageMode === 'firestore' && mutationContext.getStore()) {
    pendingStore = safeDeepClone(store);
    return;
  }
  if (!allowLocalStore()) throw new FirestorePersistenceError('Database is temporarily unavailable. Please try again.');
  fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
  const tmpFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function syncDynamicOfferFields(offer: DynamicOffer): DynamicOffer {
  const pkg =
    SAFARI_PACKAGES.find((p) => p.id === offer.packageId) ||
    SAFARI_PACKAGES.find((p) => offer.rules.allowedPackageIds.includes(p.id)) ||
    SAFARI_PACKAGES[0];

  const isLiveStatus = offer.status === 'active' || offer.status === 'scheduled';
  const rules: OfferEligibilityRules = {
    allowedPackageIds: Array.isArray(offer.rules?.allowedPackageIds)
      ? offer.rules.allowedPackageIds
      : [],
    excludedPackageIds: Array.isArray(offer.rules?.excludedPackageIds)
      ? offer.rules.excludedPackageIds
      : [],
    minAdults: Math.max(1, Number(offer.rules?.minAdults) || 1),
    minGuests: Math.max(1, Number(offer.rules?.minGuests) || 1),
    maxGuests:
      offer.rules?.maxGuests !== null && offer.rules?.maxGuests !== undefined
        ? Math.max(1, Number(offer.rules.maxGuests))
        : null,
    minBookingAmountAed: Math.max(0, Number(offer.rules?.minBookingAmountAed) || 0),
    applicableTravelDays: Array.isArray(offer.rules?.applicableTravelDays)
      ? offer.rules.applicableTravelDays.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
      : [],
    travelDateStart: offer.rules?.travelDateStart || null,
    travelDateEnd: offer.rules?.travelDateEnd || null,
    requirePrivateVehicle: Boolean(offer.rules?.requirePrivateVehicle),
  };

  const targetPkgId =
    offer.packageId ||
    (rules.allowedPackageIds.length === 1 ? rules.allowedPackageIds[0] : 'all');

  const pkgRates = pkg ? calculatePackagePricing(pkg) : null;
  const computedOrig =
    typeof offer.originalPriceAed === 'number' && offer.originalPriceAed > 0
      ? offer.originalPriceAed
      : pkgRates
      ? pkgRates.originalPrice
      : 0;
  const computedBase =
    typeof offer.originalPriceAed === 'number' && offer.originalPriceAed > 0
      ? offer.originalPriceAed
      : pkgRates
      ? pkgRates.finalPrice
      : computedOrig;

  let computedDiscountedPrice = offer.discountedPriceAed ?? computedBase;
  let computedPct = offer.discountPercentage ?? 0;
  if (offer.discountType === 'percentage') {
    computedPct = Math.min(95, Math.max(0, Number(offer.discountValue) || 0));
    const baseForCalc = pkgRates && !offer.originalPriceAed ? pkgRates.finalPrice : computedBase;
    computedDiscountedPrice = Math.max(0, Math.round(baseForCalc * (1 - computedPct / 100)));
  } else if (offer.discountType === 'fixed_amount') {
    const fixedAmt = Math.max(0, Number(offer.discountValue) || 0);
    const baseForCalc = pkgRates && !offer.originalPriceAed ? pkgRates.finalPrice : computedBase;
    computedDiscountedPrice = Math.max(0, baseForCalc - fixedAmt);
    computedPct = baseForCalc > 0 ? Math.min(95, Math.round((fixedAmt / baseForCalc) * 100)) : 0;
  } else if (offer.discountType === 'custom') {
    const promo = Number(offer.promoUnitPriceAed ?? offer.discountedPriceAed ?? offer.discountValue) || computedBase;
    computedDiscountedPrice = promo;
    computedPct =
      computedOrig > 0 ? Math.max(0, Math.min(95, Math.round(((computedOrig - promo) / computedOrig) * 100))) : 0;
  }

  return {
    ...offer,
    packageId: targetPkgId,
    packageSlug: offer.packageSlug || (pkg ? pkg.routePath : '/packages'),
    discountPercentage: computedPct,
    fixedDiscountAed:
      offer.discountType === 'fixed_amount' ? Number(offer.discountValue) || 0 : undefined,
    promoUnitPriceAed:
      offer.discountType === 'custom'
        ? Number(offer.promoUnitPriceAed ?? offer.discountedPriceAed ?? offer.discountValue) || undefined
        : offer.promoUnitPriceAed,
    originalPriceAed: offer.originalPriceAed || computedOrig,
    discountedPriceAed: computedDiscountedPrice,
    expiryDate: offer.endAt ? getDubaiDateIso(new Date(offer.endAt)) : offer.expiryDate || '2099-12-31',
    startDate: offer.startAt ? getDubaiDateIso(new Date(offer.startAt)) : undefined,
    countdownMode: VALID_COUNTDOWN_MODES.includes(offer.countdownMode)
      ? offer.countdownMode
      : 'fixed_deadline',
    countdownDurationValue:
      offer.countdownDurationValue && offer.countdownDurationValue >= 1
        ? Math.floor(offer.countdownDurationValue)
        : null,
    countdownDurationUnit:
      offer.countdownDurationUnit && VALID_DURATION_UNITS.includes(offer.countdownDurationUnit)
        ? offer.countdownDurationUnit
        : null,
    timerVersion: Math.max(1, Math.floor(Number(offer.timerVersion) || 1)),
    isActive: isLiveStatus,
    offerType: offer.discountType,
    stackable: false,
    rules,
    allowedPackageIds: rules.allowedPackageIds,
    excludedPackageIds: rules.excludedPackageIds,
    minAdults: rules.minAdults,
    minGuests: rules.minGuests,
    maxGuests: rules.maxGuests,
    minBookingAmountAed: rules.minBookingAmountAed,
    applicableTravelDays: rules.applicableTravelDays,
    travelDateStart: rules.travelDateStart,
    travelDateEnd: rules.travelDateEnd,
    requirePrivateVehicle: rules.requirePrivateVehicle,
  };
}

function validateOfferPayload(raw: Record<string, unknown>, existing?: DynamicOffer): DynamicOffer {
  const title = typeof raw.title === 'string' ? raw.title.trim() : existing?.title || '';
  if (title.length < 2 || title.length > 160) {
    throw new Error('Offer title must be between 2 and 160 characters.');
  }

  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle.trim().slice(0, 280) : existing?.subtitle || '';
  const description =
    typeof raw.description === 'string'
      ? raw.description.trim().slice(0, 2000)
      : existing?.description || subtitle;
  const badge =
    typeof raw.badge === 'string' ? raw.badge.trim().slice(0, 80) : existing?.badge || 'Special Offer';

  const discountType = (
    VALID_DISCOUNT_TYPES.includes(raw.discountType as OfferDiscountType)
      ? raw.discountType
      : existing?.discountType || 'percentage'
  ) as OfferDiscountType;

  const discountValue = Number(raw.discountValue ?? existing?.discountValue ?? 0);
  if (!Number.isFinite(discountValue) || discountValue < 0) {
    throw new Error('Discount value must be zero or positive.');
  }
  if (discountType === 'percentage' && discountValue > 95) {
    throw new Error('Percentage discount cannot exceed 95%.');
  }

  const maxDiscountAed =
    raw.maxDiscountAed === '' || raw.maxDiscountAed === null || raw.maxDiscountAed === undefined
      ? null
      : Number(raw.maxDiscountAed);
  if (maxDiscountAed !== null && (!Number.isFinite(maxDiscountAed) || maxDiscountAed < 0)) {
    throw new Error('Maximum discount cap must be a valid non-negative AED amount.');
  }

  const rawStatus = (raw.status ?? existing?.status ?? 'draft') as OfferStatus;
  const status: OfferStatus = VALID_STATUSES.includes(rawStatus) ? rawStatus : 'draft';

  const priority = Math.min(
    10000,
    Math.max(0, Math.round(Number(raw.priority ?? existing?.priority ?? 100) || 100))
  );

  const bannerImageUrl =
    typeof raw.bannerImageUrl === 'string'
      ? raw.bannerImageUrl.trim() || null
      : existing?.bannerImageUrl ?? null;

  if (!isValidSafeAssetOrHttpUrl(bannerImageUrl)) {
    throw new Error('Banner image URL must be a valid https://, http://, or site-relative / path.');
  }

  const ctaLabel =
    typeof raw.ctaLabel === 'string' && raw.ctaLabel.trim()
      ? raw.ctaLabel.trim().slice(0, 60)
      : existing?.ctaLabel || 'Claim Offer & Book';

  const ctaUrl =
    typeof raw.ctaUrl === 'string' ? raw.ctaUrl.trim() || null : existing?.ctaUrl ?? null;
  if (!isValidSafeAssetOrHttpUrl(ctaUrl)) {
    throw new Error('CTA URL must be a valid URL or site-relative path.');
  }

  const rawPositions = Array.isArray(raw.displayPositions)
    ? raw.displayPositions.filter((p): p is OfferDisplayPosition =>
        VALID_POSITIONS.includes(p as OfferDisplayPosition)
      )
    : existing?.displayPositions || ['offers_grid'];
  const displayPositions: OfferDisplayPosition[] =
    rawPositions.length > 0 ? Array.from(new Set(rawPositions)) : ['offers_grid'];

  const countdownMode: OfferCountdownMode = VALID_COUNTDOWN_MODES.includes(
    raw.countdownMode as OfferCountdownMode
  )
    ? (raw.countdownMode as OfferCountdownMode)
    : existing?.countdownMode || 'fixed_deadline';

  const rawDurVal =
    raw.countdownDurationValue !== undefined
      ? raw.countdownDurationValue
      : existing?.countdownDurationValue;
  const countdownDurationValue =
    rawDurVal === '' || rawDurVal === null || rawDurVal === undefined
      ? null
      : Math.max(1, Math.floor(Number(rawDurVal) || 0));

  const rawDurUnit =
    raw.countdownDurationUnit !== undefined
      ? raw.countdownDurationUnit
      : existing?.countdownDurationUnit;
  const countdownDurationUnit: OfferDurationUnit | null =
    typeof rawDurUnit === 'string' && VALID_DURATION_UNITS.includes(rawDurUnit as OfferDurationUnit)
      ? (rawDurUnit as OfferDurationUnit)
      : null;

  if (countdownMode === 'evergreen_visitor' && (!countdownDurationValue || !countdownDurationUnit)) {
    throw new Error('Per-visitor timed offers require a valid countdown duration and unit.');
  }

  const startAtRaw = raw.startAt !== undefined ? raw.startAt : existing?.startAt;
  const endAtRaw = raw.endAt !== undefined ? raw.endAt : existing?.endAt;

  const startAt =
    typeof startAtRaw === 'string' && startAtRaw.trim()
      ? new Date(parseDubaiTimestampMs(startAtRaw, 'start') || Date.now()).toISOString()
      : null;

  let endAt =
    typeof endAtRaw === 'string' && endAtRaw.trim()
      ? new Date(parseDubaiTimestampMs(endAtRaw, 'end') || Date.now()).toISOString()
      : null;

  if (
    countdownMode === 'fixed_deadline' &&
    raw.applyDurationToFixedEnd === true &&
    countdownDurationValue &&
    countdownDurationUnit
  ) {
    const startBaseMs = startAt ? Math.max(Date.now(), Date.parse(startAt)) : Date.now();
    endAt = new Date(startBaseMs + durationToMs(countdownDurationValue, countdownDurationUnit)).toISOString();
  }

  if (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt)) {
    throw new Error('Offer end date/time must be after the start date/time in Dubai time.');
  }

  const baseVersion = existing?.timerVersion ?? 1;
  const timerVersion =
    raw.resetVisitorTimers === true
      ? baseVersion + 1
      : Math.max(1, Math.floor(Number(raw.timerVersion ?? baseVersion) || 1));

  const explicitOrigPrice =
    raw.originalPriceAed !== '' && raw.originalPriceAed !== null && raw.originalPriceAed !== undefined
      ? Math.max(0, Number(raw.originalPriceAed) || 0)
      : existing?.originalPriceAed || 0;
  const explicitDiscPrice =
    raw.discountedPriceAed !== '' && raw.discountedPriceAed !== null && raw.discountedPriceAed !== undefined
      ? Math.max(0, Number(raw.discountedPriceAed) || 0)
      : existing?.discountedPriceAed || 0;

  const maxTotalUses =
    raw.maxTotalUses === '' || raw.maxTotalUses === null || raw.maxTotalUses === undefined
      ? null
      : Math.max(1, Math.floor(Number(raw.maxTotalUses)));

  const perCustomerLimit = Math.min(
    50,
    Math.max(1, Math.floor(Number(raw.perCustomerLimit ?? existing?.perCustomerLimit ?? 1) || 1))
  );

  const couponRaw =
    typeof raw.couponCode === 'string'
      ? raw.couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      : existing?.couponCode || '';
  if (couponRaw && (couponRaw.length < 3 || couponRaw.length > 40)) {
    throw new Error('Promo code must be 3 to 40 alphanumeric characters.');
  }

  const rawRules = (raw.rules && typeof raw.rules === 'object' ? raw.rules : {}) as Record<
    string,
    unknown
  >;
  const allowedPackageIds = Array.isArray(rawRules.allowedPackageIds)
    ? rawRules.allowedPackageIds.map(String).filter(Boolean)
    : existing?.rules?.allowedPackageIds || [];
  const excludedPackageIds = Array.isArray(rawRules.excludedPackageIds)
    ? rawRules.excludedPackageIds.map(String).filter(Boolean)
    : existing?.rules?.excludedPackageIds || [];

  const minAdults = Math.max(1, Math.floor(Number(rawRules.minAdults ?? existing?.rules?.minAdults ?? 1) || 1));
  const minGuests = Math.max(1, Math.floor(Number(rawRules.minGuests ?? existing?.rules?.minGuests ?? 1) || 1));
  const maxGuests =
    rawRules.maxGuests === '' || rawRules.maxGuests === null || rawRules.maxGuests === undefined
      ? null
      : Math.max(minGuests, Math.floor(Number(rawRules.maxGuests)));
  const minBookingAmountAed = Math.max(
    0,
    Number(rawRules.minBookingAmountAed ?? existing?.rules?.minBookingAmountAed ?? 0) || 0
  );
  const applicableTravelDays = Array.isArray(rawRules.applicableTravelDays)
    ? rawRules.applicableTravelDays
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7)
    : existing?.rules?.applicableTravelDays || [];

  const travelDateStart =
    typeof rawRules.travelDateStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawRules.travelDateStart)
      ? rawRules.travelDateStart
      : null;
  const travelDateEnd =
    typeof rawRules.travelDateEnd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawRules.travelDateEnd)
      ? rawRules.travelDateEnd
      : null;
  if (travelDateStart && travelDateEnd && travelDateEnd < travelDateStart) {
    throw new Error('Travel end date cannot be earlier than travel start date.');
  }

  const targetPackageId =
    typeof raw.packageId === 'string' && raw.packageId.trim()
      ? raw.packageId.trim()
      : allowedPackageIds.length === 1
      ? allowedPackageIds[0]
      : 'all';

  const nowIso = new Date().toISOString();
  const baseOffer: DynamicOffer = {
    id: existing?.id || `offer-${crypto.randomBytes(5).toString('hex')}`,
    slug:
      existing?.slug ||
      `${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40)}-${crypto.randomBytes(2).toString('hex')}`,
    badge,
    title,
    subtitle,
    description,
    packageId: targetPackageId,
    packageSlug:
      SAFARI_PACKAGES.find((p) => p.id === targetPackageId)?.routePath ||
      existing?.packageSlug ||
      '/packages',
    discountType,
    discountValue,
    discountPercentage: discountType === 'percentage' ? discountValue : 0,
    maxDiscountAed,
    promoUnitPriceAed:
      discountType === 'custom'
        ? Number(raw.promoUnitPriceAed ?? (explicitDiscPrice > 0 ? explicitDiscPrice : discountValue))
        : undefined,
    originalPriceAed: explicitOrigPrice,
    discountedPriceAed: explicitDiscPrice,
    expiryDate: endAt ? getDubaiDateIso(new Date(endAt)) : '2099-12-31',
    couponCode: couponRaw || undefined,
    bannerImageUrl,
    ctaLabel,
    ctaUrl,
    displayPositions,
    status,
    priority,
    autoApply: raw.autoApply !== undefined ? Boolean(raw.autoApply) : !couponRaw,
    stackable: false,
    startAt,
    endAt,
    countdownMode,
    countdownDurationValue,
    countdownDurationUnit,
    timerVersion,
    maxTotalUses,
    currentUses: existing?.currentUses ?? 0,
    perCustomerLimit,
    rules: {
      allowedPackageIds,
      excludedPackageIds,
      minAdults,
      minGuests,
      maxGuests,
      minBookingAmountAed,
      applicableTravelDays,
      travelDateStart,
      travelDateEnd,
      requirePrivateVehicle: Boolean(
        rawRules.requirePrivateVehicle ?? existing?.rules?.requirePrivateVehicle
      ),
    },
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  return syncDynamicOfferFields(baseOffer);
}

// ============================================================================
// Firestore / Local Data Operations
// ============================================================================

async function fetchAllOffersFromDataSource(): Promise<DynamicOffer[]> {
  const store = readLocalStore();
  return store.offers
    .map(syncDynamicOfferFields)
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function sanitizeVisitorKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[A-Za-z0-9_-]{8,96}$/.test(trimmed)) return null;
  return trimmed;
}

function resolveVisitorKey(req: Request, res?: Response, explicit?: unknown): string {
  const cookies = parseCookies(req.headers.cookie);
  const body = safeGetBody(req);
  const cookieKey = sanitizeVisitorKey(cookies['ddst_vid']);
  const explicitKey = sanitizeVisitorKey(explicit ?? body.visitorKey ?? req.query?.visitorKey);
  const chosen = cookieKey || explicitKey || `v_${crypto.randomBytes(16).toString('hex')}`;

  if (res && !res.headersSent && cookieKey !== chosen) {
    const secureSuffix = isSecureRequest(req) ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `ddst_vid=${encodeURIComponent(chosen)}; Path=/; Max-Age=31536000; SameSite=Lax${secureSuffix}`
    );
  }
  return chosen;
}

function timersToExpiryMap(
  timers: Record<string, VisitorOfferTimerRecord>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [offerId, rec] of Object.entries(timers)) {
    if (rec?.expiresAt) {
      out[offerId] = rec.expiresAt;
    }
  }
  return out;
}

export async function getPromotionSettings(): Promise<PromotionSettings> {
  const store = readLocalStore();
  return store.promotionSettings || defaultPromotionSettings();
}

export async function updatePromotionSettings(
  payload: { promoSectionEnabled?: boolean; featuredOfferId?: string | null },
  adminUserId?: string
): Promise<PromotionSettings> {
  const current = await getPromotionSettings();
  const next: PromotionSettings = {
    promoSectionEnabled:
      typeof payload.promoSectionEnabled === 'boolean'
        ? payload.promoSectionEnabled
        : current.promoSectionEnabled,
    featuredOfferId:
      payload.featuredOfferId === undefined
        ? current.featuredOfferId
        : typeof payload.featuredOfferId === 'string' && payload.featuredOfferId.trim()
        ? payload.featuredOfferId.trim()
        : null,
    updatedAt: new Date().toISOString(),
  };

  return withStoreLock(async () => {
    const store = readLocalStore();
    store.promotionSettings = next;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}

export async function getOrCreateVisitorOfferTimers(
  visitorKey: string,
  targetOfferIds?: string[]
): Promise<Record<string, VisitorOfferTimerRecord>> {
  const cleanKey = sanitizeVisitorKey(visitorKey);
  if (!cleanKey) return {};

  const allOffers = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  const evergreenOffers = allOffers.filter((offer) => {
    if (offer.countdownMode !== 'evergreen_visitor') return false;
    if (!offer.countdownDurationValue || !offer.countdownDurationUnit) return false;
    if (targetOfferIds && targetOfferIds.length > 0 && !targetOfferIds.includes(offer.id)) {
      return false;
    }
    // Check base status / campaign window without visitor expiries yet
    return isOfferCurrentlyLiveInDubai(offer, nowMs);
  });

  if (evergreenOffers.length === 0) return {};

  return withStoreLock(async () => {
    const store = readLocalStore();
    let mutated = false;
    const result: Record<string, VisitorOfferTimerRecord> = {};
    const checkNowMs = Date.now();

    for (const offer of evergreenOffers) {
      const ver = offer.timerVersion ?? 1;
      const existing = store.visitorTimers.find(
        (t) => t.visitorKey === cleanKey && t.offerId === offer.id && t.timerVersion === ver
      );
      if (existing) {
        result[offer.id] = {
          offerId: offer.id,
          timerVersion: ver,
          startedAt: existing.startedAt,
          expiresAt: existing.expiresAt,
          expired: checkNowMs >= Date.parse(existing.expiresAt),
        };
      } else {
        const durMs = durationToMs(
          offer.countdownDurationValue || 1,
          offer.countdownDurationUnit || 'hours'
        );
        const capEndMs = parseDubaiTimestampMs(offer.endAt || null, 'end');
        const rawEndMs = checkNowMs + Math.max(1000, durMs);
        const finalEndMs = capEndMs !== null ? Math.min(rawEndMs, capEndMs) : rawEndMs;
        const startedAt = new Date(checkNowMs).toISOString();
        const expiresAt = new Date(finalEndMs).toISOString();
        store.visitorTimers.push({
          visitorKey: cleanKey,
          offerId: offer.id,
          timerVersion: ver,
          startedAt,
          expiresAt,
        });
        mutated = true;
        result[offer.id] = {
          offerId: offer.id,
          timerVersion: ver,
          startedAt,
          expiresAt,
          expired: checkNowMs >= finalEndMs,
        };
      }
    }

    if (mutated) {
      // Bound visitor timers table locally
      if (store.visitorTimers.length > 5000) {
        store.visitorTimers = store.visitorTimers.slice(-5000);
      }
      writeLocalStore(store);
    }

    return result;
  });
}

export async function getPublicActiveOffers(
  visitorExpiries?: Record<string, string>
): Promise<DynamicOffer[]> {
  const all = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  return all.filter((offer) => isOfferCurrentlyLiveInDubai(offer, nowMs, visitorExpiries));
}

export async function getAdminAllOffers(): Promise<DynamicOffer[]> {
  const all = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  return all.map((offer) => {
    const endMs = parseDubaiTimestampMs(offer.endAt, 'end');
    if (
      (offer.status === 'active' || offer.status === 'scheduled') &&
      endMs !== null &&
      nowMs >= endMs
    ) {
      return { ...offer, status: 'expired' as OfferStatus };
    }
    return offer;
  });
}

// ============================================================================
// Admin-Managed Testimonials (Carousel Data Source)
// ============================================================================

function validateTestimonialPayload(
  raw: Record<string, unknown>,
  existing?: AdminTestimonial
): AdminTestimonial {
  const customerName =
    typeof raw.customerName === 'string'
      ? raw.customerName.trim()
      : existing?.customerName || '';
  if (customerName.length < 2 || customerName.length > 80) {
    throw new Error('Customer name must be between 2 and 80 characters.');
  }

  const customerLocation =
    typeof raw.customerLocation === 'string'
      ? raw.customerLocation.trim().slice(0, 80)
      : existing?.customerLocation || '';

  const packageId =
    typeof raw.packageId === 'string' && raw.packageId.trim()
      ? raw.packageId.trim().slice(0, 80)
      : existing?.packageId ?? null;

  const matchedPkg = packageId ? SAFARI_PACKAGES.find((p) => p.id === packageId) : undefined;
  const packageName =
    typeof raw.packageName === 'string' && raw.packageName.trim()
      ? raw.packageName.trim().slice(0, 120)
      : matchedPkg?.name || existing?.packageName || '';

  const travelDate =
    typeof raw.travelDate === 'string' && raw.travelDate.trim()
      ? raw.travelDate.trim().slice(0, 40)
      : existing?.travelDate ?? null;

  const rating = Math.min(
    5,
    Math.max(1, Math.round(Number(raw.rating ?? existing?.rating ?? 5) || 5))
  );

  const quote =
    typeof raw.quote === 'string' ? raw.quote.trim() : existing?.quote || '';
  if (quote.length < 10 || quote.length > 600) {
    throw new Error('Testimonial quote must be between 10 and 600 characters.');
  }

  const sortOrder = Math.min(
    10000,
    Math.max(0, Math.round(Number(raw.sortOrder ?? existing?.sortOrder ?? 100) || 100))
  );

  const isPublished =
    typeof raw.isPublished === 'boolean'
      ? raw.isPublished
      : existing?.isPublished ?? true;

  const nowIso = new Date().toISOString();
  return {
    id: existing?.id || `tm-${crypto.randomBytes(5).toString('hex')}`,
    customerName,
    customerLocation,
    packageId,
    packageName,
    travelDate,
    rating,
    quote,
    sortOrder,
    isPublished,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export async function getPublicTestimonials(): Promise<AdminTestimonial[]> {
  const store = readLocalStore();
  return [...store.testimonials]
    .filter((t) => t.isPublished !== false)
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export async function getAdminAllTestimonials(): Promise<AdminTestimonial[]> {
  const store = readLocalStore();
  return [...store.testimonials].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export async function upsertTestimonialRecord(
  payload: Record<string, unknown>,
  existingId?: string,
  adminUserId?: string
): Promise<AdminTestimonial> {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const existing = existingId
      ? store.testimonials.find((t) => t.id === existingId)
      : undefined;
    if (existingId && !existing) throw new Error('Testimonial not found.');

    const validated = validateTestimonialPayload(payload, existing);
    if (existing) {
      store.testimonials = store.testimonials.map((t) =>
        t.id === validated.id ? validated : t
      );
    } else {
      store.testimonials.push(validated);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
    return validated;
  });
}

export async function toggleTestimonialPublishedRecord(
  id: string,
  isPublished: boolean
): Promise<AdminTestimonial> {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.testimonials.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Testimonial not found.');
    store.testimonials[idx] = {
      ...store.testimonials[idx],
      isPublished,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    broadcastOffersUpdated();
    return store.testimonials[idx];
  });
}

export async function deleteTestimonialRecord(id: string): Promise<void> {
  await withStoreLock(async () => {
    const store = readLocalStore();
    store.testimonials = store.testimonials.filter((t) => t.id !== id);
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}

export async function upsertOfferRecord(
  payload: Record<string, unknown>,
  existingId?: string,
  adminUserId?: string
): Promise<DynamicOffer> {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const existing = existingId ? store.offers.find((o) => o.id === existingId) : undefined;
    if (existingId && !existing) {
      throw new Error('Offer not found');
    }

    const validated = validateOfferPayload(payload, existing);
    // Prevent duplicate coupon code collisions across offers
    if (validated.couponCode) {
      const conflict = store.offers.find(
        (o) =>
          o.id !== validated.id &&
          o.couponCode &&
          o.couponCode.toUpperCase() === validated.couponCode!.toUpperCase()
      );
      if (conflict) {
        throw new Error(`Promo code "${validated.couponCode}" is already assigned to "${conflict.title}".`);
      }
    }

    if (existing) {
      store.offers = store.offers.map((o) => (o.id === validated.id ? validated : o));
    } else {
      store.offers.unshift(validated);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
    return validated;
  });
}

export async function updateOfferStatusRecord(
  offerId: string,
  status: OfferStatus
): Promise<DynamicOffer> {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid offer status.');
  }
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.offers.findIndex((o) => o.id === offerId);
    if (idx === -1) throw new Error('Offer not found');
    const updated = syncDynamicOfferFields({
      ...store.offers[idx],
      status,
      isActive: status === 'active' || status === 'scheduled',
      updatedAt: new Date().toISOString(),
    });
    store.offers[idx] = updated;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return updated;
  });
}

export async function duplicateOfferRecord(offerId: string): Promise<DynamicOffer> {
  const all = await fetchAllOffersFromDataSource();
  const source = all.find((o) => o.id === offerId);
  if (!source) throw new Error('Offer not found');

  const duplicatedPayload: Record<string, unknown> = {
    ...source,
    title: `${source.title} (Copy)`.slice(0, 160),
    status: 'draft',
    couponCode: source.couponCode ? `${source.couponCode.slice(0, 32)}COPY` : '',
    rules: { ...source.rules },
  };
  delete duplicatedPayload.id;
  delete duplicatedPayload.slug;
  delete duplicatedPayload.currentUses;
  return upsertOfferRecord(duplicatedPayload);
}

export async function deleteOfferRecord(offerId: string): Promise<void> {
  await withStoreLock(async () => {
    const store = readLocalStore();
    const hasRedemptions = store.redemptions.some((r) => r.offerId === offerId);
    if (hasRedemptions) {
      store.offers = store.offers.map((o) =>
        o.id === offerId
          ? syncDynamicOfferFields({ ...o, status: 'archived', isActive: false })
          : o
      );
    } else {
      store.offers = store.offers.filter((o) => o.id !== offerId);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}

// ============================================================================
// Scratch & Win Coupon Service (Firebase + Local Atomic Store)
// ============================================================================

export async function getScratchSettings(): Promise<ScratchSettings> {
  const db = requireScratchFirestoreDb();
  return getScratchSettingsFromFirestore(db, defaultScratchSettings(), defaultScratchRewards());
}

export async function updateScratchSettings(
  payload: Partial<ScratchSettings>,
  _adminUserId?: string
): Promise<ScratchSettings> {
  const db = requireScratchFirestoreDb();
  const next = await updateScratchSettingsInFirestore(
    db,
    payload,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
  broadcastOffersUpdated();
  return next;
}

export async function getScratchRewardsAdmin(): Promise<ScratchReward[]> {
  const db = requireScratchFirestoreDb();
  return getScratchRewardsFromFirestore(db, defaultScratchSettings(), defaultScratchRewards());
}

function validateScratchRewardPayload(
  raw: Record<string, unknown>,
  existing?: ScratchReward
): ScratchReward {
  const title = typeof raw.title === 'string' ? raw.title.trim() : existing?.title || '';
  if (title.length < 2 || title.length > 120) {
    throw new ScratchServiceError('Reward title must be between 2 and 120 characters.', 400, 'invalid_title');
  }
  const badge =
    typeof raw.badge === 'string' && raw.badge.trim()
      ? raw.badge.trim().slice(0, 60)
      : existing?.badge || 'Desert Reward';
  const couponCode = (
    typeof raw.couponCode === 'string' ? raw.couponCode : existing?.couponCode || ''
  )
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  if (couponCode.length < 3 || couponCode.length > 32) {
    throw new ScratchServiceError('Coupon code must be 3 to 32 alphanumeric characters.', 400, 'invalid_coupon_code');
  }

  const discountAed = Math.round(Number(raw.discountAed ?? existing?.discountAed ?? 0));
  if (!Number.isFinite(discountAed) || discountAed < 1 || discountAed > 5000) {
    throw new ScratchServiceError('Fixed AED discount must be between 1 and 5000.', 400, 'invalid_discount');
  }

  const rawWeight = Number(raw.weight ?? existing?.weight ?? 25);
  const weight = Number.isFinite(rawWeight) ? Math.min(1000, Math.max(1, Math.round(rawWeight))) : 25;
  const eligiblePackageIds = Array.isArray(raw.eligiblePackageIds)
    ? raw.eligiblePackageIds.map(String).filter(Boolean)
    : existing?.eligiblePackageIds || [];

  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : existing?.isActive ?? true;
  const rawMaxUses = Number(raw.maxTotalUses);
  const maxTotalUses =
    raw.maxTotalUses === '' || raw.maxTotalUses === null || raw.maxTotalUses === undefined || !Number.isFinite(rawMaxUses)
      ? null
      : Math.max(1, Math.round(rawMaxUses));
  const rawSort = Number(raw.sortOrder ?? existing?.sortOrder ?? 100);
  const sortOrder = Number.isFinite(rawSort) ? Math.max(0, Math.round(rawSort)) : 100;
  const nowIso = new Date().toISOString();

  return {
    id: existing?.id || `scr-${crypto.randomBytes(4).toString('hex')}`,
    title,
    badge,
    couponCode,
    discountAed,
    weight,
    eligiblePackageIds,
    isActive,
    maxTotalUses,
    currentUses: existing?.currentUses ?? 0,
    sortOrder,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export async function upsertScratchReward(
  payload: Record<string, unknown>,
  existingId?: string,
  _adminUserId?: string
): Promise<ScratchReward> {
  const db = requireScratchFirestoreDb();
  let existing: ScratchReward | undefined;
  if (existingId) {
    const all = await getScratchRewardsFromFirestore(db, defaultScratchSettings(), defaultScratchRewards());
    existing = all.find((r) => r.id === existingId);
    if (!existing) {
      throw new ScratchServiceError('Scratch reward not found.', 404, 'reward_not_found');
    }
  }
  const validated = validateScratchRewardPayload(payload, existing);
  const saved = await upsertScratchRewardInFirestore(db, validated, existingId);
  broadcastOffersUpdated();
  return saved;
}

export async function deleteScratchReward(rewardId: string): Promise<void> {
  const db = requireScratchFirestoreDb();
  await deleteScratchRewardInFirestore(db, rewardId);
  broadcastOffersUpdated();
}

export async function getScratchPublicState(visitorKey: string): Promise<ScratchPublicState> {
  const db = requireScratchFirestoreDb();
  const cleanKey = sanitizeVisitorKey(visitorKey) || 'server_anonymous';
  return getScratchPublicStateFromFirestore(
    db,
    cleanKey,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
}

export async function revealScratchReward(visitorKey: string): Promise<ScratchPublicState> {
  const db = requireScratchFirestoreDb();
  const cleanKey = sanitizeVisitorKey(visitorKey);
  if (!cleanKey) {
    throw new ScratchServiceError(
      'Valid visitor session is required to reveal a scratch reward.',
      400,
      'invalid_visitor_key'
    );
  }
  return revealScratchRewardInFirestore(
    db,
    cleanKey,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
}

interface ResolvedScratchMatch {
  offer: DynamicOffer | null;
  claim: ScratchClaim | null;
  reward: ScratchReward | null;
  errorReason: string | null;
}

async function resolveScratchCouponMatch(
  cleanCoupon: string,
  visitorKey?: string
): Promise<ResolvedScratchMatch> {
  if (!cleanCoupon) {
    return { offer: null, claim: null, reward: null, errorReason: null };
  }

  const db = getFirebaseAdminFirestore();
  if (!db) {
    return { offer: null, claim: null, reward: null, errorReason: null };
  }

  const found = await findScratchCouponInFirestore(db, cleanCoupon, visitorKey);
  if (found.errorReason || !found.reward) {
    return {
      offer: null,
      claim: found.claim,
      reward: found.reward,
      errorReason: found.errorReason,
    };
  }

  return {
    offer: buildOfferFromScratchData({
      id: found.reward.id,
      title: found.reward.title,
      badge: found.reward.badge,
      couponCode: found.claim?.uniqueCode || found.reward.couponCode,
      discountAed: found.reward.discountAed,
      eligiblePackageIds: found.reward.eligiblePackageIds,
      expiresAt: found.claim?.expiresAt || null,
    }),
    claim: found.claim,
    reward: found.reward,
    errorReason: null,
  };
}

export async function getScratchAdminOverview(): Promise<ScratchAdminOverview> {
  const db = requireScratchFirestoreDb();
  return getScratchAdminOverviewFromFirestore(
    db,
    defaultScratchSettings(),
    defaultScratchRewards(),
    maskIdentifier
  );
}

// ============================================================================
// Server-Side Discount Validation & Atomic Redemption
// ============================================================================

export async function validateOfferSelection(params: {
  packageId: string;
  travelDate?: string;
  adults?: number;
  children?: number;
  childrenAges?: number[];
  privateVehicle?: boolean;
  addOnIds?: string[];
  couponCode?: string;
  offerId?: string | null;
  visitorKey?: string;
}): Promise<OfferValidationResponse> {
  const effectivePackages = await getEffectivePackages();
  const pkg = effectivePackages.find((p) => p.id === params.packageId || p.slug === params.packageId);
  if (!pkg || pkg.isPublished === false) {
    throw new Error('Selected safari package was not found.');
  }

  assertBookingQuantities(params.adults, params.children, 0, params.privateVehicle);
  const adults = Math.max(1, Math.floor(Number(params.adults) || 1));
  const children = Math.max(0, Math.floor(Number(params.children) || 0));
  const travelDate =
    params.travelDate && /^\d{4}-\d{2}-\d{2}$/.test(params.travelDate)
      ? params.travelDate
      : getDubaiDateIso();
  const privateVehicle = Boolean(params.privateVehicle);
  const couponCode = String(params.couponCode || '').trim().toUpperCase();
  if (couponCode.length > 128) throw new Error('Invalid coupon code.');
  const offerId = params.offerId || null;

  const visitorTimers = params.visitorKey
    ? await getOrCreateVisitorOfferTimers(params.visitorKey)
    : {};
  const visitorExpiries = timersToExpiryMap(visitorTimers);

  const allOffers = await fetchAllOffersFromDataSource();
  const liveOffers = allOffers.filter((o) =>
    isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
  );

  // Check if couponCode corresponds to a Scratch & Win single-guest coupon
  const scratchMatch = couponCode
    ? await resolveScratchCouponMatch(couponCode, params.visitorKey)
    : { offer: null, claim: null, reward: null, errorReason: null };

  const effectiveOffers = scratchMatch.offer ? [scratchMatch.offer, ...liveOffers] : liveOffers;

  const childPricingDefaults = await getWebsiteSettings();
  const pricing = calculateBookingPrice({
    pkg,
    childPricingDefaults,
    adults,
    children,
    childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
    privateVehicle,
    addOnIds: Array.isArray(params.addOnIds) ? [...new Set(params.addOnIds)] : [],
    offers: effectiveOffers,
    selectedOfferId: offerId,
    couponCode,
    referenceDateIso: travelDate,
    visitorExpiries,
  });

  const matchedDynamic = pricing.appliedOffer
    ? effectiveOffers.find((o) => o.id === pricing.appliedOffer!.id) || null
    : null;

  // Build candidate diagnostic list so Live Eligibility Checker can explain savings clearly
  const candidateOffers = liveOffers
    .filter((o) => {
      const diag = diagnoseOfferEligibility(o, {
        packageId: pkg.id,
        adults,
        children,
        travelDateIso: travelDate,
        baselineAmountAed: pricing.baselineTotalAed,
        privateVehicle: pricing.isFixedPackage || privateVehicle,
        visitorExpiries,
      });
      return diag.eligible;
    })
    .map((cand) => {
      const sim = calculateBookingPrice({
        pkg,
        childPricingDefaults,
        adults,
        children,
        childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
        privateVehicle,
        addOnIds: Array.isArray(params.addOnIds) ? [...new Set(params.addOnIds)] : [],
        offers: [cand],
        selectedOfferId: cand.id,
        couponCode: cand.couponCode || '',
        referenceDateIso: travelDate,
        visitorExpiries,
      });
      return {
        offer: cand,
        savingsAed: sim.promotionalSavingsAed,
        finalTotalAed: sim.finalTotalAed,
      };
    })
    .filter((item) => item.savingsAed > 0)
    .sort((a, b) => b.savingsAed - a.savingsAed);

  let reason = 'No promotional discount applies to these criteria yet.';
  if (couponCode && scratchMatch.errorReason) {
    reason = scratchMatch.errorReason;
  } else if (couponCode && pricing.couponStatus === 'invalid') {
    if (scratchMatch.offer) {
      reason = diagnoseOfferEligibility(scratchMatch.offer, {
        packageId: pkg.id,
        adults,
        children,
        travelDateIso: travelDate,
        baselineAmountAed: pricing.baselineTotalAed,
        privateVehicle: pricing.isFixedPackage || privateVehicle,
        visitorExpiries,
      }).reason;
    } else {
      const couponOffer = allOffers.find(
        (o) => o.couponCode && o.couponCode.toUpperCase() === couponCode
      );
      if (couponOffer) {
        const rec = visitorTimers[couponOffer.id];
        if (couponOffer.countdownMode === 'evergreen_visitor' && rec?.expired) {
          reason = 'Your limited-time offer countdown has expired and this promo code is no longer active.';
        } else {
          reason = diagnoseOfferEligibility(couponOffer, {
            packageId: pkg.id,
            adults,
            children,
            travelDateIso: travelDate,
            baselineAmountAed: pricing.baselineTotalAed,
            privateVehicle: pricing.isFixedPackage || privateVehicle,
            visitorExpiries,
          }).reason;
        }
      } else {
        reason = `Promo code "${couponCode}" is invalid, inactive, or expired in Dubai time.`;
      }
    }
  } else if (matchedDynamic && pricing.promotionalSavingsAed > 0) {
    reason =
      matchedDynamic.discountScope === 'single_guest'
        ? `Coupon applied: AED ${pricing.promotionalSavingsAed.toLocaleString('en-US')} off one guest's fare.`
        : `Eligible: "${matchedDynamic.title}" saves AED ${pricing.promotionalSavingsAed.toLocaleString('en-US')}.`;
  } else if (offerId) {
    const target = allOffers.find((o) => o.id === offerId);
    if (target) {
      const rec = visitorTimers[target.id];
      if (target.countdownMode === 'evergreen_visitor' && rec?.expired) {
        reason = 'Your personal limited-time offer countdown has expired.';
      } else {
        reason = diagnoseOfferEligibility(target, {
          packageId: pkg.id,
          adults,
          children,
          travelDateIso: travelDate,
          baselineAmountAed: pricing.baselineTotalAed,
          privateVehicle: pricing.isFixedPackage || privateVehicle,
          visitorExpiries,
        }).reason;
      }
    }
  }

  return {
    eligible: Boolean(
      matchedDynamic &&
        pricing.promotionalSavingsAed > 0 &&
        pricing.couponStatus !== 'invalid' &&
        !scratchMatch.errorReason
    ),
    reason,
    couponStatus: scratchMatch.errorReason ? 'invalid' : pricing.couponStatus,
    appliedOffer: scratchMatch.errorReason ? null : matchedDynamic,
    savingsAed: scratchMatch.errorReason ? 0 : pricing.promotionalSavingsAed,
    originalTotalAed: pricing.originalTotalAed + pricing.addOnsTotalAed,
    baselineTotalAed: pricing.baselineTotalAed + pricing.addOnsTotalAed,
    finalTotalAed: scratchMatch.errorReason
      ? pricing.baselineTotalAed + pricing.addOnsTotalAed
      : pricing.finalTotalAed,
    evaluatedAtDubai: `${getDubaiDateIso()} (Asia/Dubai)`,
    candidateOffers,
  };
}

function applyBookingOffer(
  store: LocalOffersStore,
  offerId: string,
  booking: BookingRecord,
  baselineAmountAed: number,
  visitorExpiries: Record<string, string>
) {
  const index = store.offers.findIndex((item) => item.id === offerId);
  if (index < 0) throw new Error('Offer not found.');
  const offer = syncDynamicOfferFields(store.offers[index]);
  if (!isOfferCurrentlyLiveInDubai(offer, Date.now(), visitorExpiries)) {
    throw new Error('Offer has expired, is paused, or reached its usage limit.');
  }
  const customerIdentifier = normalizeCustomerPhoneKey(booking.customerPhone) || booking.customerEmail.toLowerCase();
  const used = store.redemptions.filter((r) => r.offerId === offer.id && r.status === 'applied' &&
    (normalizeCustomerPhoneKey(r.customerIdentifier) || r.customerIdentifier.toLowerCase()) === customerIdentifier).length;
  if (used >= (offer.perCustomerLimit ?? 1)) throw new Error('Per-customer redemption limit reached for this offer.');
  const redeemedAt = new Date().toISOString();
  store.redemptions.unshift({
    id: crypto.randomUUID(), offerId: offer.id, offerTitle: offer.title,
    couponCode: booking.couponCode, bookingReference: booking.bookingReference,
    customerIdentifier, customerEmail: booking.customerEmail || null,
    packageId: booking.packageId, travelDate: booking.travelDate, adults: booking.adults,
    children: booking.smallChildren, originalAmountAed: baselineAmountAed,
    discountAmountAed: booking.promoDiscountAed, finalAmountAed: booking.finalAmountAed,
    status: 'applied', redeemedAt,
  });
  store.offers[index] = syncDynamicOfferFields({ ...offer, currentUses: (offer.currentUses ?? 0) + 1, updatedAt: redeemedAt });
}

export async function recordOfferAnalyticsEvent(params: {
  offerId: string;
  eventType: 'impression' | 'click' | 'eligibility_check' | 'checkout_apply';
  position?: string;
  packageId?: string;
}): Promise<void> {
  const validTypes = ['impression', 'click', 'eligibility_check', 'checkout_apply'];
  if (!validTypes.includes(params.eventType)) return;

  await withStoreLock(async () => {
    const store = readLocalStore();
    if (!store.offers.some((o) => o.id === params.offerId)) return;
    store.analyticsEvents.push({
      id: crypto.randomUUID(),
      offerId: params.offerId,
      eventType: params.eventType,
      position: params.position,
      packageId: params.packageId,
      createdAt: new Date().toISOString(),
    });
    // Retain up to 5000 recent local events
    if (store.analyticsEvents.length > 5000) {
      store.analyticsEvents = store.analyticsEvents.slice(-5000);
    }
    writeLocalStore(store);
  });
}

export async function getAdminAnalyticsDashboard(): Promise<AdminAnalyticsDashboard> {
  const allOffers = await getAdminAllOffers();

  let redemptions: OfferRedemptionRecord[] = [];
  let events: StoredAnalyticsEvent[] = [];

  const store = readLocalStore();
  redemptions = store.redemptions.slice(0, 100).map((r) => ({
    ...r,
    customerIdentifier: maskIdentifier(r.customerIdentifier),
    customerEmail: r.customerEmail ? maskIdentifier(r.customerEmail) : null,
  }));
  events = store.analyticsEvents;

  const rows: OfferAnalyticsRow[] = allOffers.map((offer) => {
    const offerEvents = events.filter((e) => e.offerId === offer.id);
    const impressions = offerEvents.filter((e) => e.eventType === 'impression').length;
    const clicks = offerEvents.filter((e) => e.eventType === 'click').length;
    const eligibilityChecks = offerEvents.filter((e) => e.eventType === 'eligibility_check').length;
    const offerRedemptions = redemptions.filter((r) => r.offerId === offer.id && r.status === 'applied');
    const totalDiscountAed = offerRedemptions.reduce((sum, r) => sum + r.discountAmountAed, 0);
    const totalRevenueAed = offerRedemptions.reduce((sum, r) => sum + r.finalAmountAed, 0);
    const denom = Math.max(impressions, clicks, offerRedemptions.length);
    const conversionRatePct = denom > 0 ? Number(((offerRedemptions.length / denom) * 100).toFixed(1)) : 0;

    return {
      offerId: offer.id,
      title: offer.title,
      status: offer.status,
      impressions,
      clicks,
      eligibilityChecks,
      redemptions: offerRedemptions.length,
      currentUses: offer.currentUses,
      maxTotalUses: offer.maxTotalUses,
      totalDiscountAed,
      totalRevenueAed,
      conversionRatePct,
    };
  });

  const activeOffers = allOffers.filter((o) => isOfferCurrentlyLiveInDubai(o)).length;
  const scheduledOffers = allOffers.filter((o) => o.status === 'scheduled').length;
  const pausedOrDraftOffers = allOffers.filter((o) => ['paused', 'draft', 'expired'].includes(o.status)).length;

  return {
    summary: {
      activeOffers,
      scheduledOffers,
      pausedOrDraftOffers,
      totalRedemptions: redemptions.filter((r) => r.status === 'applied').length,
      totalDiscountAed: rows.reduce((s, r) => s + r.totalDiscountAed, 0),
      totalImpressions: rows.reduce((s, r) => s + r.impressions, 0),
      totalClicks: rows.reduce((s, r) => s + r.clicks, 0),
    },
    offers: rows,
    recentRedemptions: redemptions.slice(0, 30),
  };
}

function maskIdentifier(val: string): string {
  const s = val.trim();
  if (s.length <= 4) return '****';
  if (s.includes('@')) {
    const [local, domain] = s.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  return `${s.slice(0, 3)}****${s.slice(-2)}`;
}

// ============================================================================
// Admin Authentication (Firebase Auth ID Token + Local Fallback)
// ============================================================================

function hashPasscodeScrypt(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, Buffer.from(saltHex, 'hex'), 64);
}

function signLocalAdminToken(payload: { sub: string; role: 'super_admin' | 'offer_admin'; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyLocalAdminToken(token: string): { sub: string; role: 'super_admin' | 'offer_admin' } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      sub: string;
      role: 'super_admin' | 'offer_admin';
      exp: number;
    };
    if (!payload || Date.now() > payload.exp) return null;
    return { sub: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

interface AdminAuthAttemptBucket {
  count: number;
  windowStartMs: number;
  lockedUntilMs: number;
}

const ADMIN_AUTH_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_AUTH_LOCKOUT_MS = 15 * 60 * 1000;
const ADMIN_AUTH_MAX_ATTEMPTS = 5;
const adminAuthAttemptMap = new Map<string, AdminAuthAttemptBucket>();
const revokedAdminTokenHashes = new Map<string, number>();

function hashBearerToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function revokeAdminBearerToken(token: string): void {
  const trimmed = token.trim();
  if (!trimmed) return;
  const now = Date.now();
  for (const [hash, exp] of revokedAdminTokenHashes.entries()) {
    if (exp <= now) revokedAdminTokenHashes.delete(hash);
  }
  revokedAdminTokenHashes.set(hashBearerToken(trimmed), now + 24 * 60 * 60 * 1000);
}

export function isAdminBearerTokenRevoked(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed) return true;
  const hash = hashBearerToken(trimmed);
  const exp = revokedAdminTokenHashes.get(hash);
  if (!exp) return false;
  if (Date.now() > exp) {
    revokedAdminTokenHashes.delete(hash);
    return false;
  }
  return true;
}

function getAuthAttemptKeys(clientIp: string, email?: string): string[] {
  const cleanIp = (clientIp || 'unknown').trim().slice(0, 80);
  const keys = [`ip:${cleanIp}`];
  const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 160);
  if (cleanEmail) {
    keys.push(`ip_email:${cleanIp}:${cleanEmail}`);
  }
  return keys;
}

function pruneAuthAttemptMap(now: number) {
  if (adminAuthAttemptMap.size < 500) return;
  for (const [k, bucket] of adminAuthAttemptMap.entries()) {
    if (bucket.lockedUntilMs <= now && now - bucket.windowStartMs > ADMIN_AUTH_WINDOW_MS) {
      adminAuthAttemptMap.delete(k);
    }
  }
}

export function checkAdminAuthRateLimit(
  clientIp: string,
  email?: string
): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  pruneAuthAttemptMap(now);
  let maxRetryMs = 0;

  for (const key of getAuthAttemptKeys(clientIp, email)) {
    const bucket = adminAuthAttemptMap.get(key);
    if (!bucket) continue;
    if (bucket.lockedUntilMs > now) {
      maxRetryMs = Math.max(maxRetryMs, bucket.lockedUntilMs - now);
    } else if (now - bucket.windowStartMs > ADMIN_AUTH_WINDOW_MS) {
      adminAuthAttemptMap.delete(key);
    }
  }

  return {
    limited: maxRetryMs > 0,
    retryAfterSeconds: maxRetryMs > 0 ? Math.max(1, Math.ceil(maxRetryMs / 1000)) : 0,
  };
}

export function recordAdminAuthFailure(
  clientIp: string,
  email?: string
): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  pruneAuthAttemptMap(now);
  let maxRetryMs = 0;

  for (const key of getAuthAttemptKeys(clientIp, email)) {
    const existing = adminAuthAttemptMap.get(key);
    if (!existing || (existing.lockedUntilMs <= now && now - existing.windowStartMs > ADMIN_AUTH_WINDOW_MS)) {
      adminAuthAttemptMap.set(key, {
        count: 1,
        windowStartMs: now,
        lockedUntilMs: 0,
      });
      continue;
    }

    if (existing.lockedUntilMs > now) {
      maxRetryMs = Math.max(maxRetryMs, existing.lockedUntilMs - now);
      continue;
    }

    existing.count += 1;
    if (existing.count >= ADMIN_AUTH_MAX_ATTEMPTS) {
      existing.lockedUntilMs = now + ADMIN_AUTH_LOCKOUT_MS;
      maxRetryMs = Math.max(maxRetryMs, ADMIN_AUTH_LOCKOUT_MS);
    }
  }

  return {
    limited: maxRetryMs > 0,
    retryAfterSeconds: maxRetryMs > 0 ? Math.max(1, Math.ceil(maxRetryMs / 1000)) : 0,
  };
}

export function clearAdminAuthRateLimit(clientIp: string, email?: string): void {
  for (const key of getAuthAttemptKeys(clientIp, email)) {
    adminAuthAttemptMap.delete(key);
  }
}

export function resolveErrorHttpStatus(err: unknown, fallback: number): number {
  if (err instanceof ScratchServiceError) {
    return err.statusCode;
  }
  if (err instanceof FirestorePersistenceError) {
    return err.statusCode;
  }
  const code = (err as { statusCode?: unknown } | null)?.statusCode;
  if (typeof code === 'number' && code >= 400 && code <= 599) {
    return code;
  }
  return fallback;
}

export function sanitizeServerErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 220) {
    return fallback;
  }
  const sensitivePattern =
    /(firestore|firebase|permission[-_\s]?denied|unauthenticated|credential|service[_\s]?(account|role)|auth\/|enoent|eacces|econn|stack|syntaxerror|typeerror|referenceerror|sqlite|postgres|admin_passcode|token|secret|node_modules|\/app\/)/i;
  if (sensitivePattern.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function getAdminAuthStatus() {
  const tokenVerifyReady = isFirebaseTokenVerificationConfigured();
  return {
    available: (tokenVerifyReady && hasFirebaseServerCredentials()) || Boolean(allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()),
    mode: tokenVerifyReady ? ('firebase' as const) : ('local' as const),
    firebaseConfigured: tokenVerifyReady,
    firestoreServerSyncConfigured: hasFirebaseServerCredentials(),
    needsFirstRunSetup: false,
  };
}

export async function setupLocalAdminPasscode(_passcode: string): Promise<{ token: string }> {
  throw new Error('Public admin registration is disabled.');
}

export function verifyLocalAdminLogin(passcode: string): { token: string } {
  const envPass = allowLocalStore() ? process.env.ADMIN_PASSCODE?.trim() : undefined;
  const attempt = passcode.trim();
  if (!attempt || !envPass) {
    throw new Error('Invalid email address or password.');
  }

  const aBuf = Buffer.from(attempt);
  const bBuf = Buffer.from(envPass);
  if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
    throw new Error('Invalid email address or password.');
  }

  return {
    token: signLocalAdminToken({
      sub: 'env-admin',
      role: 'super_admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    }),
  };
}

export async function authenticateAdminRequest(
  req: Request
): Promise<AuthenticatedAdmin | null> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token || isAdminBearerTokenRevoked(token)) return null;

  // 1. Primary: Verify Firebase Auth ID token (zero IAM needed) + role check
  if (isFirebaseTokenVerificationConfigured()) {
    const fbAdmin = await verifyFirebaseAdminToken(token, () => {
      if (!req.res?.headersSent) req.res?.status(503).json({ error: 'Firestore temporarily unavailable.' });
    });
    if (fbAdmin) {
      return {
        id: fbAdmin.uid,
        email: fbAdmin.email,
        role: fbAdmin.role,
        authMode: 'firebase',
      };
    }
  }

  // 2. Optional local HMAC token when ADMIN_PASSCODE env var is configured
  if (allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()) {
    const local = verifyLocalAdminToken(token);
    if (!local) return null;
    return {
      id: local.sub,
      email: 'admin@local-preview',
      role: local.role,
      authMode: 'local',
    };
  }

  return null;
}

export function registerOfferApiRoutes(app: import('express').Express) {
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.path.startsWith('/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    }
    // Auth status and SSE do not consume the cached data store.
    if (req.path.startsWith('/admin/auth/') || req.path === '/admin/workspace' ||
        req.path === '/admin/media' || req.path === '/offers/redeem' || req.path === '/offers/stream' || (req.path === '/scratch/state' || req.path === '/scratch/reveal' || req.path === '/scratch/redeem')) {
      return next();
    }
    if (req.path.startsWith('/admin/') && !/^Bearer\s+\S+$/i.test(req.headers.authorization || '')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.method === 'GET' && ['/site/state', '/reviews', '/gallery', '/offers/public'].includes(req.path)) {
      const db = getFirebaseAdminFirestore();
      if (db) {
        void publicSnapshot(db).then(view => {
          // Evergreen campaigns can create visitor timers and must use the
          // normal transactional store, never the read-only projection.
          if (req.path === '/offers/public' && view.offers.some(o => o.countdownMode === 'evergreen_visitor')) {
            return initializePersistenceStore().then(() => next());
          }
          if (req.path !== '/offers/public') {
            res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=30');
          }
          publicContext.run(view, () => next());
        }).catch(() => res.status(503).json({ error: 'Database temporarily unavailable.', code: 'database_unavailable' }));
        return;
      }
    }
    // Wait for durable persistence before accepting requests; never successfully write to /tmp.
    void initializePersistenceStore().then(() => next()).catch((err) => {
      res.status(resolveErrorHttpStatus(err, 503)).json({
        error: 'Database temporarily unavailable. Please try again.',
        code: 'database_unavailable',
      });
    });
  });

  // Public Endpoints
  app.get('/api/offers/public', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.query?.visitorKey);
      const [promotionSettings, visitorTimers, testimonials] = await Promise.all([
        getPromotionSettings(),
        getOrCreateVisitorOfferTimers(visitorKey),
        getPublicTestimonials(),
      ]);
      const visitorExpiries = timersToExpiryMap(visitorTimers);
      const offers = await getPublicActiveOffers(visitorExpiries);
      res.json({
        offers,
        promotionSettings,
        testimonials,
        visitorTimers,
        visitorKey,
        dubaiDate: getDubaiDateIso(),
        realtimeSource: 'sse',
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/offers/visitor-session', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const offerIds = Array.isArray(req.body?.offerIds)
        ? req.body.offerIds.map(String).filter(Boolean)
        : undefined;
      const timers = await getOrCreateVisitorOfferTimers(visitorKey, offerIds);
      res.json({ visitorKey, timers });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/offers/stream', (_req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);
    _req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.post('/api/offers/validate', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const result = await validateOfferSelection({ ...(req.body || {}), visitorKey });
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/offers/redeem', (_req, res) => {
    res.status(409).json({ error: 'Redeem your coupon by submitting a booking.', code: 'booking_required' });
  });

  app.post('/api/offers/events', async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.offerId || !body.eventType) {
        return res.status(400).json({ error: 'offerId and eventType are required.' });
      }
      await recordOfferAnalyticsEvent({
        offerId: String(body.offerId),
        eventType: body.eventType,
        position: body.position ? String(body.position) : undefined,
        packageId: body.packageId ? String(body.packageId) : undefined,
      });
      res.status(202).json({ ok: true });
    } catch {
      res.status(202).json({ ok: true });
    }
  });

  // Admin Auth Endpoints
  app.get('/api/admin/auth/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/auth/setup', (_req, res) => {
    return res.status(403).json({ error: 'Public admin registration is disabled.' });
  });

  const ALLOWED_CLIENT_AUTH_STAGES = new Set([
    'firebase_signin_failed',
    'firebase_rate_limited',
    'firebase_network_error',
    'client_email_unverified',
    'client_admin_doc_not_found',
    'client_admin_doc_inactive',
    'client_token_refresh_failed',
    'anonymous_user_rejected',
    'no_firebase_user',
    'client_unknown',
  ]);

  const maskEmailHint = (email: string): string => {
    const clean = String(email || '').trim().toLowerCase();
    const at = clean.indexOf('@');
    if (at <= 0) return 'none';
    const local = clean.slice(0, at);
    const domain = clean.slice(at + 1);
    return `${local.slice(0, 2)}***@${domain}`;
  };

  const maskUid = (uid?: string): string => {
    const clean = String(uid || '').trim();
    if (!clean) return 'none';
    return clean.length <= 8 ? `${clean.slice(0, 2)}***` : `${clean.slice(0, 4)}...${clean.slice(-4)}`;
  };

  const logAdminAuthDiagnostic = (payload: {
    source: 'client' | 'server';
    stage: string;
    code?: string;
    email?: string;
    uid?: string;
    emailVerified?: boolean;
    role?: string;
  }) => {
    const safeCode = payload.code && /^[a-zA-Z0-9/_-]{1,64}$/.test(payload.code) ? payload.code : undefined;
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      source: payload.source,
      stage: payload.stage,
      ...(safeCode ? { code: safeCode } : {}),
      email: maskEmailHint(payload.email || ''),
      ...(payload.uid ? { uid: maskUid(payload.uid) } : {}),
      ...(typeof payload.emailVerified === 'boolean' ? { emailVerified: payload.emailVerified } : {}),
      ...(payload.role ? { role: payload.role } : {}),
    });
    const expectedStages = new Set([
      'session_verified_firebase',
      'firebase_signin_failed',
      'client_email_unverified',
      'email_unverified',
    ]);
    if (expectedStages.has(payload.stage)) {
      console.info('[AdminAuthDiagnostic]', line);
    } else {
      console.warn('[AdminAuthDiagnostic]', line);
    }
  };

  app.post('/api/admin/auth/precheck', (req, res) => {
    const clientIp = getRequestClientIp(req);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, email);
    if (rate.limited) {
      logAdminAuthDiagnostic({ source: 'server', stage: 'rate_limited_precheck', email });
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      });
    }
    return res.json({ allowed: true });
  });

  app.post('/api/admin/auth/failure', (req, res) => {
    const clientIp = getRequestClientIp(req);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const rawStage = String(req.body?.stage || '').trim();
    const stage = ALLOWED_CLIENT_AUTH_STAGES.has(rawStage) ? rawStage : 'client_unknown';
    const code = String(req.body?.code || '').trim();
    logAdminAuthDiagnostic({ source: 'client', stage, code, email });

    const result = recordAdminAuthFailure(clientIp, email);
    if (result.limited) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      });
    }
    return res.status(401).json({ error: 'Invalid email address or password.' });
  });

  app.post('/api/admin/auth/session', async (req, res) => {
    const clientIp = getRequestClientIp(req);
    const emailHint = String(req.body?.email || '').trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, emailHint);
    if (rate.limited) {
      logAdminAuthDiagnostic({ source: 'server', stage: 'rate_limited_session', email: emailHint });
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      });
    }

    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1].trim()) {
      logAdminAuthDiagnostic({ source: 'server', stage: 'missing_bearer_token', email: emailHint });
      recordAdminAuthFailure(clientIp, emailHint);
      return res.status(401).json({ error: 'Invalid email address or password.' });
    }

    const token = match[1].trim();
    if (isAdminBearerTokenRevoked(token)) {
      logAdminAuthDiagnostic({ source: 'server', stage: 'token_revoked', email: emailHint });
      recordAdminAuthFailure(clientIp, emailHint);
      return res.status(401).json({ error: 'Invalid email address or password.' });
    }

    if (isFirebaseTokenVerificationConfigured()) {
      let unavailable = false;
      const fbAdmin = await verifyFirebaseAdminToken(token, () => { unavailable = true; });
      if (unavailable) return res.status(503).json({ error: 'Firestore temporarily unavailable. Check quota before retrying.' });
      if (fbAdmin) {
        clearAdminAuthRateLimit(clientIp, fbAdmin.email || emailHint);
        logAdminAuthDiagnostic({
          source: 'server',
          stage: 'session_verified_firebase',
          email: fbAdmin.email || emailHint,
          uid: fbAdmin.uid,
          role: fbAdmin.role,
          emailVerified: true,
        });
        return res.json({
          authenticated: true,
          email: fbAdmin.email,
          role: fbAdmin.role,
        });
      }
    }

    // Fallback check only if local passcode mode is explicitly enabled
    if (allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()) {
      const local = verifyLocalAdminToken(token);
      if (local) {
        clearAdminAuthRateLimit(clientIp, emailHint);
        return res.json({
          authenticated: true,
          email: 'admin@local-preview',
          role: local.role,
        });
      }
    }

    logAdminAuthDiagnostic({
      source: 'server',
      stage: isFirebaseTokenVerificationConfigured() ? 'firebase_token_invalid' : 'firebase_not_configured',
      email: emailHint,
    });

    const failResult = recordAdminAuthFailure(clientIp, emailHint);
    if (failResult.limited) {
      res.setHeader('Retry-After', String(failResult.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      });
    }
    return res.status(401).json({ error: 'Invalid email address or password.' });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const clientIp = getRequestClientIp(req);
    const emailHint = String(req.body?.email || '').trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, emailHint);
    if (rate.limited) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      });
    }

    try {
      const { token } = verifyLocalAdminLogin(String(req.body?.passcode || ''));
      clearAdminAuthRateLimit(clientIp, emailHint);
      res.json({ token, role: 'super_admin' });
    } catch {
      const failResult = recordAdminAuthFailure(clientIp, emailHint);
      if (failResult.limited) {
        res.setHeader('Retry-After', String(failResult.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
        });
      }
      res.status(401).json({ error: 'Invalid email address or password.' });
    }
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) {
      revokeAdminBearerToken(match[1]);
    }
    res.json({ ok: true });
  });

  // Admin Protected Middleware (Strict Role Separation)
  // offer_admin is restricted ONLY to /api/admin/offers*, /api/admin/analytics,
  // /api/admin/settings (promotion settings), and scoped activity-logs writes.
  const OFFER_ADMIN_ACTIVITY_COLLECTIONS = new Set(['offers', 'promotion_settings']);

  const requireAdminRead = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  const requireAdminWrite = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (admin.role === 'analyst') {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  const requireCoreAdminRead = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (admin.role === 'offer_admin') {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  const requireCoreAdminWrite = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (admin.role === 'analyst' || admin.role === 'offer_admin') {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  app.post('/api/admin/media', requireCoreAdminWrite, uploadAdminImage);

  // One authenticated round trip per workspace refresh. Match individual route scopes.
  app.get('/api/admin/workspace', requireAdminRead, async (req, res) => {
    try {
      const actor = (req as Request & { admin: AuthenticatedAdmin }).admin;
      await initializePersistenceStore();
      const common = {
        offers: { offers: await getAdminAllOffers(), dubaiDate: getDubaiDateIso() },
        analytics: await getAdminAnalyticsDashboard(),
        promoSettings: { settings: await getPromotionSettings() },
      };
      if (actor.role === 'offer_admin') return res.json(common);
      const store = readLocalStore();
      const settings = await getWebsiteSettings();
      const conversations = [...(store.supportConversations || [])].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
      const scratch = await getScratchAdminOverview().catch(() => null);
      return res.json({
        ...common, scratch,
        mediaEnabled: actor.role === 'super_admin' && uploadsConfigured(),
        bookings: await getAdminBookingsAndCustomers(),
        support: await getAdminSupportInquiries(),
        packages: { packages: await getEffectivePackages() },
        siteSettings: { settings },
        notifications: await getAdminNotifications(),
        revenue: await getAdminRevenueReport(),
        reviews: await getAdminCustomerReviews(),
        gallery: { gallery: [...store.galleryItems].sort((a,b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)) },
        payments: { payments: [...store.paymentRecords].sort((a,b) => b.createdAt.localeCompare(a.createdAt)) },
        logs: { logs: [...store.activityLogs].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,200) },
        supportConvs: {
          conversations, supportOnline: settings.supportOnline !== false,
          totalUnreadCount: conversations.reduce((n,c) => n + (Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0)), 0),
        },
        dbStatus: { storageMode, firebaseConnected: storageMode === 'firestore', lastHydratedAt },
      });
    } catch {
      return res.status(503).json({ error: 'Workspace temporarily unavailable. Check Firestore usage and refresh.' });
    }
  });

  app.get('/api/admin/offers', requireAdminRead, async (_req, res) => {
    try {
      const offers = await getAdminAllOffers();
      res.json({ offers, dubaiDate: getDubaiDateIso() });
    } catch (err) {
      res.status(500).json({ error: sanitizeServerErrorMessage(err, 'Unable to load offers.') });
    }
  });

  app.post('/api/admin/offers', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const offer = await upsertOfferRecord(req.body || {}, undefined, admin?.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/offers/:id', requireAdminWrite, async (req, res) => {
    try {
      const offer = await upsertOfferRecord(req.body || {}, req.params.id);
      res.json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/offers/:id/status', requireAdminWrite, async (req, res) => {
    try {
      const offer = await updateOfferStatusRecord(req.params.id, req.body?.status);
      res.json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/admin/offers/:id/duplicate', requireAdminWrite, async (req, res) => {
    try {
      const offer = await duplicateOfferRecord(req.params.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.delete('/api/admin/offers/:id', requireAdminWrite, async (req, res) => {
    try {
      await deleteOfferRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/analytics', requireAdminRead, async (_req, res) => {
    try {
      const dashboard = await getAdminAnalyticsDashboard();
      res.json(dashboard);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  // Promotion Visibility & Featured Offer Settings
  app.get('/api/admin/settings', requireAdminRead, async (_req, res) => {
    try {
      const settings = await getPromotionSettings();
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/settings', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updatePromotionSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  // Admin Testimonials CRUD
  app.get('/api/admin/testimonials', requireCoreAdminRead, async (_req, res) => {
    try {
      const testimonials = await getAdminAllTestimonials();
      res.json({ testimonials });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/admin/testimonials', requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const testimonial = await upsertTestimonialRecord(req.body || {}, undefined, admin?.id);
      res.status(201).json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/testimonials/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const testimonial = await upsertTestimonialRecord(req.body || {}, req.params.id);
      res.json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/testimonials/:id/publish', requireCoreAdminWrite, async (req, res) => {
    try {
      const testimonial = await toggleTestimonialPublishedRecord(
        req.params.id,
        Boolean(req.body?.isPublished)
      );
      res.json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.delete('/api/admin/testimonials/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteTestimonialRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  // ============================================================================
  // Scratch & Win Public & Admin API Endpoints
  // ============================================================================

  app.get('/api/scratch/state', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.query?.visitorKey);
      const state = await getScratchPublicState(visitorKey);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json(state);
    } catch (err) {
      sendScratchJsonError(res, req, '/api/scratch/state', err, 500);
    }
  });

  app.post('/api/scratch/reveal', async (req, res) => {
    try {
      const body = safeGetBody(req);
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const state = await revealScratchReward(visitorKey);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.status(201).json(state);
    } catch (err) {
      sendScratchJsonError(res, req, '/api/scratch/reveal', err, 500);
    }
  });

  app.post('/api/scratch/validate', async (req, res) => {
    try {
      const body = safeGetBody(req);
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const result = await validateOfferSelection({ ...body, packageId: String(body.packageId || ''), visitorKey });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json(result);
    } catch (err) {
      sendScratchJsonError(res, req, '/api/scratch/validate', err, 400);
    }
  });

  app.post('/api/scratch/redeem', (_req, res) => {
    res.status(409).json({ error: 'Redeem your coupon by submitting a booking.', code: 'booking_required' });
  });

  app.get('/api/admin/scratch', requireCoreAdminRead, async (req, res) => {
    try {
      const overview = await getScratchAdminOverview();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json(overview);
    } catch (err) {
      sendScratchJsonError(res, req, '/api/admin/scratch', err, 500);
    }
  });

  app.put('/api/admin/scratch/settings', requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updateScratchSettings(safeGetBody(req), admin?.id);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ settings });
    } catch (err) {
      sendScratchJsonError(res, req, '/api/admin/scratch/settings', err, 400);
    }
  });

  app.post('/api/admin/scratch/rewards', requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const reward = await upsertScratchReward(safeGetBody(req), undefined, admin?.id);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.status(201).json({ reward });
    } catch (err) {
      sendScratchJsonError(res, req, '/api/admin/scratch/rewards', err, 400);
    }
  });

  app.put('/api/admin/scratch/rewards/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const reward = await upsertScratchReward(safeGetBody(req), req.params.id);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ reward });
    } catch (err) {
      sendScratchJsonError(res, req, '/api/admin/scratch/rewards/:id', err, 400);
    }
  });

  app.delete('/api/admin/scratch/rewards/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteScratchReward(req.params.id);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ ok: true });
    } catch (err) {
      sendScratchJsonError(res, req, '/api/admin/scratch/rewards/:id', err, 400);
    }
  });

  // ============================================================================
  // Bookings, Customers & Support Inquiries Endpoints
  // ============================================================================

  app.post('/api/bookings', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const result = await createServerBooking({ ...(req.body || {}), visitorKey });
      res.status(201).json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/support-inquiries', async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await createSupportInquiry(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/reviews', async (_req, res) => {
    try {
      const data = await getPublicApprovedReviews();
      res.json(data);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/reviews', async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await submitPublicCustomerReview(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/bookings', requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminBookingsAndCustomers();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/bookings/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const booking = await updateAdminBooking(req.params.id, req.body || {});
      res.json({ booking });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/support', requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminSupportInquiries();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/support/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const inquiry = await updateAdminSupportInquiry(req.params.id, req.body || {});
      res.json({ inquiry });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/reviews', requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminCustomerReviews();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/admin/reviews/import', requireCoreAdminWrite, async (req, res) => {
    try {
      const result = await importAdminCustomerReviews(req.body || {});
      res.status(201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/reviews/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const review = await updateAdminCustomerReview(req.params.id, req.body || {});
      res.json({ review });
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.delete('/api/admin/reviews/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteAdminCustomerReview(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  // ============================================================================
  // Live Storefront State, Packages Pricing, Site Settings, Alerts & Reports
  // ============================================================================

  app.get('/api/site/state', async (_req, res) => {
    try {
      const [packageOverrides, siteSettings, promotionSettings] = await Promise.all([
        getPackageOverridesList(),
        getWebsiteSettings(),
        getPromotionSettings(),
      ]);
      res.json({
        packageOverrides,
        siteSettings,
        promotionSettings,
        realtimeSource: 'sse',
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/packages', requireCoreAdminRead, async (_req, res) => {
    try {
      const [packages, overrides] = await Promise.all([
        getEffectivePackages(),
        getPackageOverridesList(),
      ]);
      res.json({ packages, overrides });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/packages/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const result = await upsertPackageOverrideRecord(req.params.id, req.body || {});
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/site-settings', requireCoreAdminRead, async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/site-settings', requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updateWebsiteSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/notifications', requireCoreAdminRead, async (_req, res) => {
    try {
      const result = await getAdminNotifications();
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/notifications/read-all', requireCoreAdminWrite, async (_req, res) => {
    try {
      await markAllNotificationsRead();
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/notifications/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const notification = await markNotificationRead(
        req.params.id,
        req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true
      );
      res.json({ notification });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/reports/revenue', requireCoreAdminRead, async (_req, res) => {
    try {
      const report = await getAdminRevenueReport();
      res.json(report);
    } catch (err) {
      res.status(500).json({ error: sanitizeServerErrorMessage(err, 'Unable to load revenue report.') });
    }
  });

  const handleDatabaseStatus = async (_req: Request, res: Response) => {
    const activeFirestore = storageMode === 'firestore' && Boolean(firestoreAdminInstance);
    res.json({
      storageMode,
      firebaseConnected: activeFirestore,
      cloudSyncConfigured: activeFirestore,
      sessionVerificationEnabled: isFirebaseTokenVerificationConfigured(),
      lastHydratedAt,
      lastInitSummary,
    });
  };
  app.get('/api/admin/database/status', requireCoreAdminRead, handleDatabaseStatus);

  app.post('/api/admin/database/sync-defaults', requireCoreAdminWrite, async (_req, res) => {
    try {
      const createdCount = await withStoreLock(async () => {
        const store = readLocalStore();
        const defaults = buildDefaultStore();
        let created = 0;

        if (store.offers.length === 0 && defaults.offers.length > 0) {
          store.offers = defaults.offers;
          created += defaults.offers.length;
        }
        if (store.scratchRewards.length === 0 && defaults.scratchRewards.length > 0) {
          store.scratchRewards = defaults.scratchRewards;
          created += defaults.scratchRewards.length;
        }
        if (store.galleryItems.length === 0 && defaults.galleryItems.length > 0) {
          store.galleryItems = defaults.galleryItems;
          created += defaults.galleryItems.length;
        }

        if (created > 0) {
          writeLocalStore(store);
          broadcastOffersUpdated();
        }
        return created;
      });
      res.json({
        ok: true,
        createdCount,
        alreadyInitialized: createdCount === 0,
        storageMode,
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({
        error: sanitizeServerErrorMessage(err, 'Unable to sync default records.'),
      });
    }
  });

  app.get('/api/gallery', (_req, res) => {
    const items = [...readLocalStore().galleryItems]
      .filter((g) => g.isPublished !== false)
      .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
    res.json({ gallery: items });
  });

  app.get('/api/admin/gallery', requireCoreAdminRead, (_req, res) => {
    const items = [...readLocalStore().galleryItems].sort(
      (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
    );
    res.json({ gallery: items });
  });

  app.post('/api/admin/gallery', requireCoreAdminWrite, async (req, res) => {
    try {
      const body = req.body || {};
      const item = await withStoreLock(async () => {
        const store = readLocalStore();
        const id = String(body.id || `gal_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`).trim();
        const nowIso = new Date().toISOString();
        const record: ManagedGalleryAsset = {
          id,
          src: String(body.src || '').trim(),
          fallbackGradient: 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)',
          alt: String(body.alt || '').trim().slice(0, 240),
          title: String(body.caption || body.alt || 'Desert Photo').trim().slice(0, 240),
          caption: String(body.caption || '').trim().slice(0, 280),
          category: (body.category || 'landscapes') as ManagedGalleryAsset['category'],
          aspect: 'landscape',
          sortOrder: Math.max(1, Number(body.sortOrder) || 100),
          isPublished: body.isPublished !== false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        if (!isValidSafeAssetOrHttpUrl(record.src)) {
          throw new Error('Gallery image URL must be a valid https://, http://, or / path.');
        }
        const idx = store.galleryItems.findIndex((g) => g.id === id);
        if (idx === -1) store.galleryItems.unshift(record);
        else store.galleryItems[idx] = { ...store.galleryItems[idx], ...record };
        writeLocalStore(store);
        broadcastOffersUpdated();
        return record;
      });
      res.status(201).json({ item });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.delete('/api/admin/gallery/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      await withStoreLock(async () => {
        const store = readLocalStore();
        store.galleryItems = store.galleryItems.filter((g) => g.id !== req.params.id);
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/payments', requireCoreAdminRead, (_req, res) => {
    const payments = [...readLocalStore().paymentRecords].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ payments });
  });

  app.get('/api/admin/activity-logs', requireCoreAdminRead, (_req, res) => {
    const logs = [...readLocalStore().activityLogs].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ logs: logs.slice(0, 200) });
  });

  app.post('/api/admin/activity-logs', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const body = req.body || {};
      const targetCollection = String(body.targetCollection || 'system').slice(0, 80);
      if (admin?.role === 'offer_admin' && !OFFER_ADMIN_ACTIVITY_COLLECTIONS.has(targetCollection)) {
        return res.status(403).json({ error: 'You do not have permission to log activity for this resource.' });
      }
      const log: AdminActivityLog = {
        id: `log_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        actorUid: admin?.id || 'admin',
        actorEmail: admin?.email || 'admin',
        action: String(body.action || 'admin_action').slice(0, 80),
        targetCollection,
        targetId: body.targetId ? String(body.targetId).slice(0, 128) : null,
        summary: String(body.summary || '').slice(0, 500),
        createdAt: new Date().toISOString(),
      };
      await withStoreLock(async () => {
        const store = readLocalStore();
        store.activityLogs.unshift(log);
        store.activityLogs = store.activityLogs.slice(0, 500);
        writeLocalStore(store);
      });
      res.status(201).json({ log });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  // ============================================================================
  // Real-Time Customer Support Live Chat & Admin Inbox Endpoints
  // ============================================================================

  const SUPPORT_FIRST_MESSAGE_AUTO_ACK =
    "Thanks for reaching out! We've received your message. Our team will reply as soon as possible.";
  const VALID_LIVE_CHAT_STATUSES: SupportChatStatus[] = ['open', 'pending', 'resolved'];

  const getCallerVisitorKey = (req: Request): string => {
    const cookies = parseCookies(req.headers.cookie);
    const explicit = sanitizeVisitorKey(req.body?.visitorKey ?? req.query?.visitorKey);
    const cookieKey = sanitizeVisitorKey(cookies['ddst_vid']);
    return explicit || cookieKey || '';
  };

  const toConversationHeader = (conv: LocalSupportConversation): SupportConversationRecord => {
    const { messages: _msgs, ...header } = conv;
    return header;
  };

  app.get('/api/support-status', async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      res.json({ supportOnline: settings.supportOnline !== false });
    } catch {
      res.json({ supportOnline: true });
    }
  });

  app.post('/api/support-conversations/start', async (req, res) => {
    try {
      const body = req.body || {};
      const customerName = String(body.customerName || '').trim().slice(0, 120);
      const customerEmail = String(body.customerEmail || '').trim().slice(0, 160);
      const requestedId = String(body.conversationId || '').trim().slice(0, 120);
      const ownerUid = body.ownerUid ? String(body.ownerUid).trim().slice(0, 128) : null;

      if (customerName.length < 2) {
        return res.status(400).json({ error: 'Please enter your full name.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(customerEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }

      const visitorKey =
        sanitizeVisitorKey(body.visitorKey) || resolveVisitorKey(req, res, body.visitorKey);
      const secureSuffix = isSecureRequest(req) ? '; Secure' : '';
      res.setHeader(
        'Set-Cookie',
        `ddst_vid=${encodeURIComponent(visitorKey)}; Path=/; Max-Age=31536000; SameSite=Lax${secureSuffix}`
      );

      const settings = await getWebsiteSettings();
      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const nowIso = new Date().toISOString();

        let existing: LocalSupportConversation | undefined;
        if (requestedId) {
          const candidate = store.supportConversations.find((c) => c.id === requestedId);
          if (candidate && candidate.visitorKey === visitorKey) {
            existing = candidate;
          }
        }

        if (existing) {
          existing.customerName = customerName;
          existing.customerEmail = customerEmail;
          if (ownerUid && !existing.ownerUid) existing.ownerUid = ownerUid;
          existing.updatedAt = nowIso;
          writeLocalStore(store);
          broadcastOffersUpdated();
          return { conversation: existing, messages: existing.messages || [] };
        }

        const newId = `conv_${crypto.randomBytes(14).toString('hex')}`;
        const created: LocalSupportConversation = {
          id: newId,
          ownerUid,
          visitorKey,
          customerName,
          customerEmail,
          topic: 'Support',
          status: 'open',
          lastMessageText: '',
          lastSender: 'customer',
          unreadByAdmin: false,
          unreadCount: 0,
          ackSent: false,
          customerTypingAt: null,
          agentTypingAt: null,
          customerLastSeenAt: nowIso,
          adminLastSeenAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [],
        };

        store.supportConversations.unshift(created);
        store.supportConversations = store.supportConversations.slice(0, 500);
        writeLocalStore(store);
        broadcastOffersUpdated();
        return { conversation: created, messages: created.messages };
      });

      res.status(201).json({
        conversation: toConversationHeader(result.conversation),
        messages: result.messages,
        visitorKey,
        supportOnline: settings.supportOnline !== false,
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/support-conversations/:id', async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const settings = await getWebsiteSettings();
      const store = readLocalStore();
      const conv = store.supportConversations.find((c) => c.id === req.params.id);
      if (!conv) {
        return res.status(404).json({ error: 'Support conversation not found.' });
      }
      if (!callerKey || conv.visitorKey !== callerKey) {
        return res.status(403).json({ error: 'Private conversation access denied.' });
      }
      res.json({
        conversation: toConversationHeader(conv),
        messages: conv.messages || [],
        supportOnline: settings.supportOnline !== false,
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/support-conversations/:id/messages', async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const text = String(req.body?.text || '').trim().slice(0, 2000);
      if (!text) {
        return res.status(400).json({ error: 'Please enter a message.' });
      }

      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error('Private conversation access denied.'), { statusCode: 403 });
        }

        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const msgId = `msg_${nowMs}_${crypto.randomBytes(3).toString('hex')}`;
        const customerMsg: SupportMessage = {
          id: msgId,
          conversationId: conv.id,
          sender: 'customer',
          text,
          timestamp: nowIso,
          status: 'delivered',
          deliveredAt: nowIso,
        };
        conv.messages = [...(conv.messages || []), customerMsg];
        conv.customerTypingAt = null;
        conv.unreadByAdmin = true;
        conv.unreadCount = Math.max(0, Number(conv.unreadCount) || 0) + 1;
        conv.status = conv.status === 'resolved' ? 'open' : (conv.status || 'open');
        if (!['open', 'pending', 'resolved'].includes(String(conv.status))) {
          conv.status = 'open';
        }
        conv.lastMessageText = text;
        conv.lastSender = 'customer';
        conv.updatedAt = nowIso;

        let autoAckSent = false;
        let autoAckMsg: SupportMessage | null = null;
        if (!conv.ackSent) {
          conv.ackSent = true;
          autoAckSent = true;
          const ackIso = new Date(nowMs + 10).toISOString();
          autoAckMsg = {
            id: `msg_${nowMs + 10}_ack`,
            conversationId: conv.id,
            sender: 'agent',
            text: SUPPORT_FIRST_MESSAGE_AUTO_ACK,
            timestamp: ackIso,
            status: 'delivered',
            deliveredAt: ackIso,
            isAutoAck: true,
          };
          conv.messages.push(autoAckMsg);
        }

        appendLocalNotification(store, {
          type: 'support',
          title: `New live message from ${conv.customerName}`,
          message: `${conv.customerEmail}: "${text.slice(0, 140)}"`,
          relatedId: conv.id,
        });

        writeLocalStore(store);
        broadcastOffersUpdated();
        return { conversation: conv, customerMsg, autoAckMsg, messages: conv.messages, autoAckSent };
      });

      res.status(201).json({
        conversation: toConversationHeader(result.conversation),
        messages: result.messages,
        autoAckSent: result.autoAckSent,
      });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/support-conversations/:id/typing', async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const isTyping = Boolean(req.body?.isTyping);
      await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error('Private conversation access denied.'), { statusCode: 403 });
        }
        conv.customerTypingAt = isTyping ? new Date().toISOString() : null;
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/support-conversations/:id/seen', async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const updated = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error('Private conversation access denied.'), { statusCode: 403 });
        }
        const nowIso = new Date().toISOString();
        let changed = false;
        conv.messages = (conv.messages || []).map((m) => {
          if (m.sender === 'agent' && m.status !== 'seen') {
            changed = true;
            return { ...m, status: 'seen', seenAt: nowIso };
          }
          return m;
        });
        conv.customerLastSeenAt = nowIso;
        if (changed) {
          writeLocalStore(store);
          broadcastOffersUpdated();
        }
        return { conversation: toConversationHeader(conv), messages: conv.messages };
      });
      res.json(updated);
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.get('/api/admin/support-conversations', requireCoreAdminRead, async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      const store = readLocalStore();
      const conversations = [...(store.supportConversations || [])].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      const totalUnreadCount = conversations.reduce(
        (sum, c) => sum + (Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0)),
        0
      );
      res.json({
        conversations,
        supportOnline: settings.supportOnline !== false,
        totalUnreadCount,
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/admin/support-conversations/:id/reply', requireCoreAdminWrite, async (req, res) => {
    try {
      const text = String(req.body?.text || '').trim().slice(0, 2000);
      if (!text) {
        return res.status(400).json({ error: 'Reply text cannot be empty.' });
      }
      const requestedStatus = String(req.body?.status || '').trim() as SupportChatStatus;
      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        const nowIso = new Date().toISOString();
        const msg: SupportMessage = {
          id: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          conversationId: conv.id,
          sender: 'agent',
          text,
          timestamp: nowIso,
          status: 'delivered',
          deliveredAt: nowIso,
        };
        conv.messages = [
          ...(conv.messages || []).map((m) =>
            m.sender === 'customer' && m.status !== 'seen'
              ? { ...m, status: 'seen' as const, seenAt: nowIso }
              : m
          ),
          msg,
        ];
        conv.unreadByAdmin = false;
        conv.unreadCount = 0;
        conv.agentTypingAt = null;
        conv.adminLastSeenAt = nowIso;
        conv.lastMessageText = text;
        conv.lastSender = 'agent';
        conv.status = VALID_LIVE_CHAT_STATUSES.includes(requestedStatus)
          ? requestedStatus
          : conv.status === 'resolved'
          ? 'open'
          : (conv.status || 'open');
        conv.updatedAt = nowIso;

        writeLocalStore(store);
        broadcastOffersUpdated();
        return conv;
      });

      res.status(201).json({ conversation: result, messages: result.messages });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.patch('/api/admin/support-conversations/:id', requireCoreAdminWrite, async (req, res) => {
    try {
      const rawStatus = req.body?.status ? String(req.body.status).trim() : '';
      const markSeen = Boolean(req.body?.markSeen);
      const updated = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        const nowIso = new Date().toISOString();
        if (VALID_LIVE_CHAT_STATUSES.includes(rawStatus as SupportChatStatus)) {
          conv.status = rawStatus as SupportChatStatus;
        }
        if (markSeen) {
          conv.unreadByAdmin = false;
          conv.unreadCount = 0;
          conv.adminLastSeenAt = nowIso;
          conv.messages = (conv.messages || []).map((m) =>
            m.sender === 'customer' && m.status !== 'seen'
              ? { ...m, status: 'seen' as const, seenAt: nowIso }
              : m
          );
        }
        conv.updatedAt = nowIso;
        writeLocalStore(store);
        broadcastOffersUpdated();
        return conv;
      });
      res.json({ conversation: updated, messages: updated.messages });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.post('/api/admin/support-conversations/:id/typing', requireCoreAdminWrite, async (req, res) => {
    try {
      const isTyping = Boolean(req.body?.isTyping);
      await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error('Support conversation not found.'), { statusCode: 404 });
        }
        conv.agentTypingAt = isTyping ? new Date().toISOString() : null;
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });

  app.put('/api/admin/support-status', requireCoreAdminWrite, async (req, res) => {
    try {
      const supportOnline = Boolean(req.body?.supportOnline);
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const next = await updateWebsiteSettings({ supportOnline }, admin?.id);
      res.json({ supportOnline: next.supportOnline !== false });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, 'Unable to complete the request.') });
    }
  });
}

// ============================================================================
// Bookings & Support CRM Implementation (Firebase + Local Store)
// ============================================================================

const VALID_BOOKING_STATUSES: BookingOrderStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

const VALID_PAYMENT_STATUSES: BookingPaymentStatus[] = [
  'unpaid',
  'deposit_paid',
  'paid',
  'refunded',
];

const VALID_PAYMENT_METHODS: BookingPaymentMethod[] = [
  'pay_on_pickup',
  'card',
  'bank_transfer',
  'cash',
];

const VALID_SUPPORT_STATUSES: SupportInquiryStatus[] = ['new', 'read', 'in_progress', 'resolved'];

class InquiryApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const inquiryIpRateMap = new Map<string, number[]>();
const reviewIpRateMap = new Map<string, number[]>();

function getRequestClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const first = Array.isArray(xff) ? xff[0] : typeof xff === 'string' ? xff.split(',')[0] : '';
  return (first || req.ip || req.socket?.remoteAddress || 'unknown').trim().slice(0, 80);
}

function checkSlidingIpRateLimit(
  bucket: Map<string, number[]>,
  ip: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const prev = (bucket.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    bucket.set(ip, prev);
    return false;
  }
  prev.push(now);
  bucket.set(ip, prev);
  if (bucket.size > 2000) {
    const firstKey = bucket.keys().next().value;
    if (firstKey) bucket.delete(firstKey);
  }
  return true;
}

function generateInquiryReference(seedId?: string, createdAt?: string): string {
  const datePart = (createdAt ? createdAt.slice(0, 10) : getDubaiDateIso()).replace(/-/g, '').slice(2);
  const suffix = seedId
    ? seedId.replace(/-/g, '').slice(0, 6).toUpperCase()
    : crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INQ-${datePart}-${suffix}`;
}

function generateBookingReference(): string {
  const datePart = getDubaiDateIso().replace(/-/g, '').slice(2);
  const randPart = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `DXB-${datePart}-${randPart}`;
}

function assertBookingQuantities(adults: unknown = 1, children: unknown = 0, older: unknown = 0, vehicle: unknown = false) {
  if (![adults, children, older].every(n => typeof n === 'number' && Number.isSafeInteger(n)) ||
      Number(adults) < 1 || Number(children) < 0 || Number(children) > 20 ||
      Number(older) < 0 || Number(older) > 20 || Number(adults) + Number(older) > 40 ||
      typeof vehicle !== 'boolean') throw new Error('Invalid guest count or vehicle selection.');
}

export async function createServerBooking(params: {
  packageId?: string;
  travelDate?: string;
  preferredTime?: string;
  adults?: number;
  smallChildren?: number;
  olderChildren?: number;
  privateVehicle?: boolean;
  addOnIds?: string[];
  pickupLocation?: string;
  pickupDetails?: string;
  specialRequests?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  couponCode?: string;
  offerId?: string | null;
  visitorKey?: string;
  whatsappDispatched?: boolean;
  bookingChannel?: 'direct_request' | 'whatsapp_inquiry';
  clientRequestId?: string;
}) {
  const visitorTimers = params.visitorKey ? await getOrCreateVisitorOfferTimers(params.visitorKey) : {};
  const visitorExpiries = timersToExpiryMap(visitorTimers);
  assertBookingQuantities(params.adults, params.smallChildren, params.olderChildren, params.privateVehicle);
  if (String(params.couponCode || '').length > 128) throw new Error('Invalid coupon code.');
  let scratchToRedeem: Parameters<typeof redeemScratchCouponInFirestore>[1] | null = null;
  return withStoreLock(async () => {
    const effectivePackages = await getEffectivePackages();
    const pkg = effectivePackages.find(
      (p) => p.id === params.packageId || p.slug === params.packageId
    );
    if (!pkg || pkg.isPublished === false) {
      throw new Error('Please choose a valid Dubai desert safari package.');
    }

    const customerName = String(params.customerName || '').trim().slice(0, 120);
    const customerPhone = String(params.customerPhone || '').trim().slice(0, 60);
    const customerEmail = String(params.customerEmail || '').trim().slice(0, 160);
    const pickupLocation = String(params.pickupLocation || '').trim().slice(0, 220);

    if (customerName.length < 2) {
      throw new Error('Guest full name is required (minimum 2 characters).');
    }
    if (!/^[+\d\s().-]+$/.test(customerPhone) || customerPhone.replace(/\D/g, '').length < 7 || customerPhone.replace(/\D/g, '').length > 16) {
      throw new Error('A valid WhatsApp or mobile phone number is required.');
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) throw new Error('Please provide a valid email address.');
    if (pickupLocation.length < 2) {
      throw new Error('Please provide your Dubai pickup hotel, residence, or landmark.');
    }

    const bookingChannel: 'direct_request' | 'whatsapp_inquiry' =
      params.bookingChannel === 'whatsapp_inquiry' || params.whatsappDispatched === true
        ? 'whatsapp_inquiry'
        : 'direct_request';
    const whatsappDispatched = false;
    const clientRequestId = String(params.clientRequestId || '')
      .trim()
      .slice(0, 100);

    const travelDate = String(params.travelDate || '');
    const travelDateMs = Date.parse(travelDate + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate) || !Number.isFinite(travelDateMs) ||
        new Date(travelDateMs).toISOString().slice(0, 10) !== travelDate || travelDate < getDubaiDateIso()) {
      throw new Error('Please select a valid future travel date.');
    }
    // Legacy olderChildren (>5 yrs) are merged into regular paying guests (adults)
    const legacyOlder = Math.min(20, Math.max(0, Math.floor(Number(params.olderChildren) || 0)));
    const adults = Math.min(
      40,
      Math.max(1, Math.floor(Number(params.adults) || 1)) + legacyOlder
    );
    const smallChildren = Math.min(20, Math.max(0, Math.floor(Number(params.smallChildren) || 0)));
    const olderChildren = 0;
    const children = smallChildren;
    const childrenAges = Array.from({ length: smallChildren }, () => 3);

    const privateVehicle = Boolean(params.privateVehicle);
    const requestedAddOns = Array.isArray(params.addOnIds) ? params.addOnIds.map(String) : [];
    const validAddOnMap = new Map(pkg.addOns.filter((a) => !(a.id === 'private-transfer' && ((privateVehicle && pkg.privateVehiclePrice) || pkg.pricingModel === 'per_vehicle'))).map((a) => [a.id, a]));
    const normalizedAddOnIds = Array.from(new Set(requestedAddOns)).filter((id) => validAddOnMap.has(id));
    const selectedAddOns: BookingAddOnItem[] = normalizedAddOnIds.map((id) => {
      const item = validAddOnMap.get(id)!;
      return { id: item.id, name: item.name, priceAed: item.priceAed };
    });

    const cleanCoupon = String(params.couponCode || '').trim().toUpperCase();
    if (clientRequestId) {
      const existingLocal = readLocalStore().bookings.find(
        (b) => b.clientRequestId && b.clientRequestId === clientRequestId
      );
      if (existingLocal) {
        // A guessed or reused client id must never disclose another visitor's booking.
        if (existingLocal.visitorKey !== params.visitorKey ||
            existingLocal.customerPhone !== customerPhone || existingLocal.customerEmail !== customerEmail ||
            existingLocal.packageId !== pkg.id || existingLocal.travelDate !== travelDate) {
          throw new Error('Booking request ID is already in use. Please start a new request.');
        }
        return { booking: existingLocal, deduplicated: true };
      }
    }

    const allOffers = await fetchAllOffersFromDataSource();
    const liveOffers = allOffers.filter((o) =>
      isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
    );

    const scratchMatch = cleanCoupon
      ? await resolveScratchCouponMatch(cleanCoupon, params.visitorKey)
      : { offer: null, claim: null, reward: null, errorReason: null };

    if (cleanCoupon && scratchMatch.errorReason) {
      throw new Error(scratchMatch.errorReason);
    }

    const effectiveOffers = scratchMatch.offer ? [scratchMatch.offer, ...liveOffers] : liveOffers;

    const pricing = calculateBookingPrice({
      pkg,
      childPricingDefaults: await getWebsiteSettings(),
      adults,
      children,
      childrenAges,
      privateVehicle,
      addOnIds: normalizedAddOnIds,
      offers: effectiveOffers,
      selectedOfferId: scratchMatch.offer?.id || params.offerId || null,
      couponCode: cleanCoupon,
      referenceDateIso: travelDate,
      visitorExpiries,
    });

    if (pricing.guestLimitError) {
      throw new Error(pricing.guestLimitError);
    }

    if (cleanCoupon && (pricing.couponStatus !== 'applied' || pricing.promotionalSavingsAed <= 0)) {
      throw new Error(`Coupon "${cleanCoupon}" is expired, inactive, or not valid for this booking.`);
    }

    if (params.offerId && !cleanCoupon && params.offerId !== pricing.appliedOfferId) {
      throw new Error('Offer is no longer available. Please refresh your booking.');
    }
    const bookingReference = generateBookingReference();
    const shouldRedeemOffer = Boolean(pricing.appliedOfferId && pricing.promotionalSavingsAed > 0);

    const nowIso = new Date().toISOString();
    const originalGrossAed = pricing.originalTotalAed + pricing.addOnsTotalAed;
    const store = readLocalStore();
    const record: BookingRecord = {
      id: crypto.randomUUID(),
      bookingReference,
      packageId: pkg.id,
      packageName: pkg.name,
      travelDate,
      preferredTime: String(params.preferredTime || pkg.pickupTiming || '').slice(0, 120),
      adults,
      smallChildren,
      olderChildren,
      privateVehicle: pricing.isFixedPackage ? true : privateVehicle,
      vehiclesCount: pricing.vehiclesCount,
      selectedAddOns,
      pickupLocation,
      pickupDetails: String(params.pickupDetails || '').trim().slice(0, 240),
      specialRequests: String(params.specialRequests || '').trim().slice(0, 800),
      customerName,
      customerPhone,
      customerEmail,
      originalAmountAed: originalGrossAed,
      addOnsTotalAed: pricing.addOnsTotalAed,
      unitAdultSaleAed: pricing.unitAdultSaleAed,
      isFixedPackage: pricing.isFixedPackage,
      packageDiscountAed: pricing.packageDiscountAed,
      promoDiscountAed: pricing.promotionalSavingsAed,
      finalAmountAed: pricing.finalTotalAed,
      appliedOfferId: pricing.appliedOfferId,
      appliedOfferTitle: pricing.appliedOfferTitle,
      couponCode: pricing.appliedCouponCode || (cleanCoupon || null),
      scratchClaimId: pricing.appliedOfferId?.startsWith('scratch:') ? scratchMatch.claim?.id || null : null,
      bookingStatus: 'pending',
      paymentStatus: 'unpaid',
      paymentMethod: 'pay_on_pickup',
      bookingChannel,
      clientRequestId: clientRequestId || null,
      visitorKey: params.visitorKey || null,
      adminNotes: '',
      whatsappDispatched,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    if (shouldRedeemOffer && pricing.appliedOfferId) {
      if (pricing.appliedOfferId.startsWith('scratch:')) {
        if (!scratchMatch.claim || !scratchMatch.reward || !params.visitorKey) {
          throw new Error('A valid scratch reward claim is required.');
        }
        scratchToRedeem = {
          rewardId: scratchMatch.reward.id, claimId: scratchMatch.claim.id,
          visitorKey: params.visitorKey, expectedRewardDiscountAed: scratchMatch.reward.discountAed,
          couponCode: scratchMatch.claim.uniqueCode, bookingReference,
          customerIdentifier: normalizeCustomerPhoneKey(customerPhone) || customerEmail.toLowerCase(),
          customerEmail: customerEmail || null, packageId: pkg.id, travelDate,
          adults, children, originalAmountAed: pricing.baselineTotalAed + pricing.addOnsTotalAed,
          discountAmountAed: pricing.promotionalSavingsAed, finalAmountAed: pricing.finalTotalAed,
        };
      } else {
        applyBookingOffer(store, pricing.appliedOfferId, record, pricing.baselineTotalAed + pricing.addOnsTotalAed, visitorExpiries);
      }
    }
    store.bookings.unshift(record);
    store.paymentRecords.unshift({
      id: `pay_${record.id}`,
      bookingId: record.id,
      bookingReference: record.bookingReference,
      customerName: record.customerName,
      customerEmail: record.customerEmail,
      amountAed: record.finalAmountAed,
      discountAed: record.packageDiscountAed + record.promoDiscountAed,
      paymentMethod: record.paymentMethod,
      paymentStatus: record.paymentStatus,
      recordedBy: 'system',
      paidAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    appendLocalNotification(store, {
      type: 'booking',
      title: `New ${bookingChannel === 'whatsapp_inquiry' ? 'WhatsApp' : 'Direct'} booking ${bookingReference}`,
      message: `${customerName} booked ${pkg.name} for ${travelDate} (AED ${pricing.finalTotalAed.toLocaleString('en-US')}).`,
      relatedId: record.id,
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { booking: record, pricing };
  }, async (tx, result) => {
    if (scratchToRedeem && !('deduplicated' in result)) {
      await redeemScratchCouponInFirestore(requireScratchFirestoreDb(), scratchToRedeem, tx);
    }
  });
}

function normalizeCustomerPhoneKey(rawPhone: string): string {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  // Normalize UAE local mobile numbers (e.g. 0501234567 -> 971501234567)
  if (digits.length === 10 && digits.startsWith('05')) {
    digits = `971${digits.slice(1)}`;
  }
  return digits.length >= 6 ? digits : '';
}

function normalizeCustomerEmailKey(rawEmail: string): string {
  const clean = String(rawEmail || '').trim().toLowerCase();
  return clean && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) ? clean : '';
}

export function aggregateCustomersFromBookings(bookings: BookingRecord[]): CustomerSummaryRecord[] {
  const byKey = new Map<string, CustomerSummaryRecord>();
  const phoneToKey = new Map<string, string>();
  const emailToKey = new Map<string, string>();

  // Process oldest -> newest so canonical profile key stays stable as new bookings arrive
  const chronological = [...bookings].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const b of chronological) {
    const phoneKey = normalizeCustomerPhoneKey(b.customerPhone);
    const emailKey = normalizeCustomerEmailKey(b.customerEmail);

    const existingKey =
      (phoneKey && phoneToKey.get(phoneKey)) ||
      (emailKey && emailToKey.get(emailKey)) ||
      null;

    // Never falsely merge two unrelated guests who happen to share a name with no phone/email
    const key =
      existingKey ||
      (phoneKey
        ? `tel:${phoneKey}`
        : emailKey
        ? `mail:${emailKey}`
        : `booking:${b.id}`);

    if (phoneKey && !phoneToKey.has(phoneKey)) phoneToKey.set(phoneKey, key);
    if (emailKey && !emailToKey.has(emailKey)) emailToKey.set(emailKey, key);

    const isCancelled = b.bookingStatus === 'cancelled';
    const isConfirmedOrDone = b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed';
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, {
        key,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        customerEmail: b.customerEmail,
        bookingsCount: 1,
        confirmedBookingsCount: isConfirmedOrDone ? 1 : 0,
        totalSpentAed: isCancelled ? 0 : b.finalAmountAed,
        totalSavedAed: isCancelled ? 0 : b.packageDiscountAed + b.promoDiscountAed,
        lastTourDate: b.travelDate,
        lastBookedAt: b.createdAt,
        bookingReferences: [b.bookingReference],
      });
    } else {
      existing.bookingsCount += 1;
      if (isConfirmedOrDone) existing.confirmedBookingsCount += 1;
      if (!isCancelled) {
        existing.totalSpentAed += b.finalAmountAed;
        existing.totalSavedAed += b.packageDiscountAed + b.promoDiscountAed;
      }
      if (b.travelDate > existing.lastTourDate) existing.lastTourDate = b.travelDate;
      if (b.createdAt > existing.lastBookedAt) {
        existing.lastBookedAt = b.createdAt;
        if (b.customerName) existing.customerName = b.customerName;
      }
      if (!existing.customerEmail && b.customerEmail) existing.customerEmail = b.customerEmail;
      if (!existing.customerPhone && b.customerPhone) existing.customerPhone = b.customerPhone;
      if (!existing.bookingReferences.includes(b.bookingReference)) {
        existing.bookingReferences.push(b.bookingReference);
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => b.lastBookedAt.localeCompare(a.lastBookedAt));
}


export async function getAdminBookingsAndCustomers() {
  let bookings: BookingRecord[] = [];

  bookings = [...readLocalStore().bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const customers = aggregateCustomersFromBookings(bookings);
  const nonCancelled = bookings.filter((b) => b.bookingStatus !== 'cancelled');
  const paidOrders = bookings.filter((b) => b.paymentStatus === 'paid');

  return {
    bookings,
    customers,
    stats: {
      totalBookings: bookings.length,
      pendingBookings: bookings.filter((b) => b.bookingStatus === 'pending').length,
      confirmedBookings: bookings.filter((b) => b.bookingStatus === 'confirmed').length,
      completedBookings: bookings.filter((b) => b.bookingStatus === 'completed').length,
      cancelledBookings: bookings.filter((b) => b.bookingStatus === 'cancelled').length,
      grossRevenueAed: nonCancelled.reduce((sum, b) => sum + b.finalAmountAed, 0),
      collectedRevenueAed: paidOrders.reduce((sum, b) => sum + b.finalAmountAed, 0),
      totalCouponDiscountsAed: nonCancelled.reduce((sum, b) => sum + b.promoDiscountAed, 0),
      uniqueCustomers: customers.length,
    },
    dubaiDate: getDubaiDateIso(),
  };
}

export async function updateAdminBooking(
  id: string,
  patch: {
    bookingStatus?: BookingOrderStatus;
    paymentStatus?: BookingPaymentStatus;
    paymentMethod?: BookingPaymentMethod;
    adminNotes?: string;
  }
): Promise<BookingRecord> {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('Booking ID is required.');

  const updates: Record<string, unknown> = {};
  if (patch.bookingStatus !== undefined) {
    if (!VALID_BOOKING_STATUSES.includes(patch.bookingStatus)) {
      throw new Error('Invalid booking status.');
    }
    updates.booking_status = patch.bookingStatus;
  }
  if (patch.paymentStatus !== undefined) {
    if (!VALID_PAYMENT_STATUSES.includes(patch.paymentStatus)) {
      throw new Error('Invalid payment status.');
    }
    updates.payment_status = patch.paymentStatus;
  }
  if (patch.paymentMethod !== undefined) {
    if (!VALID_PAYMENT_METHODS.includes(patch.paymentMethod)) {
      throw new Error('Invalid payment method.');
    }
    updates.payment_method = patch.paymentMethod;
  }
  if (patch.adminNotes !== undefined) {
    updates.admin_notes = String(patch.adminNotes).slice(0, 1000);
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.bookings.findIndex((b) => b.id === cleanId);
    if (idx === -1) throw new Error('Booking record not found.');
    const current = store.bookings[idx];
    const next: BookingRecord = {
      ...current,
      bookingStatus: patch.bookingStatus ?? current.bookingStatus,
      paymentStatus: patch.paymentStatus ?? current.paymentStatus,
      paymentMethod: patch.paymentMethod ?? current.paymentMethod,
      adminNotes: patch.adminNotes !== undefined ? String(patch.adminNotes).slice(0, 1000) : current.adminNotes,
      updatedAt: new Date().toISOString(),
    };
    store.bookings[idx] = next;
    const payId = `pay_${next.id}`;
    const pIdx = store.paymentRecords.findIndex((p) => p.id === payId || p.bookingId === next.id);
    const payEntry: PaymentRecord = {
      id: payId,
      bookingId: next.id,
      bookingReference: next.bookingReference,
      customerName: next.customerName,
      customerEmail: next.customerEmail,
      amountAed: next.finalAmountAed,
      discountAed: (next.packageDiscountAed || 0) + (next.promoDiscountAed || 0),
      paymentMethod: next.paymentMethod,
      paymentStatus: next.paymentStatus,
      recordedBy: 'admin',
      paidAt:
        next.paymentStatus === 'paid' || next.paymentStatus === 'deposit_paid'
          ? new Date().toISOString()
          : null,
      createdAt: next.createdAt,
      updatedAt: next.updatedAt,
    };
    if (pIdx === -1) store.paymentRecords.unshift(payEntry);
    else store.paymentRecords[pIdx] = { ...store.paymentRecords[pIdx], ...payEntry };
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}

function formatDubaiDateTimeLabel(isoString: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dubai',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(isoString)) + ' GST'
    );
  } catch {
    return isoString;
  }
}

export async function createSupportInquiry(
  params: {
    source?: 'support' | 'contact';
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    topic?: string;
    message?: string;
    website?: string;
    honeypot?: string;
    formLoadedAt?: number;
    clientRequestId?: string;
  },
  clientIp = ''
): Promise<{ inquiry: SupportInquiryRecord; duplicatePrevented?: boolean }> {
  const honeypotValue = String(params.website ?? params.honeypot ?? '').trim();
  if (honeypotValue.length > 0) {
    throw new InquiryApiError('Submission rejected.', 400);
  }

  if (clientIp && !checkSlidingIpRateLimit(inquiryIpRateMap, clientIp, 15, 10 * 60 * 1000)) {
    throw new InquiryApiError('Too many inquiries submitted recently. Please wait a few minutes.', 429);
  }

  const source: 'support' | 'contact' = params.source === 'contact' ? 'contact' : 'support';

  if (
    source === 'contact' &&
    typeof params.formLoadedAt === 'number' &&
    Number.isFinite(params.formLoadedAt) &&
    Date.now() - params.formLoadedAt < 1200
  ) {
    throw new InquiryApiError('Please take a moment to complete your message before submitting.', 400);
  }

  const customerName = String(params.customerName || '').trim().slice(0, 120);
  const customerEmail = String(params.customerEmail || '').trim().slice(0, 160);
  const customerPhone = source === 'contact' ? '' : String(params.customerPhone || '').trim().slice(0, 60);
  const topic =
    source === 'contact'
      ? 'Contact Page Inquiry'
      : String(params.topic || 'General Inquiry').trim().slice(0, 160);
  const message = String(params.message || '').trim().slice(0, 4000);
  const clientRequestId =
    typeof params.clientRequestId === 'string' && params.clientRequestId.trim()
      ? params.clientRequestId.trim().slice(0, 100)
      : '';

  if (customerName.length < 2 || /<[^>]+>/.test(customerName)) {
    throw new InquiryApiError('Please enter your full name (at least 2 characters).', 400);
  }

  if (source === 'contact') {
    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
      throw new InquiryApiError('Please enter a valid email address.', 400);
    }
    if (message.length < 10) {
      throw new InquiryApiError('Please enter an inquiry message of at least 10 characters.', 400);
    }
    if (/<[^>]+>|https?:\/\/|www\./i.test(message) || /(.)\1{11,}/.test(message)) {
      throw new InquiryApiError('Links, HTML markup, or repetitive text are not permitted in inquiries.', 400);
    }
  } else if (message.length < 3) {
    throw new InquiryApiError('Please include a brief inquiry message.', 400);
  }

  const submittedHash = crypto
    .createHash('sha256')
    .update(
      `${source}|${customerEmail.toLowerCase()}|${message.replace(/\s+/g, ' ').trim().toLowerCase()}`
    )
    .digest('hex');

  const nowIso = new Date().toISOString();
  const dedupeWindowCutoffIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  return withStoreLock(async () => {
    const store = readLocalStore();
    if (clientRequestId) {
      const existingByReq = store.supportInquiries.find(
        (item) => (item as SupportInquiryRecord & { clientRequestId?: string }).clientRequestId === clientRequestId
      );
      if (existingByReq) {
        return { inquiry: existingByReq, duplicatePrevented: true };
      }
    }

    if (source === 'contact') {
      const recentDup = store.supportInquiries.find(
        (item) =>
          item.source === 'contact' &&
          item.customerEmail.trim().toLowerCase() === customerEmail.toLowerCase() &&
          item.message.replace(/\s+/g, ' ').trim().toLowerCase() ===
            message.replace(/\s+/g, ' ').trim().toLowerCase() &&
          item.createdAt >= dedupeWindowCutoffIso
      );
      if (recentDup) {
        const ref = recentDup.inquiryReference || generateInquiryReference(recentDup.id, recentDup.createdAt);
        throw new InquiryApiError(
          `This inquiry was already submitted (Reference: ${ref}). Our team has received your message.`,
          409
        );
      }
    }

    const inquiryReference = generateInquiryReference();
    const record: SupportInquiryRecord & { clientRequestId?: string; submittedHash?: string } = {
      id: crypto.randomUUID(),
      inquiryReference,
      source,
      customerName,
      customerEmail,
      customerPhone,
      topic,
      message,
      status: 'new',
      adminReply: '',
      createdAt: nowIso,
      updatedAt: nowIso,
      ...(clientRequestId ? { clientRequestId } : {}),
      submittedHash,
    };
    store.supportInquiries.unshift(record);
    appendLocalNotification(store, {
      type: 'support',
      title: `${inquiryReference} · ${customerName}${customerEmail ? ` (${customerEmail})` : ''}`,
      message: `Inquiry ID: ${inquiryReference} | Customer: ${customerName} | Email: ${customerEmail || '—'} | Submitted: ${formatDubaiDateTimeLabel(nowIso)}\n${message}`,
      relatedId: record.id,
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { inquiry: record };
  });
}

export async function getAdminSupportInquiries() {
  let inquiries: SupportInquiryRecord[] = [];

  inquiries = [...readLocalStore().supportInquiries]
    .map((item) => ({
      ...item,
      inquiryReference: item.inquiryReference || generateInquiryReference(item.id, item.createdAt),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    inquiries,
    newCount: inquiries.filter((i) => i.status === 'new').length,
  };
}

export async function updateAdminSupportInquiry(
  id: string,
  patch: { status?: SupportInquiryStatus; adminReply?: string }
): Promise<SupportInquiryRecord> {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('Inquiry ID is required.');

  const updates: Record<string, unknown> = {};
  if (patch.status !== undefined) {
    if (!VALID_SUPPORT_STATUSES.includes(patch.status)) {
      throw new Error('Invalid inquiry status.');
    }
    updates.status = patch.status;
  }
  if (patch.adminReply !== undefined) {
    updates.admin_reply = String(patch.adminReply).slice(0, 2000);
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.supportInquiries.findIndex((i) => i.id === cleanId);
    if (idx === -1) throw new Error('Inquiry record not found.');
    const current = store.supportInquiries[idx];
    const next: SupportInquiryRecord = {
      ...current,
      inquiryReference:
        current.inquiryReference || generateInquiryReference(current.id, current.createdAt),
      status: patch.status ?? current.status,
      adminReply:
        patch.adminReply !== undefined
          ? String(patch.adminReply).slice(0, 2000)
          : current.adminReply,
      updatedAt: new Date().toISOString(),
    };
    store.supportInquiries[idx] = next;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}

// ============================================================================
// Customer Reviews Moderation, Import & Public Read (Firebase + Local Store)
// ============================================================================

const VALID_REVIEW_SOURCES: CustomerReviewSource[] = ['company', 'google'];
const VALID_REVIEW_STATUSES: CustomerReviewStatus[] = ['pending', 'approved', 'rejected'];
const MAX_FEATURED_REVIEWS = 5;

function normalizeLocalReview(r: CustomerReview): CustomerReview {
  return {
    ...r,
    source: VALID_REVIEW_SOURCES.includes(r.source) ? r.source : 'company',
    status: VALID_REVIEW_STATUSES.includes(r.status) ? r.status : 'approved',
    isFeatured: Boolean(r.isFeatured),
    submittedAt: r.submittedAt || r.createdAt,
  };
}

function sortReviewsBySubmittedDesc(reviews: CustomerReview[]): CustomerReview[] {
  return [...reviews].sort((a, b) => {
    const tA = Date.parse(a.submittedAt || a.createdAt) || 0;
    const tB = Date.parse(b.submittedAt || b.createdAt) || 0;
    return tB - tA;
  });
}

function computeServerReviewStats(reviews: CustomerReview[]): ReviewStats {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let companyCount = 0;
  let googleCount = 0;
  let featuredCount = 0;
  for (const r of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    counts[clamped] += 1;
    sum += clamped;
    if (r.source === 'google') googleCount += 1;
    else companyCount += 1;
    if (r.isFeatured) featuredCount += 1;
  }
  const totalCount = reviews.length;
  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;
  return {
    totalCount,
    companyCount,
    googleCount,
    featuredCount,
    averageRating,
    counts,
  };
}

function isValidReviewPhotoUrl(src?: string | null): boolean {
  if (!src) return true;
  const trimmed = String(src).trim();
  if (!trimmed) return true;
  return isValidSafeAssetOrHttpUrl(trimmed);
}

async function verifyBookingReferenceInLedger(ref: string | undefined): Promise<boolean> {
  if (!ref) return false;
  const clean = ref.trim().toUpperCase();
  if (!clean) return false;
  const store = readLocalStore();
  if (store.bookings.some((b) => b.bookingReference.toUpperCase() === clean)) {
    return true;
  }
  return /^(DXB|DDST)-[A-Z0-9-]{4,}$/.test(clean);
}

function toPublicReview(review: CustomerReview & { clientRequestId?: string }): CustomerReview {
  const { bookingReference: _privateRef, clientRequestId: _privateReqId, ...publicFields } = review;
  return publicFields;
}

export async function getPublicApprovedReviews() {
  const approved: CustomerReview[] = readLocalStore()
    .reviews.map(normalizeLocalReview)
    .filter((r) => r.status === 'approved')
    .map(toPublicReview);

  const sorted = sortReviewsBySubmittedDesc(approved);
  const featuredExplicit = sorted.filter((r) => r.isFeatured).slice(0, MAX_FEATURED_REVIEWS);
  const featuredReviews =
    featuredExplicit.length > 0 ? featuredExplicit : sorted.slice(0, MAX_FEATURED_REVIEWS);

  return {
    reviews: sorted,
    featuredReviews,
    companyReviews: sorted.filter((r) => r.source === 'company'),
    googleReviews: sorted.filter((r) => r.source === 'google'),
    stats: computeServerReviewStats(sorted),
  };
}

export async function submitPublicCustomerReview(
  params: {
    customerName?: string;
    customerLocation?: string;
    rating?: number;
    reviewText?: string;
    bookingReference?: string;
    packageId?: string;
    packageName?: string;
    travelDate?: string;
    travelerType?: string;
    photoUrl?: string;
    website?: string;
    honeypot?: string;
    formLoadedAt?: number;
    clientRequestId?: string;
  },
  clientIp = ''
): Promise<{
  ok: true;
  status: 'pending';
  review: CustomerReview;
  isVerifiedBooking: boolean;
  duplicatePrevented?: boolean;
}> {
  const honeypotVal = String(params.website ?? params.honeypot ?? '').trim();
  if (honeypotVal.length > 0) {
    throw new InquiryApiError('Submission blocked.', 400);
  }

  if (clientIp && !checkSlidingIpRateLimit(reviewIpRateMap, clientIp, 8, 10 * 60 * 1000)) {
    throw new InquiryApiError('Too many reviews submitted recently. Please wait before trying again.', 429);
  }

  if (
    typeof params.formLoadedAt === 'number' &&
    Number.isFinite(params.formLoadedAt) &&
    Date.now() - params.formLoadedAt < 1200
  ) {
    throw new InquiryApiError('Please take a moment before submitting your review.', 400);
  }

  const customerName = String(params.customerName || '').trim().slice(0, 120);
  const customerLocation = String(params.customerLocation || '').trim().slice(0, 120);
  const reviewText = String(params.reviewText || '').trim().slice(0, 1200);
  const rating = Math.round(Number(params.rating));
  const bookingReference = String(params.bookingReference || '').trim().toUpperCase().slice(0, 40) || undefined;
  const packageId = String(params.packageId || '').trim().slice(0, 120) || undefined;
  const packageName = String(params.packageName || '').trim().slice(0, 160) || undefined;
  const travelDate = String(params.travelDate || '').trim().slice(0, 40) || undefined;
  const travelerType = String(params.travelerType || '').trim().slice(0, 60) || undefined;
  const photoUrl = String(params.photoUrl || '').trim() || undefined;
  const clientRequestId =
    typeof params.clientRequestId === 'string' && params.clientRequestId.trim()
      ? params.clientRequestId.trim().slice(0, 100)
      : undefined;

  if (customerName.length < 2 || customerName.length > 80 || /<[^>]+>/.test(customerName)) {
    throw new InquiryApiError('Please enter your name (2–80 characters).', 400);
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new InquiryApiError('Please select a star rating from 1 to 5.', 400);
  }
  if (reviewText.length < 15 || reviewText.length > 1200) {
    throw new InquiryApiError('Please write a review between 15 and 1,200 characters.', 400);
  }
  if (/https?:\/\/|www\.|<[^>]+>/i.test(reviewText) || /(.)\1{11,}/.test(reviewText)) {
    throw new InquiryApiError('Links and HTML tags are not permitted inside customer reviews.', 400);
  }
  if (photoUrl && !isValidReviewPhotoUrl(photoUrl)) {
    throw new InquiryApiError('File uploads and Base64 images are not supported.', 400);
  }

  const isVerifiedBooking = await verifyBookingReferenceInLedger(bookingReference);
  const nowIso = new Date().toISOString();

  return withStoreLock(async () => {
    const store = readLocalStore();
    if (clientRequestId) {
      const existing = store.reviews.find(
        (r) => (r as CustomerReview & { clientRequestId?: string }).clientRequestId === clientRequestId
      );
      if (existing) {
        return {
          ok: true,
          status: 'pending',
          review: toPublicReview(existing),
          isVerifiedBooking: existing.isVerifiedBooking,
          duplicatePrevented: true,
        };
      }
    }

    const dupContent = store.reviews.find(
      (r) =>
        r.customerName.trim().toLowerCase() === customerName.toLowerCase() &&
        r.reviewText.trim().toLowerCase() === reviewText.toLowerCase() &&
        Date.now() - Date.parse(r.createdAt) < 15 * 60 * 1000
    );
    if (dupContent) {
      throw new InquiryApiError('You have already submitted this review.', 409);
    }

    const record: CustomerReview & { clientRequestId?: string } = {
      id: crypto.randomUUID(),
      customerName,
      customerLocation: customerLocation || undefined,
      source: 'company',
      status: 'pending',
      isFeatured: false,
      rating,
      reviewText,
      bookingReference,
      packageId,
      packageName,
      travelDate,
      travelerType,
      photoUrl,
      isVerifiedBooking,
      importedByAdmin: false,
      submittedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...(clientRequestId ? { clientRequestId } : {}),
    };
    store.reviews.unshift(record);
    appendLocalNotification(store, {
      type: 'review',
      title: `New review pending approval · ${customerName} (${rating}/5)`,
      message: `${reviewText.slice(0, 260)}`,
      relatedId: record.id,
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return {
      ok: true,
      status: 'pending',
      review: toPublicReview(record),
      isVerifiedBooking,
    };
  });
}

export async function getAdminCustomerReviews() {
  let reviews: CustomerReview[] = [];

  reviews = sortReviewsBySubmittedDesc(readLocalStore().reviews.map(normalizeLocalReview));

  return {
    reviews,
    counts: {
      total: reviews.length,
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      rejected: reviews.filter((r) => r.status === 'rejected').length,
      featured: reviews.filter((r) => r.status === 'approved' && r.isFeatured).length,
      company: reviews.filter((r) => r.source === 'company').length,
      google: reviews.filter((r) => r.source === 'google').length,
    },
  };
}

function parseGenuineOriginalDate(raw: unknown): string {
  const str = String(raw || '').trim();
  if (!str) {
    throw new InquiryApiError(
      'Original submission date (submittedAt) is required when importing genuine historical reviews.',
      400
    );
  }
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T12:00:00.000Z` : str;
  const parsed = Date.parse(normalized);
  if (!Number.isFinite(parsed)) {
    throw new InquiryApiError(`Invalid original submission date: "${str}". Use YYYY-MM-DD or ISO format.`, 400);
  }
  if (parsed > Date.now() + 24 * 60 * 60 * 1000) {
    throw new InquiryApiError('Original submission date cannot be in the future.', 400);
  }
  return new Date(parsed).toISOString();
}

export async function importAdminCustomerReviews(payload: {
  review?: Record<string, unknown>;
  reviews?: Array<Record<string, unknown>>;
}): Promise<{ imported: CustomerReview[]; count: number }> {
  const rawList = Array.isArray(payload.reviews)
    ? payload.reviews
    : payload.review && typeof payload.review === 'object'
    ? [payload.review]
    : [];

  if (rawList.length === 0) {
    throw new InquiryApiError('Provide at least one customer review to import.', 400);
  }
  if (rawList.length > 50) {
    throw new InquiryApiError('You can import up to 50 reviews per batch.', 400);
  }

  const normalizedBatch: Array<Omit<CustomerReview, 'id' | 'createdAt' | 'updatedAt'>> = [];
  for (const item of rawList) {
    const customerName = String(item.customerName || '').trim().slice(0, 120);
    const customerLocation = String(item.customerLocation || '').trim().slice(0, 120);
    const sourceRaw = String(item.source || '').trim().toLowerCase();
    const source: CustomerReviewSource = sourceRaw === 'google' ? 'google' : 'company';
    if (sourceRaw !== 'company' && sourceRaw !== 'google') {
      throw new InquiryApiError('Review source must be explicitly set to "company" or "google".', 400);
    }
    const rating = Math.round(Number(item.rating));
    const reviewText = String(item.reviewText || '').trim().slice(0, 1200);
    if (customerName.length < 2 || /<[^>]+>/.test(customerName)) {
      throw new InquiryApiError('Each imported review requires a genuine customer name (min 2 chars).', 400);
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new InquiryApiError(`Invalid rating for "${customerName}". Rating must be 1–5.`, 400);
    }
    if (reviewText.length < 10 || /<[^>]+>/.test(reviewText)) {
      throw new InquiryApiError(`Feedback for "${customerName}" must be at least 10 characters without HTML.`, 400);
    }
    const submittedAt = parseGenuineOriginalDate(item.submittedAt);
    normalizedBatch.push({
      customerName,
      customerLocation: customerLocation || undefined,
      source,
      status: 'approved',
      isFeatured: Boolean(item.isFeatured),
      rating,
      reviewText,
      bookingReference: String(item.bookingReference || '').trim().toUpperCase() || undefined,
      packageId: String(item.packageId || '').trim() || undefined,
      packageName: String(item.packageName || '').trim() || undefined,
      travelDate: String(item.travelDate || '').trim() || undefined,
      travelerType: String(item.travelerType || '').trim() || undefined,
      photoUrl: undefined,
      isVerifiedBooking: Boolean(item.isVerifiedBooking),
      importedByAdmin: true,
      submittedAt,
    });
  }

  const incomingFeaturedCount = normalizedBatch.filter((r) => r.isFeatured).length;
  const existingOverview = await getAdminCustomerReviews();
  const currentFeaturedCount = existingOverview.counts.featured;
  if (currentFeaturedCount + incomingFeaturedCount > MAX_FEATURED_REVIEWS) {
    throw new InquiryApiError(
      `Only ${MAX_FEATURED_REVIEWS} reviews can be featured at once (${currentFeaturedCount} currently active).`,
      400
    );
  }

  const nowIso = new Date().toISOString();
  return withStoreLock(async () => {
    const store = readLocalStore();
    const imported: CustomerReview[] = normalizedBatch.map((r) => ({
      ...r,
      id: crypto.randomUUID(),
      createdAt: nowIso,
      updatedAt: nowIso,
    }));
    store.reviews = sortReviewsBySubmittedDesc([...imported, ...store.reviews.map(normalizeLocalReview)]);
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { imported, count: imported.length };
  });
}

export async function updateAdminCustomerReview(
  id: string,
  patch: {
    status?: CustomerReviewStatus;
    isFeatured?: boolean;
    source?: CustomerReviewSource;
    customerName?: string;
    customerLocation?: string;
    rating?: number;
    reviewText?: string;
    submittedAt?: string;
    isVerifiedBooking?: boolean;
  }
): Promise<CustomerReview> {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new InquiryApiError('Review ID is required.', 400);

  const overview = await getAdminCustomerReviews();
  const current = overview.reviews.find((r) => r.id === cleanId);
  if (!current) throw new InquiryApiError('Review record not found.', 404);

  const nextStatus = patch.status ?? current.status;
  if (!VALID_REVIEW_STATUSES.includes(nextStatus)) {
    throw new InquiryApiError('Invalid review status.', 400);
  }
  const nextSource = patch.source ?? current.source;
  if (!VALID_REVIEW_SOURCES.includes(nextSource)) {
    throw new InquiryApiError('Review source must be company or google.', 400);
  }
  let nextFeatured =
    typeof patch.isFeatured === 'boolean' ? patch.isFeatured : current.isFeatured;
  if (nextStatus !== 'approved') {
    nextFeatured = false;
  }

  if (nextFeatured && nextStatus === 'approved') {
    const otherFeatured = overview.reviews.filter(
      (r) => r.id !== cleanId && r.status === 'approved' && r.isFeatured
    ).length;
    if (otherFeatured >= MAX_FEATURED_REVIEWS) {
      throw new InquiryApiError(
        `Maximum of ${MAX_FEATURED_REVIEWS} featured reviews is already selected. Unfeature one first.`,
        400
      );
    }
  }

  const nextName =
    patch.customerName !== undefined
      ? String(patch.customerName).trim().slice(0, 120)
      : current.customerName;
  if (nextName.length < 2 || /<[^>]+>/.test(nextName)) {
    throw new InquiryApiError('Customer name must be at least 2 characters.', 400);
  }

  const nextLocation =
    patch.customerLocation !== undefined
      ? String(patch.customerLocation).trim().slice(0, 120)
      : current.customerLocation || '';

  const nextRating =
    patch.rating !== undefined ? Math.round(Number(patch.rating)) : current.rating;
  if (!Number.isFinite(nextRating) || nextRating < 1 || nextRating > 5) {
    throw new InquiryApiError('Rating must be between 1 and 5.', 400);
  }

  const nextText =
    patch.reviewText !== undefined
      ? String(patch.reviewText).trim().slice(0, 1200)
      : current.reviewText;
  if (nextText.length < 10 || /<[^>]+>/.test(nextText)) {
    throw new InquiryApiError('Review text must be at least 10 characters without HTML.', 400);
  }

  const nextSubmittedAt =
    patch.submittedAt !== undefined
      ? parseGenuineOriginalDate(patch.submittedAt)
      : current.submittedAt;

  const nextVerified =
    typeof patch.isVerifiedBooking === 'boolean'
      ? patch.isVerifiedBooking
      : current.isVerifiedBooking;

  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.reviews.findIndex((r) => r.id === cleanId);
    if (idx === -1) throw new InquiryApiError('Review record not found.', 404);
    const updated: CustomerReview = {
      ...normalizeLocalReview(store.reviews[idx]),
      status: nextStatus,
      isFeatured: nextFeatured,
      source: nextSource,
      customerName: nextName,
      customerLocation: nextLocation || undefined,
      rating: nextRating,
      reviewText: nextText,
      submittedAt: nextSubmittedAt,
      isVerifiedBooking: nextVerified,
      updatedAt: new Date().toISOString(),
    };
    store.reviews[idx] = updated;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return updated;
  });
}

export async function deleteAdminCustomerReview(id: string): Promise<void> {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('Review ID is required.');

  await withStoreLock(async () => {
    const store = readLocalStore();
    store.reviews = store.reviews.filter((r) => r.id !== cleanId);
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}

// ============================================================================
// Packages Rate Overrides, Website Settings, Notifications & Revenue Reports
// ============================================================================

const VALID_AVAILABILITIES = ['Daily', 'Morning Only', 'Seasonal', 'Limited'] as const;

function defaultWebsiteSettings(): SiteSettings {
  return {
    id: 'default',
    ...CONTACT_CONFIG,
    logoUrl: '',
    announcementEnabled: Boolean(BUSINESS_CONFIG.announcementEnabled),
    announcementText: BUSINESS_CONFIG.announcementText || '',
    announcementLink: BUSINESS_CONFIG.announcementLink || '/packages',
    heroEyebrow: '',
    heroHeadlineLine1: '',
    heroHeadlineLine2: '',
    heroSupporting: '',
    childMinAge: BUSINESS_CONFIG.childPricing?.childMinAge ?? 1,
    childFreeMaxAge: BUSINESS_CONFIG.childPricing?.childFreeMaxAge ?? 5,
    childMaxAge: BUSINESS_CONFIG.childPricing?.childMaxAge ?? 5,
    childDiscountPercentage: 0,
    googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || '',
    supportOnline: true,
  };
}

function appendLocalNotification(
  store: LocalOffersStore,
  input: {
    type: AdminNotificationType;
    title: string;
    message: string;
    relatedId?: string | null;
  }
) {
  const rec: AdminNotificationRecord = {
    id: crypto.randomUUID(),
    type: input.type,
    title: input.title.slice(0, 160),
    message: input.message.slice(0, 2000),
    relatedId: input.relatedId || null,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(rec);
  if (store.notifications.length > 300) {
    store.notifications = store.notifications.slice(0, 300);
  }
}

export async function getPackageOverridesList(): Promise<PackageOverrideRecord[]> {
  return readLocalStore().packageOverrides || [];
}

export async function getEffectivePackages(): Promise<
  Array<SafariPackage & { isPublished: boolean; sortOrder: number }>
> {
  const overrides = await getPackageOverridesList();
  const base = SAFARI_PACKAGES.map((pkg, idx) => ({
    ...pkg,
    isPublished: true,
    sortOrder: (idx + 1) * 10,
  }));
  return applyPackageOverrides(base, overrides);
}

export async function upsertPackageOverrideRecord(
  packageId: string,
  patch: Record<string, unknown>
): Promise<{
  package: SafariPackage & { isPublished: boolean; sortOrder: number };
  override: PackageOverrideRecord;
}> {
  const cleanId = String(packageId || '').trim();
  const baseIdx = SAFARI_PACKAGES.findIndex((p) => p.id === cleanId);
  if (baseIdx === -1) {
    throw new Error('Safari package not found.');
  }
  const basePkg = SAFARI_PACKAGES[baseIdx];
  const existingOverrides = await getPackageOverridesList();
  const prev = existingOverrides.find((o) => o.id === cleanId);

  const adultPrice = Math.round(Number(patch.adultPrice ?? prev?.adultPrice ?? basePkg.adultPrice));
  if (!Number.isFinite(adultPrice) || adultPrice < 1 || adultPrice > 50000) {
    throw new Error('Base rate must be between AED 1 and AED 50,000.');
  }

  let sellingPrice: number | null = prev?.sellingPrice ?? basePkg.sellingPrice ?? null;
  if (patch.sellingPrice !== undefined) {
    if (patch.sellingPrice === null || patch.sellingPrice === '') {
      sellingPrice = null;
    } else {
      const parsedSale = Math.round(Number(patch.sellingPrice));
      if (!Number.isFinite(parsedSale) || parsedSale < 1 || parsedSale > adultPrice) {
        throw new Error('Sale rate must be between AED 1 and the base rate.');
      }
      sellingPrice = parsedSale;
    }
  }

  let privateVehiclePrice: number | null =
    prev?.privateVehiclePrice ?? basePkg.privateVehiclePrice ?? null;
  if (patch.privateVehiclePrice !== undefined) {
    if (
      patch.privateVehiclePrice === null ||
      patch.privateVehiclePrice === '' ||
      Number(patch.privateVehiclePrice) === 0
    ) {
      privateVehiclePrice = null;
    } else {
      const parsedPriv = Math.round(Number(patch.privateVehiclePrice));
      if (!Number.isFinite(parsedPriv) || parsedPriv < 50 || parsedPriv > 50000) {
        throw new Error('Private 4x4 price must be at least AED 50.');
      }
      privateVehiclePrice = parsedPriv;
    }
  }

  const rawAvail = String(patch.availability ?? prev?.availability ?? basePkg.availability);
  const availability = (
    VALID_AVAILABILITIES.includes(rawAvail as (typeof VALID_AVAILABILITIES)[number])
      ? rawAvail
      : basePkg.availability
  ) as PackageOverrideRecord['availability'];

  const featured =
    typeof patch.featured === 'boolean' ? patch.featured : (prev?.featured ?? basePkg.featured);
  const isPublished =
    typeof patch.isPublished === 'boolean' ? patch.isPublished : (prev?.isPublished ?? true);
  const sortOrder = Math.max(
    1,
    Math.min(10000, Math.round(Number(patch.sortOrder ?? prev?.sortOrder ?? (baseIdx + 1) * 10)))
  );

  const override: PackageOverrideRecord = {
    id: cleanId,
    adultPrice,
    sellingPrice,
    privateVehiclePrice,
    availability,
    featured,
    isPublished,
    sortOrder,
    updatedAt: new Date().toISOString(),
  };

  await withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.packageOverrides.findIndex((o) => o.id === cleanId);
    if (idx === -1) {
      store.packageOverrides.push(override);
    } else {
      store.packageOverrides[idx] = override;
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
  });

  const effective = await getEffectivePackages();
  const updatedPkg = effective.find((p) => p.id === cleanId)!;
  return { package: updatedPkg, override };
}

function mergeWebsiteSettings(partial: Partial<SiteSettings> | null | undefined): SiteSettings {
  const base = defaultWebsiteSettings();
  if (!partial || typeof partial !== 'object') return base;
  const whatsappNumber = partial.whatsappNumber
    ? getCleanWhatsAppNumber(String(partial.whatsappNumber))
    : base.whatsappNumber;
  return {
    ...base,
    ...partial,
    id: 'default',
    whatsappNumber: whatsappNumber || base.whatsappNumber,
    childFreeMaxAge: Math.min(
      12,
      Math.max(1, Math.round(Number(partial.childFreeMaxAge ?? base.childFreeMaxAge) || 5))
    ),
    childMaxAge: Math.min(
      12,
      Math.max(1, Math.round(Number(partial.childFreeMaxAge ?? base.childFreeMaxAge) || 5))
    ),
    childDiscountPercentage: 0,
    supportOnline: partial.supportOnline !== undefined ? Boolean(partial.supportOnline) : base.supportOnline,
  };
}

export async function getWebsiteSettings(): Promise<SiteSettings> {
  return mergeWebsiteSettings(readLocalStore().siteSettings);
}

export async function updateWebsiteSettings(
  patch: Record<string, unknown>,
  adminUserId?: string
): Promise<SiteSettings> {
  const current = await getWebsiteSettings();
  const next = mergeWebsiteSettings({
    ...current,
    brandName:
      typeof patch.brandName === 'string' && patch.brandName.trim()
        ? patch.brandName.trim().slice(0, 120)
        : current.brandName,
    businessName:
      typeof patch.businessName === 'string' && patch.businessName.trim()
        ? patch.businessName.trim().slice(0, 140)
        : current.businessName,
    tagline:
      typeof patch.tagline === 'string' ? patch.tagline.trim().slice(0, 200) : current.tagline,
    whatsappNumber:
      typeof patch.whatsappNumber === 'string' && patch.whatsappNumber.trim()
        ? getCleanWhatsAppNumber(patch.whatsappNumber.trim())
        : current.whatsappNumber,
    whatsappDisplay:
      typeof patch.whatsappDisplay === 'string' && patch.whatsappDisplay.trim()
        ? patch.whatsappDisplay.trim().slice(0, 40)
        : current.whatsappDisplay,
    whatsappDefaultMessage:
      typeof patch.whatsappDefaultMessage === 'string'
        ? patch.whatsappDefaultMessage.trim().slice(0, 300)
        : current.whatsappDefaultMessage,
    phoneNumber:
      typeof patch.phoneNumber === 'string' && patch.phoneNumber.trim()
        ? patch.phoneNumber.trim().slice(0, 40)
        : current.phoneNumber,
    phoneDisplay:
      typeof patch.phoneDisplay === 'string' && patch.phoneDisplay.trim()
        ? patch.phoneDisplay.trim().slice(0, 40)
        : current.phoneDisplay,
    businessEmail:
      typeof patch.businessEmail === 'string' && patch.businessEmail.trim()
        ? patch.businessEmail.trim().slice(0, 140)
        : current.businessEmail,
    operatingHours:
      typeof patch.operatingHours === 'string' && patch.operatingHours.trim()
        ? patch.operatingHours.trim().slice(0, 120)
        : current.operatingHours,
    locationLabel:
      typeof patch.locationLabel === 'string' && patch.locationLabel.trim()
        ? patch.locationLabel.trim().slice(0, 160)
        : current.locationLabel,
    businessAddress:
      typeof patch.businessAddress === 'string' && patch.businessAddress.trim()
        ? patch.businessAddress.trim().slice(0, 220)
        : current.businessAddress,
    announcementEnabled:
      typeof patch.announcementEnabled === 'boolean'
        ? patch.announcementEnabled
        : current.announcementEnabled,
    announcementText:
      typeof patch.announcementText === 'string'
        ? patch.announcementText.trim().slice(0, 240)
        : current.announcementText,
    announcementLink:
      typeof patch.announcementLink === 'string' && isValidSafeAssetOrHttpUrl(patch.announcementLink)
        ? patch.announcementLink.trim().slice(0, 200) || '/packages'
        : current.announcementLink,
    heroEyebrow:
      typeof patch.heroEyebrow === 'string'
        ? patch.heroEyebrow.trim().slice(0, 100)
        : current.heroEyebrow,
    heroHeadlineLine1:
      typeof patch.heroHeadlineLine1 === 'string'
        ? patch.heroHeadlineLine1.trim().slice(0, 100)
        : current.heroHeadlineLine1,
    heroHeadlineLine2:
      typeof patch.heroHeadlineLine2 === 'string'
        ? patch.heroHeadlineLine2.trim().slice(0, 100)
        : current.heroHeadlineLine2,
    heroSupporting:
      typeof patch.heroSupporting === 'string'
        ? patch.heroSupporting.trim().slice(0, 320)
        : current.heroSupporting,
    childFreeMaxAge:
      patch.childFreeMaxAge !== undefined
        ? Math.min(12, Math.max(1, Math.round(Number(patch.childFreeMaxAge) || 5)))
        : current.childFreeMaxAge,
    googleReviewUrl:
      typeof patch.googleReviewUrl === 'string' && isValidSafeAssetOrHttpUrl(patch.googleReviewUrl)
        ? patch.googleReviewUrl.trim().slice(0, 300)
        : current.googleReviewUrl,
    supportOnline:
      typeof patch.supportOnline === 'boolean' ? patch.supportOnline : current.supportOnline,
  });

  return withStoreLock(async () => {
    const store = readLocalStore();
    store.siteSettings = next;
    appendLocalNotification(store, {
      type: 'system',
      title: 'Website settings updated',
      message: `Storefront contact, hero copy, and child age policy synced live.`,
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}

export async function getAdminNotifications(): Promise<{
  notifications: AdminNotificationRecord[];
  unreadCount: number;
}> {
  const store = readLocalStore();
  const list = [...(store.notifications || [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return {
    notifications: list.slice(0, 150),
    unreadCount: list.filter((n) => !n.isRead).length,
  };
}

export async function markNotificationRead(
  id: string,
  isRead: boolean
): Promise<AdminNotificationRecord> {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('Notification ID is required.');

  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.notifications.findIndex((n) => n.id === cleanId);
    if (idx === -1) throw new Error('Notification not found.');
    const next = { ...store.notifications[idx], isRead };
    store.notifications[idx] = next;
    writeLocalStore(store);
    return next;
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  await withStoreLock(async () => {
    const store = readLocalStore();
    store.notifications = store.notifications.map((n) => ({ ...n, isRead: true }));
    writeLocalStore(store);
  });
}

export async function getAdminRevenueReport(): Promise<RevenueReportSummary> {
  const { bookings } = await getAdminBookingsAndCustomers();
  const active = bookings.filter((b) => b.bookingStatus !== 'cancelled');
  const cancelled = bookings.filter((b) => b.bookingStatus === 'cancelled');

  const grossRevenueAed = active.reduce((s, b) => s + b.finalAmountAed, 0);
  const collectedRevenueAed = active
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((s, b) => s + b.finalAmountAed, 0);
  const refundedAmountAed = bookings
    .filter((b) => b.paymentStatus === 'refunded')
    .reduce((s, b) => s + b.finalAmountAed, 0);
  const pendingCollectionAed = active
    .filter((b) => b.paymentStatus === 'unpaid' || b.paymentStatus === 'deposit_paid')
    .reduce((s, b) => s + b.finalAmountAed, 0);

  const packageDiscountsAed = active.reduce((s, b) => s + b.packageDiscountAed, 0);
  const couponDiscountsAed = active.reduce((s, b) => s + b.promoDiscountAed, 0);

  const direct = active.filter((b) => b.bookingChannel === 'direct_request');
  const whatsapp = active.filter((b) => b.bookingChannel === 'whatsapp_inquiry');

  const byPaymentStatus = VALID_PAYMENT_STATUSES.map((status) => {
    const matching = bookings.filter((b) => b.paymentStatus === status);
    return {
      status,
      count: matching.length,
      amountAed: matching.reduce((s, b) => s + b.finalAmountAed, 0),
    };
  });

  const byPaymentMethod = VALID_PAYMENT_METHODS.map((method) => {
    const matching = active.filter((b) => b.paymentMethod === method);
    return {
      method,
      count: matching.length,
      amountAed: matching.reduce((s, b) => s + b.finalAmountAed, 0),
    };
  });

  const pkgMap = new Map<
    string,
    {
      packageId: string;
      packageName: string;
      bookingsCount: number;
      guestsCount: number;
      revenueAed: number;
      couponSavingsAed: number;
    }
  >();

  for (const b of active) {
    const prev = pkgMap.get(b.packageId);
    const guests = b.adults + (b.olderChildren || 0) + b.smallChildren;
    if (!prev) {
      pkgMap.set(b.packageId, {
        packageId: b.packageId,
        packageName: b.packageName,
        bookingsCount: 1,
        guestsCount: guests,
        revenueAed: b.finalAmountAed,
        couponSavingsAed: b.promoDiscountAed,
      });
    } else {
      prev.bookingsCount += 1;
      prev.guestsCount += guests;
      prev.revenueAed += b.finalAmountAed;
      prev.couponSavingsAed += b.promoDiscountAed;
    }
  }

  const dailyMap = new Map<string, { date: string; bookingsCount: number; revenueAed: number }>();
  for (const b of active) {
    const day = (b.createdAt || '').slice(0, 10) || b.travelDate;
    const prev = dailyMap.get(day);
    if (!prev) {
      dailyMap.set(day, { date: day, bookingsCount: 1, revenueAed: b.finalAmountAed });
    } else {
      prev.bookingsCount += 1;
      prev.revenueAed += b.finalAmountAed;
    }
  }

  return {
    totalBookings: bookings.length,
    activeBookings: active.length,
    cancelledBookings: cancelled.length,
    grossRevenueAed,
    collectedRevenueAed,
    pendingCollectionAed,
    refundedAmountAed,
    packageDiscountsAed,
    couponDiscountsAed,
    directBookingsCount: direct.length,
    directRevenueAed: direct.reduce((s, b) => s + b.finalAmountAed, 0),
    whatsappBookingsCount: whatsapp.length,
    whatsappRevenueAed: whatsapp.reduce((s, b) => s + b.finalAmountAed, 0),
    byPaymentStatus,
    byPaymentMethod,
    byPackage: Array.from(pkgMap.values()).sort((a, b) => b.revenueAed - a.revenueAed),
    dailyTrend: Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14),
  };
}



