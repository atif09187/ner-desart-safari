import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Request, Response, NextFunction } from 'express';
import { BUSINESS_CONFIG, getCleanWhatsAppNumber } from '../config/business.js';
import { CONTACT_CONFIG } from '../config/contact-config.ts';
import { SAFARI_PACKAGES, SHARED_ADD_ONS, SafariPackage, calculatePackagePricing } from '../config/package-data.ts';
import { CONFIGURED_OFFERS } from '../config/website-config.ts';
import { durationToMs, getDubaiDateIso, parseDubaiTimestampMs } from '../lib/dubai-time.ts';
import {
  calculateBookingPrice,
  diagnoseOfferEligibility,
  isOfferCurrentlyLiveInDubai,
} from '../utils/pricing-engine.ts';
import {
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
  PromotionSettings,
  RevenueReportSummary,
  ScratchAdminOverview,
  ScratchClaim,
  ScratchPublicState,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
  SupportInquiryRecord,
  SupportInquiryStatus,
  VisitorOfferTimerRecord,
} from '../types/offers.ts';
import type {
  CustomerReview,
  CustomerReviewSource,
  CustomerReviewStatus,
  ReviewStats,
  SiteSettings,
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
  adminCredential?: LocalAdminCredential | null;
}

interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  authMode: 'supabase' | 'local';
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

const STORE_FILE = path.resolve(process.cwd(), '.data', 'offers-store.json');
const UPLOAD_ROOT = path.resolve(process.cwd(), 'public', 'uploads', 'offer-banners');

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

function getSupabaseServerConfig(): { url: string; serviceRoleKey: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (
    !url ||
    !key ||
    url.includes('your-project-ref') ||
    key.includes('your-supabase-service-role-key')
  ) {
    return null;
  }
  return { url, serviceRoleKey: key };
}

let cachedSupabaseAdmin: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;
  if (!cachedSupabaseAdmin) {
    cachedSupabaseAdmin = createClient(cfg.url, cfg.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedSupabaseAdmin;
}

export function isSupabaseServerEnabled(): boolean {
  return Boolean(getSupabaseServerConfig());
}

// Mutex queue for atomic local file mutations
let storeQueue: Promise<unknown> = Promise.resolve();

function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeQueue.then(fn, fn);
  storeQueue = next.catch(() => undefined);
  return next;
}

// SSE subscribers for instant public website updates in local mode
const sseClients = new Set<Response>();

function broadcastOffersUpdated() {
  const payload = `event: offers_updated\ndata: ${JSON.stringify({ updatedAt: new Date().toISOString() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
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

function readLocalStore(): LocalOffersStore {
  if (!fs.existsSync(STORE_FILE)) {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    const initial: LocalOffersStore = {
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
      adminCredential: null,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalOffersStore>;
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
          : defaultPromotionSettings(),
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
          : defaultScratchSettings(),
      scratchRewards:
        Array.isArray(parsed.scratchRewards) && parsed.scratchRewards.length > 0
          ? parsed.scratchRewards
          : defaultScratchRewards(),
      scratchClaims: Array.isArray(parsed.scratchClaims) ? parsed.scratchClaims : [],
      scratchRedemptions: Array.isArray(parsed.scratchRedemptions) ? parsed.scratchRedemptions : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      supportInquiries: Array.isArray(parsed.supportInquiries) ? parsed.supportInquiries : [],
      packageOverrides: Array.isArray(parsed.packageOverrides) ? parsed.packageOverrides : [],
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object' ? parsed.siteSettings : {},
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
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
      adminCredential: null,
    };
  }
}

function writeLocalStore(store: LocalOffersStore) {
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
// Supabase / Local Dual Data Operations
// ============================================================================

interface SupabaseOfferRow {
  id: string;
  slug: string | null;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  discount_type: OfferDiscountType;
  discount_value: number;
  max_discount_aed: number | null;
  promo_unit_price_aed: number | null;
  target_package_id: string;
  target_package_slug: string;
  original_price_aed: number | null;
  discounted_price_aed: number | null;
  banner_image_url: string | null;
  cta_label: string;
  cta_url: string | null;
  display_positions: OfferDisplayPosition[];
  status: OfferStatus;
  priority: number;
  auto_apply: boolean;
  stackable: boolean;
  start_at: string | null;
  end_at: string | null;
  countdown_mode?: OfferCountdownMode | null;
  countdown_duration_value?: number | null;
  countdown_duration_unit?: OfferDurationUnit | null;
  timer_version?: number | null;
  max_total_uses: number | null;
  current_uses: number;
  per_customer_limit: number;
  created_at: string;
  updated_at: string;
  offer_eligibility_rules?: Array<{
    allowed_package_ids: string[];
    excluded_package_ids: string[];
    min_adults: number;
    min_guests: number;
    max_guests: number | null;
    min_booking_amount_aed: number;
    applicable_travel_days: number[];
    travel_date_start: string | null;
    travel_date_end: string | null;
    require_private_vehicle: boolean;
  }> | {
    allowed_package_ids: string[];
    excluded_package_ids: string[];
    min_adults: number;
    min_guests: number;
    max_guests: number | null;
    min_booking_amount_aed: number;
    applicable_travel_days: number[];
    travel_date_start: string | null;
    travel_date_end: string | null;
    require_private_vehicle: boolean;
  } | null;
  offer_coupons?: Array<{
    code: string;
    is_active: boolean;
  }> | null;
}

function mapSupabaseRowToDynamicOffer(row: SupabaseOfferRow): DynamicOffer {
  const ruleObj = Array.isArray(row.offer_eligibility_rules)
    ? row.offer_eligibility_rules[0]
    : row.offer_eligibility_rules;
  const activeCoupon = Array.isArray(row.offer_coupons)
    ? row.offer_coupons.find((c) => c.is_active) || row.offer_coupons[0]
    : undefined;

  return syncDynamicOfferFields({
    id: row.id,
    slug: row.slug || row.id,
    badge: row.badge || '',
    title: row.title,
    subtitle: row.subtitle || '',
    description: row.description || '',
    packageId: row.target_package_id || 'all',
    packageSlug: row.target_package_slug || '/packages',
    discountType: row.discount_type,
    discountValue: Number(row.discount_value) || 0,
    discountPercentage:
      row.discount_type === 'percentage' ? Number(row.discount_value) || 0 : 0,
    maxDiscountAed:
      row.max_discount_aed !== null ? Number(row.max_discount_aed) : null,
    promoUnitPriceAed:
      row.promo_unit_price_aed !== null ? Number(row.promo_unit_price_aed) : undefined,
    originalPriceAed: Number(row.original_price_aed) || 0,
    discountedPriceAed: Number(row.discounted_price_aed) || 0,
    expiryDate: row.end_at ? getDubaiDateIso(new Date(row.end_at)) : '2099-12-31',
    couponCode: activeCoupon?.code || undefined,
    bannerImageUrl: row.banner_image_url,
    ctaLabel: row.cta_label || 'Claim Offer & Book',
    ctaUrl: row.cta_url,
    displayPositions: Array.isArray(row.display_positions)
      ? row.display_positions
      : ['offers_grid'],
    status: row.status,
    priority: row.priority ?? 100,
    autoApply: Boolean(row.auto_apply),
    stackable: Boolean(row.stackable),
    startAt: row.start_at,
    endAt: row.end_at,
    countdownMode:
      row.countdown_mode === 'evergreen_visitor' ? 'evergreen_visitor' : 'fixed_deadline',
    countdownDurationValue:
      row.countdown_duration_value !== null && row.countdown_duration_value !== undefined
        ? Number(row.countdown_duration_value)
        : null,
    countdownDurationUnit: row.countdown_duration_unit ?? null,
    timerVersion: row.timer_version ?? 1,
    maxTotalUses: row.max_total_uses,
    currentUses: row.current_uses ?? 0,
    perCustomerLimit: row.per_customer_limit ?? 1,
    rules: {
      allowedPackageIds: ruleObj?.allowed_package_ids || [],
      excludedPackageIds: ruleObj?.excluded_package_ids || [],
      minAdults: ruleObj?.min_adults ?? 1,
      minGuests: ruleObj?.min_guests ?? 1,
      maxGuests: ruleObj?.max_guests ?? null,
      minBookingAmountAed: Number(ruleObj?.min_booking_amount_aed) || 0,
      applicableTravelDays: ruleObj?.applicable_travel_days || [],
      travelDateStart: ruleObj?.travel_date_start || null,
      travelDateEnd: ruleObj?.travel_date_end || null,
      requirePrivateVehicle: Boolean(ruleObj?.require_private_vehicle),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

async function fetchAllOffersFromDataSource(): Promise<DynamicOffer[]> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('offers')
      .select('*, offer_eligibility_rules(*), offer_coupons(*)')
      .order('priority', { ascending: true })
      .order('updated_at', { ascending: false });
    if (error) {
      throw new Error(`Supabase offers query failed: ${error.message}`);
    }
    return (data as SupabaseOfferRow[]).map(mapSupabaseRowToDynamicOffer);
  }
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
  const cookieKey = sanitizeVisitorKey(cookies['ddst_vid']);
  const explicitKey = sanitizeVisitorKey(explicit ?? req.body?.visitorKey ?? req.query?.visitorKey);
  const chosen = cookieKey || explicitKey || `v_${crypto.randomBytes(16).toString('hex')}`;

  if (res && cookieKey !== chosen) {
    const secureSuffix = process.env.NODE_ENV === 'production' ? '; Secure' : '';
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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('promotion_settings')
      .select('promo_section_enabled, featured_offer_id, updated_at')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) {
      return {
        promoSectionEnabled: data.promo_section_enabled !== false,
        featuredOfferId: data.featured_offer_id ?? null,
        updatedAt: data.updated_at || new Date().toISOString(),
      };
    }
    return defaultPromotionSettings();
  }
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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('promotion_settings').upsert(
      {
        id: 'default',
        promo_section_enabled: next.promoSectionEnabled,
        featured_offer_id: next.featuredOfferId,
        updated_by: adminUserId || null,
        updated_at: next.updatedAt,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return next;
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const entries = await Promise.all(
      evergreenOffers.map(async (offer) => {
        const { data, error } = await sb.rpc('get_or_create_visitor_offer_timer', {
          p_visitor_key: cleanKey,
          p_offer_id: offer.id,
        });
        if (error || !data) return null;
        const row = Array.isArray(data) ? data[0] : data;
        if (!row?.expires_at) return null;
        const expiresAt = String(row.expires_at);
        const rec: VisitorOfferTimerRecord = {
          offerId: offer.id,
          timerVersion: Number(row.timer_version) || offer.timerVersion || 1,
          startedAt: String(row.started_at || new Date().toISOString()),
          expiresAt,
          expired: nowMs >= Date.parse(expiresAt),
        };
        return [offer.id, rec] as const;
      })
    );
    const result: Record<string, VisitorOfferTimerRecord> = {};
    for (const entry of entries) {
      if (entry) result[entry[0]] = entry[1];
    }
    return result;
  }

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

interface SupabaseTestimonialRow {
  id: string;
  customer_name: string;
  customer_location: string;
  package_id: string | null;
  package_name: string;
  travel_date: string | null;
  rating: number;
  quote: string;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

function mapSupabaseTestimonial(row: SupabaseTestimonialRow): AdminTestimonial {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerLocation: row.customer_location || '',
    packageId: row.package_id || null,
    packageName: row.package_name || '',
    travelDate: row.travel_date || null,
    rating: Math.min(5, Math.max(1, Math.round(Number(row.rating) || 5))),
    quote: row.quote,
    sortOrder: Number(row.sort_order) || 100,
    isPublished: row.is_published !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data as SupabaseTestimonialRow[]).map(mapSupabaseTestimonial);
  }
  const store = readLocalStore();
  return [...store.testimonials]
    .filter((t) => t.isPublished !== false)
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export async function getAdminAllTestimonials(): Promise<AdminTestimonial[]> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('testimonials')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as SupabaseTestimonialRow[]).map(mapSupabaseTestimonial);
  }
  const store = readLocalStore();
  return [...store.testimonials].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export async function upsertTestimonialRecord(
  payload: Record<string, unknown>,
  existingId?: string,
  adminUserId?: string
): Promise<AdminTestimonial> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    let existing: AdminTestimonial | undefined;
    if (existingId) {
      const all = await getAdminAllTestimonials();
      existing = all.find((t) => t.id === existingId);
      if (!existing) throw new Error('Testimonial not found.');
    }
    const validated = validateTestimonialPayload(payload, existing);
    const { error } = await sb.from('testimonials').upsert(
      {
        id: validated.id,
        customer_name: validated.customerName,
        customer_location: validated.customerLocation,
        package_id: validated.packageId,
        package_name: validated.packageName,
        travel_date: validated.travelDate,
        rating: validated.rating,
        quote: validated.quote,
        sort_order: validated.sortOrder,
        is_published: validated.isPublished,
        ...(existingId ? {} : adminUserId ? { created_by: adminUserId } : {}),
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return validated;
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb
      .from('testimonials')
      .update({ is_published: isPublished })
      .eq('id', id);
    if (error) throw new Error(error.message);
    const all = await getAdminAllTestimonials();
    const found = all.find((t) => t.id === id);
    if (!found) throw new Error('Testimonial not found.');
    return found;
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('testimonials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    let existing: DynamicOffer | undefined;
    if (existingId) {
      const all = await fetchAllOffersFromDataSource();
      existing = all.find((o) => o.id === existingId);
      if (!existing) throw new Error('Offer not found');
    }
    const validated = validateOfferPayload(payload, existing);
    const offerRow = {
      id: validated.id,
      slug: validated.slug,
      title: validated.title,
      subtitle: validated.subtitle,
      description: validated.description,
      badge: validated.badge,
      discount_type: validated.discountType === 'bogo_adults' ? 'custom' : validated.discountType,
      discount_value: validated.discountValue,
      max_discount_aed: validated.maxDiscountAed,
      promo_unit_price_aed: validated.promoUnitPriceAed ?? null,
      target_package_id: validated.packageId,
      target_package_slug: validated.packageSlug,
      original_price_aed: validated.originalPriceAed,
      discounted_price_aed: validated.discountedPriceAed,
      banner_image_url: validated.bannerImageUrl ?? null,
      cta_label: validated.ctaLabel || 'Claim Offer & Book',
      cta_url: validated.ctaUrl ?? null,
      display_positions: validated.displayPositions,
      status: validated.status,
      priority: validated.priority,
      auto_apply: validated.autoApply,
      stackable: false,
      start_at: validated.startAt,
      end_at: validated.endAt,
      countdown_mode: validated.countdownMode,
      countdown_duration_value: validated.countdownDurationValue,
      countdown_duration_unit: validated.countdownDurationUnit,
      timer_version: validated.timerVersion,
      max_total_uses: validated.maxTotalUses,
      per_customer_limit: validated.perCustomerLimit,
      ...(existingId ? {} : adminUserId ? { created_by: adminUserId } : {}),
    };

    const { error: offerErr } = await sb
      .from('offers')
      .upsert(offerRow, { onConflict: 'id' });
    if (offerErr) throw new Error(offerErr.message);

    const { error: ruleErr } = await sb.from('offer_eligibility_rules').upsert(
      {
        offer_id: validated.id,
        allowed_package_ids: validated.rules.allowedPackageIds,
        excluded_package_ids: validated.rules.excludedPackageIds,
        min_adults: validated.rules.minAdults,
        min_guests: validated.rules.minGuests,
        max_guests: validated.rules.maxGuests,
        min_booking_amount_aed: validated.rules.minBookingAmountAed,
        applicable_travel_days: validated.rules.applicableTravelDays,
        travel_date_start: validated.rules.travelDateStart,
        travel_date_end: validated.rules.travelDateEnd,
        require_private_vehicle: validated.rules.requirePrivateVehicle,
      },
      { onConflict: 'offer_id' }
    );
    if (ruleErr) throw new Error(ruleErr.message);

    if (validated.couponCode) {
      await sb
        .from('offer_coupons')
        .update({ is_active: false })
        .eq('offer_id', validated.id);
      const { error: couponErr } = await sb.from('offer_coupons').upsert(
        {
          offer_id: validated.id,
          code: validated.couponCode,
          is_active: true,
          expires_at: validated.endAt,
        },
        { onConflict: 'normalized_code' }
      );
      if (couponErr) throw new Error(couponErr.message);
    } else {
      await sb
        .from('offer_coupons')
        .update({ is_active: false })
        .eq('offer_id', validated.id);
    }

    return validated;
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('offers').update({ status }).eq('id', offerId);
    if (error) throw new Error(error.message);
    const all = await getAdminAllOffers();
    const found = all.find((o) => o.id === offerId);
    if (!found) throw new Error('Offer not found');
    return found;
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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { count } = await sb
      .from('offer_redemptions')
      .select('id', { count: 'exact', head: true })
      .eq('offer_id', offerId);
    if ((count ?? 0) > 0) {
      // Preserve redemption ledger integrity by archiving instead of hard deleting
      const { error } = await sb.from('offers').update({ status: 'archived' }).eq('id', offerId);
      if (error) throw new Error(error.message);
      return;
    }
    const { error } = await sb.from('offers').delete().eq('id', offerId);
    if (error) throw new Error(error.message);
    return;
  }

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
// Scratch & Win Coupon Service (Supabase + Local Atomic Fallback)
// ============================================================================

function mapSupabaseScratchSettings(row: Record<string, unknown> | null): ScratchSettings {
  if (!row) return defaultScratchSettings();
  return {
    isEnabled: row.is_enabled !== false,
    popupDelaySeconds: Math.min(60, Math.max(0, Number(row.popup_delay_seconds ?? 3))),
    expiryMinutes: Math.min(1440, Math.max(1, Number(row.expiry_minutes ?? 10))),
    dailyScratchLimit: Math.min(20, Math.max(1, Number(row.daily_scratch_limit ?? 1))),
    soundEnabled: row.sound_enabled !== false,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSupabaseScratchReward(row: Record<string, unknown>): ScratchReward {
  return {
    id: String(row.id),
    title: String(row.title),
    badge: String(row.badge || 'Desert Reward'),
    couponCode: String(row.coupon_code).toUpperCase(),
    discountAed: Math.max(1, Math.round(Number(row.discount_aed) || 10)),
    weight: Math.max(1, Math.round(Number(row.weight) || 25)),
    eligiblePackageIds: Array.isArray(row.eligible_package_ids)
      ? row.eligible_package_ids.map(String).filter(Boolean)
      : [],
    isActive: row.is_active !== false,
    maxTotalUses:
      row.max_total_uses !== null && row.max_total_uses !== undefined
        ? Math.max(1, Math.round(Number(row.max_total_uses)))
        : null,
    currentUses: Math.max(0, Math.round(Number(row.current_uses) || 0)),
    sortOrder: Math.round(Number(row.sort_order) || 100),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSupabaseScratchClaim(row: Record<string, unknown>): ScratchClaim {
  const expiresAt = String(row.expires_at);
  const rawStatus = String(row.status || 'active') as ScratchClaim['status'];
  const effectiveStatus: ScratchClaim['status'] =
    rawStatus === 'active' && Date.parse(expiresAt) <= Date.now() ? 'expired' : rawStatus;

  return {
    id: String(row.id),
    visitorKey: String(row.visitor_key),
    rewardId: String(row.reward_id),
    title: String(row.title),
    badge: String(row.badge || 'Desert Reward'),
    baseCouponCode: String(row.base_coupon_code).toUpperCase(),
    uniqueCode: String(row.unique_code).toUpperCase(),
    discountAed: Math.max(1, Math.round(Number(row.discount_aed) || 10)),
    eligiblePackageIds: Array.isArray(row.eligible_package_ids)
      ? row.eligible_package_ids.map(String).filter(Boolean)
      : [],
    dubaiDate: String(row.dubai_date),
    revealedAt: String(row.revealed_at),
    expiresAt,
    status: effectiveStatus,
    bookingReference: row.booking_reference ? String(row.booking_reference) : null,
    redeemedAt: row.redeemed_at ? String(row.redeemed_at) : null,
  };
}

export async function getScratchSettings(): Promise<ScratchSettings> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('scratch_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) {
      return mapSupabaseScratchSettings(data as Record<string, unknown>);
    }
    return defaultScratchSettings();
  }
  const store = readLocalStore();
  return store.scratchSettings || defaultScratchSettings();
}

export async function updateScratchSettings(
  payload: Partial<ScratchSettings>,
  adminUserId?: string
): Promise<ScratchSettings> {
  const current = await getScratchSettings();
  const next: ScratchSettings = {
    isEnabled:
      typeof payload.isEnabled === 'boolean' ? payload.isEnabled : current.isEnabled,
    popupDelaySeconds: Math.min(
      60,
      Math.max(
        0,
        Math.round(
          payload.popupDelaySeconds !== undefined
            ? Number(payload.popupDelaySeconds)
            : current.popupDelaySeconds
        )
      )
    ),
    expiryMinutes: Math.min(
      1440,
      Math.max(
        1,
        Math.round(
          payload.expiryMinutes !== undefined
            ? Number(payload.expiryMinutes)
            : current.expiryMinutes
        )
      )
    ),
    dailyScratchLimit: Math.min(
      20,
      Math.max(
        1,
        Math.round(
          payload.dailyScratchLimit !== undefined
            ? Number(payload.dailyScratchLimit)
            : current.dailyScratchLimit
        )
      )
    ),
    soundEnabled:
      typeof payload.soundEnabled === 'boolean' ? payload.soundEnabled : current.soundEnabled,
    updatedAt: new Date().toISOString(),
  };

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('scratch_settings').upsert(
      {
        id: 'default',
        is_enabled: next.isEnabled,
        popup_delay_seconds: next.popupDelaySeconds,
        expiry_minutes: next.expiryMinutes,
        daily_scratch_limit: next.dailyScratchLimit,
        sound_enabled: next.soundEnabled,
        updated_by: adminUserId || null,
        updated_at: next.updatedAt,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return next;
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    store.scratchSettings = next;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}

export async function getScratchRewardsAdmin(): Promise<ScratchReward[]> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('scratch_rewards')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => mapSupabaseScratchReward(r as Record<string, unknown>));
  }
  const store = readLocalStore();
  return [...store.scratchRewards].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

function validateScratchRewardPayload(
  raw: Record<string, unknown>,
  existing?: ScratchReward
): ScratchReward {
  const title = typeof raw.title === 'string' ? raw.title.trim() : existing?.title || '';
  if (title.length < 2 || title.length > 120) {
    throw new Error('Reward title must be between 2 and 120 characters.');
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
    throw new Error('Coupon code must be 3 to 32 alphanumeric characters.');
  }

  const discountAed = Math.round(Number(raw.discountAed ?? existing?.discountAed ?? 0));
  if (!Number.isFinite(discountAed) || discountAed < 1 || discountAed > 5000) {
    throw new Error('Fixed AED discount must be between 1 and 5000.');
  }

  const weight = Math.min(1000, Math.max(1, Math.round(Number(raw.weight ?? existing?.weight ?? 25))));
  const eligiblePackageIds = Array.isArray(raw.eligiblePackageIds)
    ? raw.eligiblePackageIds.map(String).filter(Boolean)
    : existing?.eligiblePackageIds || [];

  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : existing?.isActive ?? true;
  const maxTotalUses =
    raw.maxTotalUses === '' || raw.maxTotalUses === null || raw.maxTotalUses === undefined
      ? null
      : Math.max(1, Math.round(Number(raw.maxTotalUses)));
  const sortOrder = Math.max(0, Math.round(Number(raw.sortOrder ?? existing?.sortOrder ?? 100)));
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
  adminUserId?: string
): Promise<ScratchReward> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    let existing: ScratchReward | undefined;
    if (existingId) {
      const all = await getScratchRewardsAdmin();
      existing = all.find((r) => r.id === existingId);
      if (!existing) throw new Error('Scratch reward not found.');
    }
    const validated = validateScratchRewardPayload(payload, existing);
    const { error } = await sb.from('scratch_rewards').upsert(
      {
        id: validated.id,
        title: validated.title,
        badge: validated.badge,
        coupon_code: validated.couponCode,
        discount_aed: validated.discountAed,
        weight: validated.weight,
        eligible_package_ids: validated.eligiblePackageIds,
        is_active: validated.isActive,
        max_total_uses: validated.maxTotalUses,
        sort_order: validated.sortOrder,
        ...(existingId ? {} : adminUserId ? { created_by: adminUserId } : {}),
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return validated;
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    const existing = existingId
      ? store.scratchRewards.find((r) => r.id === existingId)
      : undefined;
    if (existingId && !existing) throw new Error('Scratch reward not found.');

    const validated = validateScratchRewardPayload(payload, existing);
    const collision = store.scratchRewards.find(
      (r) => r.id !== validated.id && r.couponCode.toUpperCase() === validated.couponCode
    );
    if (collision) {
      throw new Error(`Coupon code "${validated.couponCode}" is already used by "${collision.title}".`);
    }

    if (existing) {
      store.scratchRewards = store.scratchRewards.map((r) =>
        r.id === validated.id ? validated : r
      );
    } else {
      store.scratchRewards.push(validated);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
    return validated;
  });
}

export async function deleteScratchReward(rewardId: string): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { count } = await sb
      .from('scratch_redemptions')
      .select('id', { count: 'exact', head: true })
      .eq('reward_id', rewardId);
    if ((count ?? 0) > 0) {
      const { error } = await sb
        .from('scratch_rewards')
        .update({ is_active: false })
        .eq('id', rewardId);
      if (error) throw new Error(error.message);
      return;
    }
    const { error } = await sb.from('scratch_rewards').delete().eq('id', rewardId);
    if (error) throw new Error(error.message);
    return;
  }

  await withStoreLock(async () => {
    const store = readLocalStore();
    const hasRedemptions = store.scratchRedemptions.some((r) => r.rewardId === rewardId);
    if (hasRedemptions) {
      store.scratchRewards = store.scratchRewards.map((r) =>
        r.id === rewardId ? { ...r, isActive: false, updatedAt: new Date().toISOString() } : r
      );
    } else {
      store.scratchRewards = store.scratchRewards.filter((r) => r.id !== rewardId);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}

export async function getScratchPublicState(visitorKey: string): Promise<ScratchPublicState> {
  const cleanKey = sanitizeVisitorKey(visitorKey) || 'server_anonymous';
  const dubaiDate = getDubaiDateIso();
  const nowMs = Date.now();
  const settings = await getScratchSettings();

  const sb = getSupabaseAdminClient();
  if (sb) {
    const [{ data: activeRows }, { count: todayCount }] = await Promise.all([
      sb
        .from('scratch_claims')
        .select('*')
        .eq('visitor_key', cleanKey)
        .eq('status', 'active')
        .gt('expires_at', new Date(nowMs).toISOString())
        .order('revealed_at', { ascending: false })
        .limit(1),
      sb
        .from('scratch_claims')
        .select('id', { count: 'exact', head: true })
        .eq('visitor_key', cleanKey)
        .eq('dubai_date', dubaiDate),
    ]);

    const activeClaim =
      activeRows && activeRows[0]
        ? mapSupabaseScratchClaim(activeRows[0] as Record<string, unknown>)
        : null;
    const scratchesToday = Math.max(0, Number(todayCount) || 0);
    const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);
    const { count: rewardCount } = await sb
      .from('scratch_rewards')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    return {
      settings,
      activeClaim,
      scratchesToday,
      remainingScratchesToday,
      canScratch: Boolean(
        settings.isEnabled && !activeClaim && remainingScratchesToday > 0 && (rewardCount ?? 0) > 0
      ),
      serverNowMs: nowMs,
      dubaiDate,
    };
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    let mutated = false;
    for (const c of store.scratchClaims) {
      if (c.status === 'active' && Date.parse(c.expiresAt) <= nowMs) {
        c.status = 'expired';
        mutated = true;
      }
    }
    if (mutated) {
      writeLocalStore(store);
    }

    const activeClaim =
      store.scratchClaims.find(
        (c) =>
          c.visitorKey === cleanKey &&
          c.status === 'active' &&
          Date.parse(c.expiresAt) > nowMs
      ) || null;
    const scratchesToday = store.scratchClaims.filter(
      (c) => c.visitorKey === cleanKey && c.dubaiDate === dubaiDate
    ).length;
    const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);
    const hasActiveReward = store.scratchRewards.some(
      (r) =>
        r.isActive && (r.maxTotalUses === null || r.currentUses < r.maxTotalUses)
    );

    return {
      settings,
      activeClaim,
      scratchesToday,
      remainingScratchesToday,
      canScratch: Boolean(
        settings.isEnabled && !activeClaim && remainingScratchesToday > 0 && hasActiveReward
      ),
      serverNowMs: nowMs,
      dubaiDate,
    };
  });
}

export async function revealScratchReward(visitorKey: string): Promise<ScratchPublicState> {
  const cleanKey = sanitizeVisitorKey(visitorKey);
  if (!cleanKey) {
    throw new Error('Valid visitor session is required to reveal a scratch reward.');
  }

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb.rpc('reveal_scratch_reward_atomic', {
      p_visitor_key: cleanKey,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error('Unable to issue scratch coupon.');
    return getScratchPublicState(cleanKey);
  }

  await withStoreLock(async () => {
    const store = readLocalStore();
    const settings = store.scratchSettings || defaultScratchSettings();
    if (!settings.isEnabled) {
      throw new Error('Scratch & Win rewards are currently paused.');
    }

    const nowMs = Date.now();
    const dubaiDate = getDubaiDateIso(new Date(nowMs));

    for (const c of store.scratchClaims) {
      if (c.status === 'active' && Date.parse(c.expiresAt) <= nowMs) {
        c.status = 'expired';
      }
    }

    const existingActive = store.scratchClaims.find(
      (c) => c.visitorKey === cleanKey && c.status === 'active' && Date.parse(c.expiresAt) > nowMs
    );
    if (existingActive) {
      writeLocalStore(store);
      return;
    }

    const scratchesToday = store.scratchClaims.filter(
      (c) => c.visitorKey === cleanKey && c.dubaiDate === dubaiDate
    ).length;
    if (scratchesToday >= settings.dailyScratchLimit) {
      throw new Error(
        `Daily scratch limit (${settings.dailyScratchLimit}) reached for today. Come back tomorrow!`
      );
    }

    const pool = store.scratchRewards.filter(
      (r) => r.isActive && (r.maxTotalUses === null || r.currentUses < r.maxTotalUses)
    );
    if (pool.length === 0) {
      throw new Error('No active scratch rewards are available right now.');
    }

    const totalWeight = pool.reduce((sum, r) => sum + Math.max(1, r.weight), 0);
    let pick = crypto.randomInt(1, totalWeight + 1);
    let chosen = pool[0];
    for (const candidate of pool) {
      pick -= Math.max(1, candidate.weight);
      if (pick <= 0) {
        chosen = candidate;
        break;
      }
    }

    const uniqueSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const uniqueCode = `${chosen.couponCode.toUpperCase()}-${uniqueSuffix}`;
    const revealedAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + settings.expiryMinutes * 60_000).toISOString();

    const newClaim: ScratchClaim = {
      id: crypto.randomUUID(),
      visitorKey: cleanKey,
      rewardId: chosen.id,
      title: chosen.title,
      badge: chosen.badge,
      baseCouponCode: chosen.couponCode.toUpperCase(),
      uniqueCode,
      discountAed: chosen.discountAed,
      eligiblePackageIds: [...chosen.eligiblePackageIds],
      dubaiDate,
      revealedAt,
      expiresAt,
      status: 'active',
      bookingReference: null,
      redeemedAt: null,
    };

    store.scratchClaims.unshift(newClaim);
    if (store.scratchClaims.length > 5000) {
      store.scratchClaims = store.scratchClaims.slice(0, 5000);
    }
    writeLocalStore(store);
  });

  return getScratchPublicState(cleanKey);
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

  const nowMs = Date.now();
  const sb = getSupabaseAdminClient();

  if (sb) {
    // 1. Check unique claim code first
    const { data: claimByUnique } = await sb
      .from('scratch_claims')
      .select('*')
      .eq('normalized_unique_code', cleanCoupon)
      .maybeSingle();

    if (claimByUnique) {
      const claim = mapSupabaseScratchClaim(claimByUnique as Record<string, unknown>);
      if (claim.status === 'redeemed') {
        return {
          offer: null,
          claim,
          reward: null,
          errorReason: 'This scratch coupon has already been redeemed.',
        };
      }
      if (claim.status === 'expired' || Date.parse(claim.expiresAt) <= nowMs) {
        return {
          offer: null,
          claim,
          reward: null,
          errorReason: 'Your 10-minute scratch coupon has expired and can no longer be applied.',
        };
      }
      const { data: rwRow } = await sb
        .from('scratch_rewards')
        .select('*')
        .eq('id', claim.rewardId)
        .maybeSingle();
      const reward = rwRow ? mapSupabaseScratchReward(rwRow as Record<string, unknown>) : null;
      if (!reward || !reward.isActive) {
        return {
          offer: null,
          claim,
          reward,
          errorReason: 'This scratch coupon is currently disabled by the operator.',
        };
      }
      if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
        return {
          offer: null,
          claim,
          reward,
          errorReason: 'This scratch coupon has reached its maximum total redemptions.',
        };
      }
      return {
        offer: buildOfferFromScratchData({
          id: claim.rewardId,
          title: reward.title,
          badge: reward.badge,
          couponCode: claim.uniqueCode,
          discountAed: reward.discountAed,
          eligiblePackageIds: reward.eligiblePackageIds,
          expiresAt: claim.expiresAt,
        }),
        claim,
        reward,
        errorReason: null,
      };
    }

    // 2. Check active scratch reward by base admin coupon code (supports manual coupon entry)
    const { data: rwByCode } = await sb
      .from('scratch_rewards')
      .select('*')
      .eq('normalized_code', cleanCoupon)
      .maybeSingle();

    if (rwByCode) {
      const reward = mapSupabaseScratchReward(rwByCode as Record<string, unknown>);
      if (!reward.isActive) {
        return {
          offer: null,
          claim: null,
          reward,
          errorReason: `Coupon "${cleanCoupon}" is currently inactive.`,
        };
      }
      if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
        return {
          offer: null,
          claim: null,
          reward,
          errorReason: `Coupon "${cleanCoupon}" has reached its redemption cap.`,
        };
      }
      let activeClaim: ScratchClaim | null = null;
      if (visitorKey) {
        const { data: vClaims } = await sb
          .from('scratch_claims')
          .select('*')
          .eq('visitor_key', visitorKey)
          .eq('reward_id', reward.id)
          .order('revealed_at', { ascending: false })
          .limit(1);
        if (vClaims && vClaims[0]) {
          activeClaim = mapSupabaseScratchClaim(vClaims[0] as Record<string, unknown>);
        }
      }
      return {
        offer: buildOfferFromScratchData({
          id: reward.id,
          title: reward.title,
          badge: reward.badge,
          couponCode: reward.couponCode,
          discountAed: reward.discountAed,
          eligiblePackageIds: reward.eligiblePackageIds,
          expiresAt: activeClaim && activeClaim.status === 'active' ? activeClaim.expiresAt : null,
        }),
        claim: activeClaim && activeClaim.status === 'active' ? activeClaim : null,
        reward,
        errorReason: null,
      };
    }

    return { offer: null, claim: null, reward: null, errorReason: null };
  }

  // Local store fallback
  const store = readLocalStore();
  const claimByUnique = store.scratchClaims.find(
    (c) => c.uniqueCode.toUpperCase() === cleanCoupon
  );
  if (claimByUnique) {
    if (claimByUnique.status === 'redeemed') {
      return {
        offer: null,
        claim: claimByUnique,
        reward: null,
        errorReason: 'This scratch coupon has already been redeemed.',
      };
    }
    if (claimByUnique.status === 'expired' || Date.parse(claimByUnique.expiresAt) <= nowMs) {
      return {
        offer: null,
        claim: claimByUnique,
        reward: null,
        errorReason: 'Your 10-minute scratch coupon has expired and can no longer be applied.',
      };
    }
    const reward = store.scratchRewards.find((r) => r.id === claimByUnique.rewardId) || null;
    if (!reward || !reward.isActive) {
      return {
        offer: null,
        claim: claimByUnique,
        reward,
        errorReason: 'This scratch coupon is currently disabled by the operator.',
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        offer: null,
        claim: claimByUnique,
        reward,
        errorReason: 'This scratch coupon has reached its maximum total redemptions.',
      };
    }
    return {
      offer: buildOfferFromScratchData({
        id: reward.id,
        title: reward.title,
        badge: reward.badge,
        couponCode: claimByUnique.uniqueCode,
        discountAed: reward.discountAed,
        eligiblePackageIds: reward.eligiblePackageIds,
        expiresAt: claimByUnique.expiresAt,
      }),
      claim: claimByUnique,
      reward,
      errorReason: null,
    };
  }

  const reward = store.scratchRewards.find((r) => r.couponCode.toUpperCase() === cleanCoupon);
  if (reward) {
    if (!reward.isActive) {
      return {
        offer: null,
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" is currently inactive.`,
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        offer: null,
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" has reached its redemption cap.`,
      };
    }
    const activeClaim = visitorKey
      ? store.scratchClaims.find(
          (c) =>
            c.visitorKey === visitorKey &&
            c.rewardId === reward.id &&
            c.status === 'active' &&
            Date.parse(c.expiresAt) > nowMs
        ) || null
      : null;

    return {
      offer: buildOfferFromScratchData({
        id: reward.id,
        title: reward.title,
        badge: reward.badge,
        couponCode: reward.couponCode,
        discountAed: reward.discountAed,
        eligiblePackageIds: reward.eligiblePackageIds,
        expiresAt: activeClaim?.expiresAt || null,
      }),
      claim: activeClaim,
      reward,
      errorReason: null,
    };
  }

  return { offer: null, claim: null, reward: null, errorReason: null };
}

export async function getScratchAdminOverview(): Promise<ScratchAdminOverview> {
  const settings = await getScratchSettings();
  const rewards = await getScratchRewardsAdmin();
  const dubaiDate = getDubaiDateIso();
  const sb = getSupabaseAdminClient();

  if (sb) {
    const [{ data: redRows }, { count: claimsToday }] = await Promise.all([
      sb
        .from('scratch_redemptions')
        .select('*')
        .order('redeemed_at', { ascending: false })
        .limit(100),
      sb
        .from('scratch_claims')
        .select('id', { count: 'exact', head: true })
        .eq('dubai_date', dubaiDate),
    ]);

    const redemptions: ScratchRedemptionRecord[] = (redRows || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      claimId: r.claim_id ? String(r.claim_id) : null,
      rewardId: String(r.reward_id),
      rewardTitle: rewards.find((rw) => rw.id === r.reward_id)?.title,
      couponCode: String(r.coupon_code),
      bookingReference: String(r.booking_reference),
      customerIdentifier: maskIdentifier(String(r.customer_identifier)),
      customerEmail: r.customer_email ? maskIdentifier(String(r.customer_email)) : null,
      packageId: String(r.package_id),
      travelDate: String(r.travel_date),
      adults: Number(r.adults) || 1,
      children: Number(r.children) || 0,
      originalAmountAed: Number(r.original_amount_aed) || 0,
      discountAmountAed: Number(r.discount_amount_aed) || 0,
      finalAmountAed: Number(r.final_amount_aed) || 0,
      status: (r.status as ScratchRedemptionRecord['status']) || 'applied',
      redeemedAt: String(r.redeemed_at),
    }));

    return {
      settings,
      rewards,
      redemptions,
      claimsCountToday: Math.max(0, Number(claimsToday) || 0),
      dubaiDate,
    };
  }

  const store = readLocalStore();
  return {
    settings,
    rewards,
    redemptions: store.scratchRedemptions.slice(0, 100).map((r) => ({
      ...r,
      customerIdentifier: maskIdentifier(r.customerIdentifier),
      customerEmail: r.customerEmail ? maskIdentifier(r.customerEmail) : null,
    })),
    claimsCountToday: store.scratchClaims.filter((c) => c.dubaiDate === dubaiDate).length,
    dubaiDate,
  };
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
  if (!pkg) {
    throw new Error('Selected safari package was not found.');
  }

  const adults = Math.max(1, Math.floor(Number(params.adults) || 1));
  const children = Math.max(0, Math.floor(Number(params.children) || 0));
  const travelDate =
    params.travelDate && /^\d{4}-\d{2}-\d{2}$/.test(params.travelDate)
      ? params.travelDate
      : getDubaiDateIso();
  const privateVehicle = Boolean(params.privateVehicle);
  const couponCode = (params.couponCode || '').trim().toUpperCase();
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

  const pricing = calculateBookingPrice({
    pkg,
    adults,
    children,
    childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
    privateVehicle,
    addOnIds: Array.isArray(params.addOnIds) ? params.addOnIds : [],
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
        adults,
        children,
        childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
        privateVehicle,
        addOnIds: Array.isArray(params.addOnIds) ? params.addOnIds : [],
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

export async function redeemOfferServerSide(params: {
  offerId: string;
  bookingReference: string;
  customerIdentifier: string;
  customerEmail?: string;
  packageId: string;
  travelDate: string;
  adults: number;
  children: number;
  childrenAges?: number[];
  privateVehicle?: boolean;
  addOnIds?: string[];
  couponCode?: string;
  idempotencyKey?: string;
  visitorKey?: string;
}): Promise<{ redemption: OfferRedemptionRecord; validation: OfferValidationResponse }> {
  const bookingRef = params.bookingReference.trim();
  const customerId = params.customerIdentifier.trim().toLowerCase();
  if (bookingRef.length < 4) {
    throw new Error('Valid booking reference is required.');
  }
  if (customerId.length < 3) {
    throw new Error('Customer phone or email identifier is required for redemption limits.');
  }

  const cleanCoupon = (params.couponCode || '').trim().toUpperCase();
  const validation = await validateOfferSelection({
    packageId: params.packageId,
    travelDate: params.travelDate,
    adults: params.adults,
    children: params.children,
    childrenAges: params.childrenAges,
    privateVehicle: params.privateVehicle,
    addOnIds: params.addOnIds,
    couponCode: cleanCoupon,
    offerId: params.offerId,
    visitorKey: params.visitorKey,
  });

  if (!validation.eligible || !validation.appliedOffer) {
    throw new Error(validation.reason || 'Selected offer or coupon is no longer eligible.');
  }

  // Handle Scratch & Win coupon atomic redemption cleanly
  if (validation.appliedOffer.id.startsWith('scratch:')) {
    const scratchMatch = await resolveScratchCouponMatch(cleanCoupon, params.visitorKey);
    if (scratchMatch.errorReason || !scratchMatch.reward) {
      throw new Error(scratchMatch.errorReason || 'Scratch coupon is no longer valid.');
    }

    const reward = scratchMatch.reward;
    const claim = scratchMatch.claim;
    const sb = getSupabaseAdminClient();

    if (sb) {
      const { data: redemptionId, error } = await sb.rpc('redeem_scratch_coupon_atomic', {
        p_claim_id: claim?.id || null,
        p_reward_id: reward.id,
        p_coupon_code: cleanCoupon || reward.couponCode,
        p_booking_reference: bookingRef,
        p_customer_identifier: customerId,
        p_customer_email: params.customerEmail?.trim().toLowerCase() || null,
        p_package_id: params.packageId,
        p_travel_date: params.travelDate,
        p_adults: Math.max(1, Math.floor(params.adults)),
        p_children: Math.max(0, Math.floor(params.children || 0)),
        p_original_amount_aed: validation.baselineTotalAed,
        p_discount_amount_aed: validation.savingsAed,
        p_final_amount_aed: validation.finalTotalAed,
      });
      if (error) {
        throw new Error(error.message);
      }

      return {
        validation,
        redemption: {
          id: String(redemptionId || crypto.randomUUID()),
          offerId: validation.appliedOffer.id,
          offerTitle: reward.title,
          couponCode: cleanCoupon || reward.couponCode,
          bookingReference: bookingRef,
          customerIdentifier: customerId,
          customerEmail: params.customerEmail?.trim().toLowerCase() || null,
          packageId: params.packageId,
          travelDate: params.travelDate,
          adults: Math.max(1, Math.floor(params.adults)),
          children: Math.max(0, Math.floor(params.children || 0)),
          originalAmountAed: validation.baselineTotalAed,
          discountAmountAed: validation.savingsAed,
          finalAmountAed: validation.finalTotalAed,
          status: 'applied',
          redeemedAt: new Date().toISOString(),
        },
      };
    }

    return withStoreLock(async () => {
      const store = readLocalStore();
      const nowMs = Date.now();

      if (store.scratchRedemptions.some((r) => r.bookingReference === bookingRef && r.status === 'applied')) {
        throw new Error(`Duplicate coupon redemption rejected for booking reference ${bookingRef}.`);
      }

      if (
        store.scratchRedemptions.some(
          (r) =>
            r.rewardId === reward.id &&
            r.customerIdentifier === customerId &&
            r.status === 'applied'
        )
      ) {
        throw new Error('This promotional coupon has already been redeemed for your contact details.');
      }

      const rwIdx = store.scratchRewards.findIndex((r) => r.id === reward.id);
      if (rwIdx === -1) throw new Error('Scratch reward not found.');
      const currentReward = store.scratchRewards[rwIdx];
      if (!currentReward.isActive) {
        throw new Error('This scratch coupon is no longer active.');
      }
      if (
        currentReward.maxTotalUses !== null &&
        currentReward.currentUses >= currentReward.maxTotalUses
      ) {
        throw new Error('This scratch coupon has reached its maximum redemption limit.');
      }

      if (claim) {
        const claimIdx = store.scratchClaims.findIndex((c) => c.id === claim.id);
        if (claimIdx === -1) throw new Error('Scratch coupon claim not found.');
        const currentClaim = store.scratchClaims[claimIdx];
        if (currentClaim.status !== 'active') {
          throw new Error('This scratch coupon has already been redeemed or expired.');
        }
        if (Date.parse(currentClaim.expiresAt) <= nowMs) {
          currentClaim.status = 'expired';
          writeLocalStore(store);
          throw new Error('Your 10-minute scratch coupon has expired.');
        }
        currentClaim.status = 'redeemed';
        currentClaim.bookingReference = bookingRef;
        currentClaim.redeemedAt = new Date(nowMs).toISOString();
      }

      const scratchRecord: ScratchRedemptionRecord = {
        id: params.idempotencyKey || crypto.randomUUID(),
        claimId: claim?.id || null,
        rewardId: currentReward.id,
        rewardTitle: currentReward.title,
        couponCode: cleanCoupon || currentReward.couponCode,
        bookingReference: bookingRef,
        customerIdentifier: customerId,
        customerEmail: params.customerEmail?.trim().toLowerCase() || null,
        packageId: params.packageId,
        travelDate: params.travelDate,
        adults: Math.max(1, Math.floor(params.adults)),
        children: Math.max(0, Math.floor(params.children || 0)),
        originalAmountAed: validation.baselineTotalAed,
        discountAmountAed: validation.savingsAed,
        finalAmountAed: validation.finalTotalAed,
        status: 'applied',
        redeemedAt: new Date(nowMs).toISOString(),
      };

      store.scratchRewards[rwIdx] = {
        ...currentReward,
        currentUses: currentReward.currentUses + 1,
        updatedAt: new Date(nowMs).toISOString(),
      };
      store.scratchRedemptions.unshift(scratchRecord);
      appendLocalNotification(store, {
        type: 'coupon',
        title: `Coupon ${scratchRecord.couponCode} redeemed`,
        message: `Booking ${bookingRef} applied -AED ${scratchRecord.discountAmountAed} (${currentReward.title}).`,
        relatedId: bookingRef,
      });
      writeLocalStore(store);
      broadcastOffersUpdated();

      return {
        validation,
        redemption: {
          id: scratchRecord.id,
          offerId: validation.appliedOffer!.id,
          offerTitle: currentReward.title,
          couponCode: scratchRecord.couponCode,
          bookingReference: bookingRef,
          customerIdentifier: customerId,
          customerEmail: scratchRecord.customerEmail,
          packageId: params.packageId,
          travelDate: params.travelDate,
          adults: scratchRecord.adults,
          children: scratchRecord.children,
          originalAmountAed: validation.baselineTotalAed,
          discountAmountAed: validation.savingsAed,
          finalAmountAed: validation.finalTotalAed,
          status: 'applied',
          redeemedAt: scratchRecord.redeemedAt,
        },
      };
    });
  }

  if (validation.appliedOffer.id !== params.offerId && params.offerId) {
    throw new Error(validation.reason || 'Selected offer is no longer eligible.');
  }

  const targetOfferId = validation.appliedOffer.id;
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb.rpc('redeem_offer_atomic', {
      p_offer_id: targetOfferId,
      p_booking_reference: bookingRef,
      p_customer_identifier: customerId,
      p_package_id: params.packageId,
      p_travel_date: params.travelDate,
      p_adults: Math.max(1, Math.floor(params.adults)),
      p_children: Math.max(0, Math.floor(params.children || 0)),
      p_original_amount_aed: validation.baselineTotalAed,
      p_discount_amount_aed: validation.savingsAed,
      p_final_amount_aed: validation.finalTotalAed,
      p_coupon_code: params.couponCode?.trim().toUpperCase() || null,
      p_customer_email: params.customerEmail?.trim().toLowerCase() || null,
      p_idempotency_key: params.idempotencyKey || `${targetOfferId}:${bookingRef}`,
      p_visitor_key: params.visitorKey || null,
    });
    if (error) {
      throw new Error(error.message);
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      validation,
      redemption: {
        id: row?.redemption_id || crypto.randomUUID(),
        offerId: targetOfferId,
        offerTitle: validation.appliedOffer.title,
        couponCode: validation.appliedOffer.couponCode || null,
        bookingReference: bookingRef,
        customerIdentifier: customerId,
        customerEmail: params.customerEmail?.trim().toLowerCase() || null,
        packageId: params.packageId,
        travelDate: params.travelDate,
        adults: Math.max(1, Math.floor(params.adults)),
        children: Math.max(0, Math.floor(params.children || 0)),
        originalAmountAed: validation.baselineTotalAed,
        discountAmountAed: validation.savingsAed,
        finalAmountAed: validation.finalTotalAed,
        status: 'applied',
        redeemedAt: new Date().toISOString(),
      },
    };
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    const idempotencyKey = params.idempotencyKey || `${targetOfferId}:${bookingRef}`;

    // Idempotent replay check
    const existingByIdem = store.redemptions.find((r) => r.bookingReference === bookingRef && r.offerId === targetOfferId);
    if (existingByIdem) {
      if (params.idempotencyKey && existingByIdem.id === params.idempotencyKey) {
        return { redemption: existingByIdem, validation };
      }
      throw new Error(`Duplicate redemption rejected for booking reference ${bookingRef}.`);
    }

    const offerIdx = store.offers.findIndex((o) => o.id === targetOfferId);
    if (offerIdx === -1) throw new Error('Offer not found.');
    const offer = syncDynamicOfferFields(store.offers[offerIdx]);

    const localVisitorExpiries: Record<string, string> = {};
    if (offer.countdownMode === 'evergreen_visitor') {
      const cleanKey = sanitizeVisitorKey(params.visitorKey);
      const timerRow = cleanKey
        ? store.visitorTimers.find(
            (t) =>
              t.visitorKey === cleanKey &&
              t.offerId === offer.id &&
              t.timerVersion === (offer.timerVersion ?? 1)
          )
        : undefined;
      if (timerRow) {
        localVisitorExpiries[offer.id] = timerRow.expiresAt;
      } else {
        throw new Error('Visitor session timer not initialized or expired.');
      }
    }

    if (!isOfferCurrentlyLiveInDubai(offer, Date.now(), localVisitorExpiries)) {
      throw new Error('Offer has expired, is paused, or reached its usage limit.');
    }

    const customerRedemptions = store.redemptions.filter(
      (r) =>
        r.offerId === targetOfferId &&
        r.customerIdentifier === customerId &&
        r.status === 'applied'
    ).length;

    if (customerRedemptions >= (offer.perCustomerLimit ?? 1)) {
      throw new Error(
        `Per-customer redemption limit (${offer.perCustomerLimit ?? 1}) reached for this offer.`
      );
    }

    const record: OfferRedemptionRecord = {
      id: idempotencyKey || crypto.randomUUID(),
      offerId: offer.id,
      offerTitle: offer.title,
      couponCode: params.couponCode?.trim().toUpperCase() || offer.couponCode || null,
      bookingReference: bookingRef,
      customerIdentifier: customerId,
      customerEmail: params.customerEmail?.trim().toLowerCase() || null,
      packageId: params.packageId,
      travelDate: params.travelDate,
      adults: Math.max(1, Math.floor(params.adults)),
      children: Math.max(0, Math.floor(params.children || 0)),
      originalAmountAed: validation.baselineTotalAed,
      discountAmountAed: validation.savingsAed,
      finalAmountAed: validation.finalTotalAed,
      status: 'applied',
      redeemedAt: new Date().toISOString(),
    };

    const nextUses = (offer.currentUses ?? 0) + 1;
    store.offers[offerIdx] = syncDynamicOfferFields({
      ...offer,
      currentUses: nextUses,
      updatedAt: new Date().toISOString(),
    });
    store.redemptions.unshift(record);
    writeLocalStore(store);
    broadcastOffersUpdated();

    return { redemption: record, validation };
  });
}

export async function recordOfferAnalyticsEvent(params: {
  offerId: string;
  eventType: 'impression' | 'click' | 'eligibility_check' | 'checkout_apply';
  position?: string;
  packageId?: string;
}): Promise<void> {
  const validTypes = ['impression', 'click', 'eligibility_check', 'checkout_apply'];
  if (!validTypes.includes(params.eventType)) return;

  const sb = getSupabaseAdminClient();
  if (sb) {
    await sb.from('offer_analytics_events').insert({
      offer_id: params.offerId,
      event_type: params.eventType,
      position: params.position || null,
      package_id: params.packageId || null,
    });
    return;
  }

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
  const sb = getSupabaseAdminClient();

  let redemptions: OfferRedemptionRecord[] = [];
  let events: StoredAnalyticsEvent[] = [];

  if (sb) {
    const [{ data: rdRows }, { data: evRows }] = await Promise.all([
      sb
        .from('offer_redemptions')
        .select('*')
        .order('redeemed_at', { ascending: false })
        .limit(100),
      sb
        .from('offer_analytics_events')
        .select('id, offer_id, event_type, position, package_id, created_at')
        .order('created_at', { ascending: false })
        .limit(5000),
    ]);

    redemptions = (rdRows || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      offerId: String(r.offer_id),
      offerTitle: allOffers.find((o) => o.id === r.offer_id)?.title,
      couponCode: r.coupon_code ? String(r.coupon_code) : null,
      bookingReference: String(r.booking_reference),
      customerIdentifier: maskIdentifier(String(r.customer_identifier)),
      customerEmail: r.customer_email ? maskIdentifier(String(r.customer_email)) : null,
      packageId: String(r.package_id),
      travelDate: String(r.travel_date),
      adults: Number(r.adults) || 1,
      children: Number(r.children) || 0,
      originalAmountAed: Number(r.original_amount_aed) || 0,
      discountAmountAed: Number(r.discount_amount_aed) || 0,
      finalAmountAed: Number(r.final_amount_aed) || 0,
      status: (r.status as 'applied' | 'reversed' | 'cancelled') || 'applied',
      redeemedAt: String(r.redeemed_at),
    }));

    events = (evRows || []).map((e: Record<string, unknown>) => ({
      id: String(e.id),
      offerId: String(e.offer_id),
      eventType: e.event_type as StoredAnalyticsEvent['eventType'],
      position: e.position ? String(e.position) : undefined,
      packageId: e.package_id ? String(e.package_id) : undefined,
      createdAt: String(e.created_at),
    }));
  } else {
    const store = readLocalStore();
    redemptions = store.redemptions.slice(0, 100).map((r) => ({
      ...r,
      customerIdentifier: maskIdentifier(r.customerIdentifier),
      customerEmail: r.customerEmail ? maskIdentifier(r.customerEmail) : null,
    }));
    events = store.analyticsEvents;
  }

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
// Secure Banner Upload (Magic-byte + Size + Confinement Checked)
// ============================================================================

function detectImageExtension(buf: Buffer, declaredMime: string): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff && declaredMime === 'image/jpeg') {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    declaredMime === 'image/png'
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP' &&
    declaredMime === 'image/webp'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (
    buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
    (buf.subarray(8, 12).toString('ascii') === 'avif' ||
      buf.subarray(8, 12).toString('ascii') === 'avis') &&
    declaredMime === 'image/avif'
  ) {
    return { ext: 'avif', mime: 'image/avif' };
  }
  return null;
}

export async function uploadOfferBannerImage(params: {
  mimeType: string;
  dataBase64: string;
}): Promise<{ url: string }> {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  const mimeType = (params.mimeType || '').trim().toLowerCase();
  if (!allowedMimes.includes(mimeType)) {
    throw new Error('Only JPEG, PNG, WebP, or AVIF images are allowed.');
  }

  const cleanBase64 = (params.dataBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    throw new Error('Banner image must be non-empty and under 5 MB.');
  }

  const detected = detectImageExtension(buffer, mimeType);
  if (!detected) {
    throw new Error('Uploaded file bytes do not match the declared image format.');
  }

  const objectName = `banner-${crypto.randomUUID()}.${detected.ext}`;
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.storage
      .from('offer-banners')
      .upload(objectName, buffer, {
        contentType: detected.mime,
        upsert: false,
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    const { data } = sb.storage.from('offer-banners').getPublicUrl(objectName);
    return { url: data.publicUrl };
  }

  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  const resolvedDest = path.resolve(UPLOAD_ROOT, objectName);
  if (!resolvedDest.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error('Invalid upload destination path.');
  }
  fs.writeFileSync(resolvedDest, buffer);
  return { url: `/uploads/offer-banners/${objectName}` };
}

// ============================================================================
// Admin Authentication (Supabase Auth JWT OR Local Scrypt + HMAC Token)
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

export function getAdminAuthStatus() {
  const sbConfigured = isSupabaseServerEnabled();
  if (sbConfigured) {
    return {
      mode: 'supabase' as const,
      needsFirstRunSetup: false,
      envPasscodeConfigured: false,
    };
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const store = readLocalStore();
  const hasStoredClaim = Boolean(store.adminCredential?.hash);
  return {
    mode: 'local' as const,
    needsFirstRunSetup: !envPass && !hasStoredClaim,
    envPasscodeConfigured: Boolean(envPass),
  };
}

export async function setupLocalAdminPasscode(passcode: string): Promise<{ token: string }> {
  if (isSupabaseServerEnabled()) {
    throw new Error('Local setup is disabled while Supabase Authentication is active.');
  }
  if (process.env.ADMIN_PASSCODE?.trim()) {
    throw new Error('ADMIN_PASSCODE is already configured via environment variable.');
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 8) {
    throw new Error('Admin passcode must be at least 8 characters.');
  }

  return withStoreLock(async () => {
    const store = readLocalStore();
    if (store.adminCredential?.hash) {
      throw new Error('Admin passcode is already initialized. Please sign in.');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeScrypt(trimmed, salt).toString('hex');
    store.adminCredential = {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);

    const token = signLocalAdminToken({
      sub: 'local-admin',
      role: 'super_admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    return { token };
  });
}

export function verifyLocalAdminLogin(passcode: string): { token: string } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const attempt = passcode.trim();
  if (!attempt) {
    throw new Error('Passcode is required.');
  }

  if (envPass) {
    const aBuf = Buffer.from(attempt);
    const bBuf = Buffer.from(envPass);
    if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
      throw new Error('Invalid admin passcode.');
    }
    return {
      token: signLocalAdminToken({
        sub: 'env-admin',
        role: 'super_admin',
        exp: Date.now() + 24 * 60 * 60 * 1000,
      }),
    };
  }

  const store = readLocalStore();
  if (!store.adminCredential?.salt || !store.adminCredential?.hash) {
    throw new Error('Admin passcode has not been initialized yet.');
  }

  const derived = hashPasscodeScrypt(attempt, store.adminCredential.salt);
  const storedBuf = Buffer.from(store.adminCredential.hash, 'hex');
  if (derived.length !== storedBuf.length || !crypto.timingSafeEqual(derived, storedBuf)) {
    throw new Error('Invalid admin passcode.');
  }

  return {
    token: signLocalAdminToken({
      sub: 'local-admin',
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
  if (!token) return null;

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data: userData, error } = await sb.auth.getUser(token);
    if (error || !userData?.user) return null;
    const { data: adminRow } = await sb
      .from('admin_users')
      .select('user_id, email, role, is_active')
      .eq('user_id', userData.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (!adminRow) return null;
    return {
      id: String(adminRow.user_id),
      email: String(adminRow.email),
      role: (adminRow.role as AuthenticatedAdmin['role']) || 'offer_admin',
      authMode: 'supabase',
    };
  }

  const local = verifyLocalAdminToken(token);
  if (!local) return null;
  return {
    id: local.sub,
    email: 'admin@local-preview',
    role: local.role,
    authMode: 'local',
  };
}

export function registerOfferApiRoutes(app: import('express').Express) {
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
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
        realtimeSource: isSupabaseServerEnabled() ? 'supabase' : 'sse',
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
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
      res.status(400).json({ error: (err as Error).message });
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
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/offers/redeem', async (req, res) => {
    try {
      const body = req.body || {};
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const result = await redeemOfferServerSide({
        offerId: String(body.offerId || ''),
        bookingReference: String(body.bookingReference || ''),
        customerIdentifier: String(body.customerIdentifier || ''),
        customerEmail: body.customerEmail ? String(body.customerEmail) : undefined,
        packageId: String(body.packageId || ''),
        travelDate: String(body.travelDate || getDubaiDateIso()),
        adults: Number(body.adults) || 1,
        children: Number(body.children) || 0,
        childrenAges: Array.isArray(body.childrenAges) ? body.childrenAges : [],
        privateVehicle: Boolean(body.privateVehicle),
        addOnIds: Array.isArray(body.addOnIds) ? body.addOnIds : [],
        couponCode: body.couponCode ? String(body.couponCode) : undefined,
        idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : undefined,
        visitorKey,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(409).json({ error: (err as Error).message });
    }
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

  app.post('/api/admin/auth/setup', async (req, res) => {
    try {
      const status = getAdminAuthStatus();
      if (!status.needsFirstRunSetup) {
        return res.status(409).json({ error: 'Admin access is already configured.' });
      }
      const { token } = await setupLocalAdminPasscode(String(req.body?.passcode || ''));
      res.status(201).json({ token, mode: 'local', role: 'super_admin' });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/auth/login', (req, res) => {
    try {
      if (isSupabaseServerEnabled()) {
        return res.status(400).json({
          error: 'Supabase Auth is active; authenticate directly via Supabase email/password.',
        });
      }
      const { token } = verifyLocalAdminLogin(String(req.body?.passcode || ''));
      res.json({ token, mode: 'local', role: 'super_admin' });
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  });

  // Admin Protected Middleware
  const requireAdminRead = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (!admin) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  const requireAdminWrite = async (req: Request, res: Response, next: NextFunction) => {
    const admin = await authenticateAdminRequest(req);
    if (!admin) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    if (admin.role === 'analyst') {
      return res.status(403).json({ error: 'Insufficient permissions to modify offers.' });
    }
    (req as Request & { admin?: AuthenticatedAdmin }).admin = admin;
    next();
  };

  app.get('/api/admin/offers', requireAdminRead, async (_req, res) => {
    try {
      const offers = await getAdminAllOffers();
      res.json({ offers, dubaiDate: getDubaiDateIso() });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/offers', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const offer = await upsertOfferRecord(req.body || {}, undefined, admin?.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/offers/:id', requireAdminWrite, async (req, res) => {
    try {
      const offer = await upsertOfferRecord(req.body || {}, req.params.id);
      res.json({ offer });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/offers/:id/status', requireAdminWrite, async (req, res) => {
    try {
      const offer = await updateOfferStatusRecord(req.params.id, req.body?.status);
      res.json({ offer });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/offers/:id/duplicate', requireAdminWrite, async (req, res) => {
    try {
      const offer = await duplicateOfferRecord(req.params.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/offers/:id', requireAdminWrite, async (req, res) => {
    try {
      await deleteOfferRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/offers/upload-banner', requireAdminWrite, async (req, res) => {
    try {
      const { mimeType, dataBase64 } = req.body || {};
      const result = await uploadOfferBannerImage({
        mimeType: String(mimeType || ''),
        dataBase64: String(dataBase64 || ''),
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/analytics', requireAdminRead, async (_req, res) => {
    try {
      const dashboard = await getAdminAnalyticsDashboard();
      res.json(dashboard);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Promotion Visibility & Featured Offer Settings
  app.get('/api/admin/settings', requireAdminRead, async (_req, res) => {
    try {
      const settings = await getPromotionSettings();
      res.json({ settings });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/settings', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updatePromotionSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Admin Testimonials CRUD
  app.get('/api/admin/testimonials', requireAdminRead, async (_req, res) => {
    try {
      const testimonials = await getAdminAllTestimonials();
      res.json({ testimonials });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/testimonials', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const testimonial = await upsertTestimonialRecord(req.body || {}, undefined, admin?.id);
      res.status(201).json({ testimonial });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/testimonials/:id', requireAdminWrite, async (req, res) => {
    try {
      const testimonial = await upsertTestimonialRecord(req.body || {}, req.params.id);
      res.json({ testimonial });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/testimonials/:id/publish', requireAdminWrite, async (req, res) => {
    try {
      const testimonial = await toggleTestimonialPublishedRecord(
        req.params.id,
        Boolean(req.body?.isPublished)
      );
      res.json({ testimonial });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/testimonials/:id', requireAdminWrite, async (req, res) => {
    try {
      await deleteTestimonialRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ============================================================================
  // Scratch & Win Public & Admin API Endpoints
  // ============================================================================

  app.get('/api/scratch/state', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.query?.visitorKey);
      const state = await getScratchPublicState(visitorKey);
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scratch/reveal', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const state = await revealScratchReward(visitorKey);
      res.status(201).json(state);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scratch/validate', async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const result = await validateOfferSelection({ ...(req.body || {}), visitorKey });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scratch/redeem', async (req, res) => {
    try {
      const body = req.body || {};
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const result = await redeemOfferServerSide({
        offerId: String(body.offerId || ''),
        bookingReference: String(body.bookingReference || ''),
        customerIdentifier: String(body.customerIdentifier || ''),
        customerEmail: body.customerEmail ? String(body.customerEmail) : undefined,
        packageId: String(body.packageId || ''),
        travelDate: String(body.travelDate || getDubaiDateIso()),
        adults: Number(body.adults) || 1,
        children: Number(body.children) || 0,
        childrenAges: Array.isArray(body.childrenAges) ? body.childrenAges : [],
        privateVehicle: Boolean(body.privateVehicle),
        addOnIds: Array.isArray(body.addOnIds) ? body.addOnIds : [],
        couponCode: body.couponCode ? String(body.couponCode) : undefined,
        idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : undefined,
        visitorKey,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(409).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/scratch', requireAdminRead, async (_req, res) => {
    try {
      const overview = await getScratchAdminOverview();
      res.json(overview);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/scratch/settings', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updateScratchSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/scratch/rewards', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const reward = await upsertScratchReward(req.body || {}, undefined, admin?.id);
      res.status(201).json({ reward });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/scratch/rewards/:id', requireAdminWrite, async (req, res) => {
    try {
      const reward = await upsertScratchReward(req.body || {}, req.params.id);
      res.json({ reward });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/scratch/rewards/:id', requireAdminWrite, async (req, res) => {
    try {
      await deleteScratchReward(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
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
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/support-inquiries', async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await createSupportInquiry(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: (err as Error).message });
    }
  });

  app.get('/api/reviews', async (_req, res) => {
    try {
      const data = await getPublicApprovedReviews();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/reviews', async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await submitPublicCustomerReview(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/bookings', requireAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminBookingsAndCustomers();
      res.json(overview);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/bookings/:id', requireAdminWrite, async (req, res) => {
    try {
      const booking = await updateAdminBooking(req.params.id, req.body || {});
      res.json({ booking });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/support', requireAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminSupportInquiries();
      res.json(overview);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/support/:id', requireAdminWrite, async (req, res) => {
    try {
      const inquiry = await updateAdminSupportInquiry(req.params.id, req.body || {});
      res.json({ inquiry });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/reviews', requireAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminCustomerReviews();
      res.json(overview);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/reviews/import', requireAdminWrite, async (req, res) => {
    try {
      const result = await importAdminCustomerReviews(req.body || {});
      res.status(201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/reviews/:id', requireAdminWrite, async (req, res) => {
    try {
      const review = await updateAdminCustomerReview(req.params.id, req.body || {});
      res.json({ review });
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdminWrite, async (req, res) => {
    try {
      await deleteAdminCustomerReview(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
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
        realtimeSource: isSupabaseServerEnabled() ? 'supabase' : 'sse',
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/packages', requireAdminRead, async (_req, res) => {
    try {
      const [packages, overrides] = await Promise.all([
        getEffectivePackages(),
        getPackageOverridesList(),
      ]);
      res.json({ packages, overrides });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/packages/:id', requireAdminWrite, async (req, res) => {
    try {
      const result = await upsertPackageOverrideRecord(req.params.id, req.body || {});
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/site-settings', requireAdminRead, async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      res.json({ settings });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/site-settings', requireAdminWrite, async (req, res) => {
    try {
      const admin = (req as Request & { admin?: AuthenticatedAdmin }).admin;
      const settings = await updateWebsiteSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/notifications', requireAdminRead, async (_req, res) => {
    try {
      const result = await getAdminNotifications();
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/notifications/read-all', requireAdminWrite, async (_req, res) => {
    try {
      await markAllNotificationsRead();
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/admin/notifications/:id', requireAdminWrite, async (req, res) => {
    try {
      const notification = await markNotificationRead(
        req.params.id,
        req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true
      );
      res.json({ notification });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/reports/revenue', requireAdminRead, async (_req, res) => {
    try {
      const report = await getAdminRevenueReport();
      res.json(report);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });
}

// ============================================================================
// Bookings & Support CRM Implementation (Supabase + Local Store)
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

function mapSupabaseBooking(row: Record<string, unknown>): BookingRecord {
  const rawAddons = Array.isArray(row.selected_addons) ? row.selected_addons : [];
  const selectedAddOns: BookingAddOnItem[] = rawAddons.map((item) => {
    const rec = item as Record<string, unknown>;
    return {
      id: String(rec.id || ''),
      name: String(rec.name || ''),
      priceAed: Number(rec.priceAed ?? rec.price_aed ?? 0),
    };
  });

  return {
    id: String(row.id),
    bookingReference: String(row.booking_reference),
    packageId: String(row.package_id),
    packageName: String(row.package_name),
    travelDate: String(row.travel_date),
    preferredTime: String(row.preferred_time || ''),
    adults: Number(row.adults || 1),
    smallChildren: Number(row.small_children || 0),
    olderChildren: Number(row.older_children || 0),
    privateVehicle: Boolean(row.private_vehicle),
    vehiclesCount: Number(row.vehicles_count || 1),
    selectedAddOns,
    pickupLocation: String(row.pickup_location || ''),
    pickupDetails: String(row.pickup_details || ''),
    specialRequests: String(row.special_requests || ''),
    customerName: String(row.customer_name || ''),
    customerPhone: String(row.customer_phone || ''),
    customerEmail: String(row.customer_email || ''),
    originalAmountAed: Number(row.original_amount_aed || 0),
    packageDiscountAed: Number(row.package_discount_aed || 0),
    promoDiscountAed: Number(row.promo_discount_aed || 0),
    finalAmountAed: Number(row.final_amount_aed || 0),
    appliedOfferId: row.applied_offer_id ? String(row.applied_offer_id) : null,
    appliedOfferTitle: row.applied_offer_title ? String(row.applied_offer_title) : null,
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    scratchClaimId: row.scratch_claim_id ? String(row.scratch_claim_id) : null,
    bookingStatus: (VALID_BOOKING_STATUSES.includes(row.booking_status as BookingOrderStatus)
      ? row.booking_status
      : 'pending') as BookingOrderStatus,
    paymentStatus: (VALID_PAYMENT_STATUSES.includes(row.payment_status as BookingPaymentStatus)
      ? row.payment_status
      : 'unpaid') as BookingPaymentStatus,
    paymentMethod: (VALID_PAYMENT_METHODS.includes(row.payment_method as BookingPaymentMethod)
      ? row.payment_method
      : 'pay_on_pickup') as BookingPaymentMethod,
    bookingChannel:
      row.booking_channel === 'whatsapp_inquiry' ||
      (row.booking_channel === undefined && Boolean(row.whatsapp_dispatched))
        ? 'whatsapp_inquiry'
        : 'direct_request',
    clientRequestId: row.client_request_id ? String(row.client_request_id) : null,
    visitorKey: row.visitor_key ? String(row.visitor_key) : null,
    adminNotes: String(row.admin_notes || ''),
    whatsappDispatched: Boolean(row.whatsapp_dispatched),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSupabaseSupportInquiry(row: Record<string, unknown>): SupportInquiryRecord {
  const id = String(row.id);
  const createdAt = String(row.created_at || new Date().toISOString());
  return {
    id,
    inquiryReference: row.inquiry_reference
      ? String(row.inquiry_reference)
      : generateInquiryReference(id, createdAt),
    source: row.source === 'contact' ? 'contact' : 'support',
    customerName: String(row.customer_name || ''),
    customerEmail: String(row.customer_email || ''),
    customerPhone: String(row.customer_phone || ''),
    topic: String(row.topic || 'General Inquiry'),
    message: String(row.message || ''),
    status: (VALID_SUPPORT_STATUSES.includes(row.status as SupportInquiryStatus)
      ? row.status
      : 'new') as SupportInquiryStatus,
    adminReply: String(row.admin_reply || ''),
    createdAt,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function generateBookingReference(): string {
  const datePart = getDubaiDateIso().replace(/-/g, '').slice(2);
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DXB-${datePart}-${randPart}`;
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
  const effectivePackages = await getEffectivePackages();
  const pkg = effectivePackages.find(
    (p) => p.id === params.packageId || p.slug === params.packageId
  );
  if (!pkg) {
    throw new Error('Please choose a valid Dubai desert safari package.');
  }

  const customerName = String(params.customerName || '').trim().slice(0, 120);
  const customerPhone = String(params.customerPhone || '').trim().slice(0, 60);
  const customerEmail = String(params.customerEmail || '').trim().slice(0, 160);
  const pickupLocation = String(params.pickupLocation || '').trim().slice(0, 220);

  if (customerName.length < 2) {
    throw new Error('Guest full name is required (minimum 2 characters).');
  }
  if (customerPhone.length < 6) {
    throw new Error('A valid WhatsApp or mobile phone number is required.');
  }
  if (pickupLocation.length < 2) {
    throw new Error('Please provide your Dubai pickup hotel, residence, or landmark.');
  }

  const bookingChannel: 'direct_request' | 'whatsapp_inquiry' =
    params.bookingChannel === 'whatsapp_inquiry' || params.whatsappDispatched === true
      ? 'whatsapp_inquiry'
      : 'direct_request';
  const whatsappDispatched = bookingChannel === 'whatsapp_inquiry';
  const clientRequestId = String(params.clientRequestId || '')
    .trim()
    .slice(0, 100);

  const travelDate =
    params.travelDate && /^\d{4}-\d{2}-\d{2}$/.test(params.travelDate)
      ? params.travelDate
      : getDubaiDateIso();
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
  const validAddOnMap = new Map([...pkg.addOns, ...SHARED_ADD_ONS].map((a) => [a.id, a]));
  const normalizedAddOnIds = Array.from(new Set(requestedAddOns)).filter((id) => validAddOnMap.has(id));
  const selectedAddOns: BookingAddOnItem[] = normalizedAddOnIds.map((id) => {
    const item = validAddOnMap.get(id)!;
    return { id: item.id, name: item.name, priceAed: item.priceAed };
  });

  const cleanCoupon = String(params.couponCode || '').trim().toUpperCase();
  const visitorTimers = params.visitorKey
    ? await getOrCreateVisitorOfferTimers(params.visitorKey)
    : {};
  const visitorExpiries = timersToExpiryMap(visitorTimers);

  const sb = getSupabaseAdminClient();
  if (clientRequestId) {
    if (sb) {
      const { data: existingRow } = await sb
        .from('bookings')
        .select('*')
        .eq('client_request_id', clientRequestId)
        .maybeSingle();
      if (existingRow) {
        const existingPricing = calculateBookingPrice({
          pkg,
          adults,
          children,
          childrenAges,
          privateVehicle,
          addOnIds: normalizedAddOnIds,
          offers: [],
          referenceDateIso: travelDate,
        });
        return {
          booking: mapSupabaseBooking(existingRow as Record<string, unknown>),
          pricing: existingPricing,
          deduplicated: true,
        };
      }
    } else {
      const existingLocal = readLocalStore().bookings.find(
        (b) => b.clientRequestId && b.clientRequestId === clientRequestId
      );
      if (existingLocal) {
        const existingPricing = calculateBookingPrice({
          pkg,
          adults,
          children,
          childrenAges,
          privateVehicle,
          addOnIds: normalizedAddOnIds,
          offers: [],
          referenceDateIso: travelDate,
        });
        return {
          booking: existingLocal,
          pricing: existingPricing,
          deduplicated: true,
        };
      }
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

  if (cleanCoupon && pricing.couponStatus === 'invalid') {
    throw new Error(`Coupon "${cleanCoupon}" is expired, inactive, or not valid for this booking.`);
  }

  const bookingReference = generateBookingReference();
  const shouldRedeemOffer = Boolean(pricing.appliedOfferId && pricing.promotionalSavingsAed > 0);

  if (shouldRedeemOffer) {
    await redeemOfferServerSide({
      offerId: pricing.appliedOfferId!,
      bookingReference,
      customerIdentifier: customerPhone || customerEmail,
      customerEmail: customerEmail || undefined,
      packageId: pkg.id,
      travelDate,
      adults,
      children,
      childrenAges,
      privateVehicle,
      addOnIds: normalizedAddOnIds,
      couponCode: pricing.appliedCouponCode || cleanCoupon || undefined,
      visitorKey: params.visitorKey,
    });
  }

  const nowIso = new Date().toISOString();
  const originalGrossAed = pricing.originalTotalAed + pricing.addOnsTotalAed;

  if (sb) {
    const insertRow: Record<string, unknown> = {
      booking_reference: bookingReference,
      package_id: pkg.id,
      package_name: pkg.name,
      travel_date: travelDate,
      preferred_time: String(params.preferredTime || pkg.pickupTiming || '').slice(0, 120),
      adults,
      small_children: smallChildren,
      older_children: olderChildren,
      private_vehicle: pricing.isFixedPackage ? true : privateVehicle,
      vehicles_count: pricing.vehiclesCount,
      selected_addons: selectedAddOns,
      pickup_location: pickupLocation,
      pickup_details: String(params.pickupDetails || '').trim().slice(0, 240),
      special_requests: String(params.specialRequests || '').trim().slice(0, 800),
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail,
      original_amount_aed: originalGrossAed,
      package_discount_aed: pricing.packageDiscountAed,
      promo_discount_aed: pricing.promotionalSavingsAed,
      final_amount_aed: pricing.finalTotalAed,
      applied_offer_id: pricing.appliedOfferId,
      applied_offer_title: pricing.appliedOfferTitle,
      coupon_code: pricing.appliedCouponCode || (cleanCoupon || null),
      scratch_claim_id: scratchMatch.claim?.id || null,
      booking_status: 'pending',
      payment_status: 'unpaid',
      payment_method: 'pay_on_pickup',
      booking_channel: bookingChannel,
      client_request_id: clientRequestId || null,
      visitor_key: params.visitorKey || null,
      admin_notes: '',
      whatsapp_dispatched: whatsappDispatched,
    };

    const { data, error } = await sb
      .from('bookings')
      .insert(insertRow)
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(error?.message || 'Unable to save booking record.');
    }
    return {
      booking: mapSupabaseBooking(data as Record<string, unknown>),
      pricing,
    };
  }

  const booking = await withStoreLock(async () => {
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
      packageDiscountAed: pricing.packageDiscountAed,
      promoDiscountAed: pricing.promotionalSavingsAed,
      finalAmountAed: pricing.finalTotalAed,
      appliedOfferId: pricing.appliedOfferId,
      appliedOfferTitle: pricing.appliedOfferTitle,
      couponCode: pricing.appliedCouponCode || (cleanCoupon || null),
      scratchClaimId: scratchMatch.claim?.id || null,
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
    store.bookings.unshift(record);
    appendLocalNotification(store, {
      type: 'booking',
      title: `New ${bookingChannel === 'whatsapp_inquiry' ? 'WhatsApp' : 'Direct'} booking ${bookingReference}`,
      message: `${customerName} booked ${pkg.name} for ${travelDate} (AED ${pricing.finalTotalAed.toLocaleString('en-US')}).`,
      relatedId: record.id,
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return record;
  });

  return { booking, pricing };
}

function aggregateCustomersFromBookings(bookings: BookingRecord[]): CustomerSummaryRecord[] {
  const byKey = new Map<string, CustomerSummaryRecord>();

  for (const b of bookings) {
    const phoneKey = b.customerPhone.replace(/\D/g, '');
    const emailKey = b.customerEmail.trim().toLowerCase();
    const key = phoneKey.length >= 6 ? `tel:${phoneKey}` : emailKey ? `mail:${emailKey}` : `name:${b.customerName.toLowerCase()}`;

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
      if (b.createdAt > existing.lastBookedAt) existing.lastBookedAt = b.createdAt;
      if (!existing.customerEmail && b.customerEmail) existing.customerEmail = b.customerEmail;
      existing.bookingReferences.push(b.bookingReference);
    }
  }

  return Array.from(byKey.values()).sort((a, b) => b.lastBookedAt.localeCompare(a.lastBookedAt));
}

export async function getAdminBookingsAndCustomers() {
  const sb = getSupabaseAdminClient();
  let bookings: BookingRecord[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) {
      throw new Error(error.message);
    }
    bookings = (data || []).map((row) => mapSupabaseBooking(row as Record<string, unknown>));
  } else {
    bookings = [...readLocalStore().bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('bookings')
      .update(updates)
      .eq('id', cleanId)
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(error?.message || 'Booking record not found.');
    }
    return mapSupabaseBooking(data as Record<string, unknown>);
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
  const sb = getSupabaseAdminClient();

  if (sb) {
    if (clientRequestId) {
      const { data: existingByReq } = await sb
        .from('support_inquiries')
        .select('*')
        .eq('client_request_id', clientRequestId)
        .maybeSingle();
      if (existingByReq) {
        return {
          inquiry: mapSupabaseSupportInquiry(existingByReq as Record<string, unknown>),
          duplicatePrevented: true,
        };
      }
    }

    if (source === 'contact') {
      const { data: recentDup } = await sb
        .from('support_inquiries')
        .select('id, inquiry_reference, created_at')
        .eq('submitted_hash', submittedHash)
        .gte('created_at', dedupeWindowCutoffIso)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (recentDup) {
        const ref = recentDup.inquiry_reference
          ? String(recentDup.inquiry_reference)
          : generateInquiryReference(String(recentDup.id), String(recentDup.created_at));
        throw new InquiryApiError(
          `This inquiry was already submitted (Reference: ${ref}). Our team has received your message.`,
          409
        );
      }
    }

    const inquiryReference = generateInquiryReference();
    const { data, error } = await sb
      .from('support_inquiries')
      .insert({
        inquiry_reference: inquiryReference,
        source,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        topic,
        message,
        status: 'new',
        admin_reply: '',
        submitted_hash: submittedHash,
        client_request_id: clientRequestId || null,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new InquiryApiError(error?.message || 'Unable to save inquiry.', 400);
    }
    const mapped = mapSupabaseSupportInquiry(data as Record<string, unknown>);
    broadcastOffersUpdated();
    return { inquiry: mapped };
  }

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
  const sb = getSupabaseAdminClient();
  let inquiries: SupportInquiryRecord[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('support_inquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);
    if (error) {
      throw new Error(error.message);
    }
    inquiries = (data || []).map((row) => mapSupabaseSupportInquiry(row as Record<string, unknown>));
  } else {
    inquiries = [...readLocalStore().supportInquiries]
      .map((item) => ({
        ...item,
        inquiryReference: item.inquiryReference || generateInquiryReference(item.id, item.createdAt),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('support_inquiries')
      .update(updates)
      .eq('id', cleanId)
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(error?.message || 'Inquiry record not found.');
    }
    broadcastOffersUpdated();
    return mapSupabaseSupportInquiry(data as Record<string, unknown>);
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
// Customer Reviews Moderation, Import & Public Read (Supabase + Local Store)
// ============================================================================

const VALID_REVIEW_SOURCES: CustomerReviewSource[] = ['company', 'google'];
const VALID_REVIEW_STATUSES: CustomerReviewStatus[] = ['pending', 'approved', 'rejected'];
const MAX_FEATURED_REVIEWS = 5;

function mapSupabaseCustomerReview(row: Record<string, unknown>): CustomerReview {
  const srcRaw = String(row.source || 'company');
  const statusRaw = String(row.status || 'pending');
  const submittedAt = String(row.submitted_at || row.created_at || new Date().toISOString());
  return {
    id: String(row.id),
    customerName: String(row.customer_name || ''),
    customerLocation: row.customer_location ? String(row.customer_location) : undefined,
    source: (VALID_REVIEW_SOURCES.includes(srcRaw as CustomerReviewSource)
      ? srcRaw
      : 'company') as CustomerReviewSource,
    status: (VALID_REVIEW_STATUSES.includes(statusRaw as CustomerReviewStatus)
      ? statusRaw
      : 'pending') as CustomerReviewStatus,
    isFeatured: Boolean(row.is_featured),
    rating: Math.min(5, Math.max(1, Math.round(Number(row.rating) || 5))),
    reviewText: String(row.review_text || ''),
    bookingReference: row.booking_reference ? String(row.booking_reference) : undefined,
    packageId: row.package_id ? String(row.package_id) : undefined,
    packageName: row.package_name ? String(row.package_name) : undefined,
    travelDate: row.travel_date ? String(row.travel_date) : undefined,
    travelerType: row.traveler_type ? String(row.traveler_type) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    isVerifiedBooking: Boolean(row.is_verified_booking),
    importedByAdmin: Boolean(row.imported_by_admin),
    submittedAt,
    createdAt: String(row.created_at || submittedAt),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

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
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 4_500_000;
  }
  return isValidSafeAssetOrHttpUrl(trimmed);
}

async function verifyBookingReferenceInLedger(ref: string | undefined): Promise<boolean> {
  if (!ref) return false;
  const clean = ref.trim().toUpperCase();
  if (!clean) return false;
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data } = await sb
      .from('bookings')
      .select('id')
      .ilike('booking_reference', clean)
      .limit(1)
      .maybeSingle();
    if (data?.id) return true;
  } else {
    const store = readLocalStore();
    if (store.bookings.some((b) => b.bookingReference.toUpperCase() === clean)) {
      return true;
    }
  }
  return /^(DXB|DDST)-[A-Z0-9-]{4,}$/.test(clean);
}

export async function getPublicApprovedReviews() {
  const sb = getSupabaseAdminClient();
  let approved: CustomerReview[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('customer_reviews')
      .select('*')
      .eq('status', 'approved')
      .order('submitted_at', { ascending: false })
      .limit(300);
    if (!error && data) {
      approved = data.map((row) => mapSupabaseCustomerReview(row as Record<string, unknown>));
    }
  } else {
    approved = readLocalStore()
      .reviews.map(normalizeLocalReview)
      .filter((r) => r.status === 'approved');
  }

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
    throw new InquiryApiError('Uploaded photo must be a valid JPG, PNG, or WebP image.', 400);
  }

  const isVerifiedBooking = await verifyBookingReferenceInLedger(bookingReference);
  const nowIso = new Date().toISOString();
  const sb = getSupabaseAdminClient();

  if (sb) {
    if (clientRequestId) {
      const { data: existing } = await sb
        .from('customer_reviews')
        .select('*')
        .eq('client_request_id', clientRequestId)
        .maybeSingle();
      if (existing) {
        const mapped = mapSupabaseCustomerReview(existing as Record<string, unknown>);
        return {
          ok: true,
          status: 'pending',
          review: mapped,
          isVerifiedBooking: mapped.isVerifiedBooking,
          duplicatePrevented: true,
        };
      }
    }

    const { data, error } = await sb
      .from('customer_reviews')
      .insert({
        customer_name: customerName,
        customer_location: customerLocation,
        source: 'company',
        status: 'pending',
        is_featured: false,
        rating,
        review_text: reviewText,
        booking_reference: bookingReference || null,
        package_id: packageId || null,
        package_name: packageName || null,
        travel_date: travelDate || null,
        traveler_type: travelerType || null,
        photo_url: photoUrl || null,
        is_verified_booking: isVerifiedBooking,
        imported_by_admin: false,
        submitted_at: nowIso,
        client_request_id: clientRequestId || null,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new InquiryApiError(error?.message || 'Unable to save review.', 400);
    }
    broadcastOffersUpdated();
    return {
      ok: true,
      status: 'pending',
      review: mapSupabaseCustomerReview(data as Record<string, unknown>),
      isVerifiedBooking,
    };
  }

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
          review: existing,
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
      review: record,
      isVerifiedBooking,
    };
  });
}

export async function getAdminCustomerReviews() {
  const sb = getSupabaseAdminClient();
  let reviews: CustomerReview[] = [];

  if (sb) {
    const { data, error } = await sb
      .from('customer_reviews')
      .select('*')
      .order('submitted_at', { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    reviews = (data || []).map((row) => mapSupabaseCustomerReview(row as Record<string, unknown>));
  } else {
    reviews = sortReviewsBySubmittedDesc(readLocalStore().reviews.map(normalizeLocalReview));
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const rows = normalizedBatch.map((r) => ({
      customer_name: r.customerName,
      customer_location: r.customerLocation || '',
      source: r.source,
      status: 'approved',
      is_featured: r.isFeatured,
      rating: r.rating,
      review_text: r.reviewText,
      booking_reference: r.bookingReference || null,
      package_id: r.packageId || null,
      package_name: r.packageName || null,
      travel_date: r.travelDate || null,
      traveler_type: r.travelerType || null,
      photo_url: null,
      is_verified_booking: r.isVerifiedBooking,
      imported_by_admin: true,
      submitted_at: r.submittedAt,
    }));
    const { data, error } = await sb.from('customer_reviews').insert(rows).select('*');
    if (error || !data) {
      throw new InquiryApiError(error?.message || 'Unable to import reviews.', 400);
    }
    broadcastOffersUpdated();
    const imported = data.map((row) => mapSupabaseCustomerReview(row as Record<string, unknown>));
    return { imported, count: imported.length };
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('customer_reviews')
      .update({
        status: nextStatus,
        is_featured: nextFeatured,
        source: nextSource,
        customer_name: nextName,
        customer_location: nextLocation,
        rating: nextRating,
        review_text: nextText,
        submitted_at: nextSubmittedAt,
        is_verified_booking: nextVerified,
      })
      .eq('id', cleanId)
      .select('*')
      .single();
    if (error || !data) {
      throw new InquiryApiError(error?.message || 'Unable to update review.', 400);
    }
    broadcastOffersUpdated();
    return mapSupabaseCustomerReview(data as Record<string, unknown>);
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('customer_reviews').delete().eq('id', cleanId);
    if (error) throw new Error(error.message);
    broadcastOffersUpdated();
    return;
  }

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

function mapSupabasePackageOverride(row: Record<string, unknown>): PackageOverrideRecord {
  const avail = String(row.availability || 'Daily');
  return {
    id: String(row.id),
    adultPrice: Math.max(1, Math.round(Number(row.adult_price) || 1)),
    sellingPrice:
      row.selling_price !== null && row.selling_price !== undefined
        ? Math.max(0, Math.round(Number(row.selling_price)))
        : null,
    privateVehiclePrice:
      row.private_vehicle_price !== null && row.private_vehicle_price !== undefined
        ? Math.max(0, Math.round(Number(row.private_vehicle_price)))
        : null,
    availability: (VALID_AVAILABILITIES.includes(avail as (typeof VALID_AVAILABILITIES)[number])
      ? avail
      : 'Daily') as PackageOverrideRecord['availability'],
    featured: Boolean(row.featured),
    isPublished: row.is_published !== false,
    sortOrder: Math.round(Number(row.sort_order) || 100),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function getPackageOverridesList(): Promise<PackageOverrideRecord[]> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('safari_packages')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data) {
      return data.map((row) => mapSupabasePackageOverride(row as Record<string, unknown>));
    }
    return [];
  }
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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('safari_packages').upsert(
      {
        id: cleanId,
        slug: basePkg.slug,
        name: basePkg.name,
        category: basePkg.category,
        pricing_mode: basePkg.pricingMode || 'per_person',
        adult_price: override.adultPrice,
        selling_price: override.sellingPrice,
        private_vehicle_price: override.privateVehiclePrice,
        availability: override.availability,
        featured: override.featured,
        is_published: override.isPublished,
        sort_order: override.sortOrder,
        updated_at: override.updatedAt,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
  } else {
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
  }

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
  };
}

export async function getWebsiteSettings(): Promise<SiteSettings> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('site_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) {
      return mergeWebsiteSettings({
        brandName: data.brand_name,
        businessName: data.business_name,
        shortBrandName: data.short_brand_name,
        tagline: data.tagline,
        whatsappNumber: data.whatsapp_number,
        whatsappDisplay: data.whatsapp_display,
        whatsappDefaultMessage: data.whatsapp_default_message,
        phoneNumber: data.phone_number,
        phoneDisplay: data.phone_display,
        businessEmail: data.business_email,
        operatingHours: data.operating_hours,
        locationLabel: data.location_label,
        businessAddress: data.business_address,
        announcementEnabled: data.announcement_enabled,
        announcementText: data.announcement_text,
        announcementLink: data.announcement_link,
        heroEyebrow: data.hero_eyebrow,
        heroHeadlineLine1: data.hero_headline_line1,
        heroHeadlineLine2: data.hero_headline_line2,
        heroSupporting: data.hero_supporting,
        childFreeMaxAge: data.child_free_max_age,
        googleReviewUrl: data.google_review_url,
      });
    }
    return defaultWebsiteSettings();
  }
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
  });

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('site_settings').upsert(
      {
        id: 'default',
        brand_name: next.brandName,
        business_name: next.businessName,
        short_brand_name: next.shortBrandName,
        tagline: next.tagline,
        whatsapp_number: next.whatsappNumber,
        whatsapp_display: next.whatsappDisplay,
        whatsapp_default_message: next.whatsappDefaultMessage,
        phone_number: next.phoneNumber,
        phone_display: next.phoneDisplay,
        business_email: next.businessEmail,
        operating_hours: next.operatingHours,
        location_label: next.locationLabel,
        business_address: next.businessAddress,
        announcement_enabled: next.announcementEnabled,
        announcement_text: next.announcementText,
        announcement_link: next.announcementLink,
        hero_eyebrow: next.heroEyebrow || '',
        hero_headline_line1: next.heroHeadlineLine1 || '',
        hero_headline_line2: next.heroHeadlineLine2 || '',
        hero_supporting: next.heroSupporting || '',
        child_free_max_age: next.childFreeMaxAge,
        google_review_url: next.googleReviewUrl,
        updated_by: adminUserId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return next;
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('admin_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);
    if (!error && data) {
      const notifications: AdminNotificationRecord[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        type: (['booking', 'support', 'coupon', 'review', 'system'].includes(String(row.type))
          ? String(row.type)
          : 'system') as AdminNotificationType,
        title: String(row.title || ''),
        message: String(row.message || ''),
        relatedId: row.related_id ? String(row.related_id) : null,
        isRead: Boolean(row.is_read),
        createdAt: String(row.created_at || new Date().toISOString()),
      }));
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
      };
    }
    return { notifications: [], unreadCount: 0 };
  }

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

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('admin_notifications')
      .update({ is_read: isRead })
      .eq('id', cleanId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Notification not found.');
    return {
      id: String(data.id),
      type: data.type as AdminNotificationType,
      title: String(data.title),
      message: String(data.message),
      relatedId: data.related_id ? String(data.related_id) : null,
      isRead: Boolean(data.is_read),
      createdAt: String(data.created_at),
    };
  }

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
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb
      .from('admin_notifications')
      .update({ is_read: true })
      .eq('is_read', false);
    if (error) throw new Error(error.message);
    return;
  }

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


