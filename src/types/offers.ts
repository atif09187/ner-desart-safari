import { SpecialOffer } from '../config/website-config';

export type OfferDisplayPosition =
  | 'announcement_bar'
  | 'hero_banner'
  | 'offers_grid'
  | 'booking_auto'
  | 'eligibility_checker';

export type OfferStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'paused'
  | 'expired'
  | 'archived';

export type OfferDiscountType = 'percentage' | 'fixed_amount' | 'custom' | 'bogo_adults';

export type OfferCountdownMode = 'fixed_deadline' | 'evergreen_visitor';

export type OfferDurationUnit = 'seconds' | 'minutes' | 'hours' | 'days';

export interface OfferEligibilityRules {
  allowedPackageIds: string[];
  excludedPackageIds: string[];
  minAdults: number;
  minGuests: number;
  maxGuests: number | null;
  minBookingAmountAed: number;
  /** ISO day of week numbers 1=Mon .. 7=Sun in Asia/Dubai */
  applicableTravelDays: number[];
  travelDateStart: string | null;
  travelDateEnd: string | null;
  requirePrivateVehicle: boolean;
  firstTimeOnly?: boolean;
}

export interface DynamicOffer extends SpecialOffer {
  slug?: string;
  description: string;
  discountType: OfferDiscountType;
  discountValue: number;
  maxDiscountAed: number | null;
  bannerImageUrl?: string | null;
  ctaLabel?: string;
  ctaUrl?: string | null;
  displayPositions: OfferDisplayPosition[];
  status: OfferStatus;
  priority: number;
  autoApply: boolean;
  stackable: boolean;
  startAt: string | null;
  endAt: string | null;
  countdownMode: OfferCountdownMode;
  countdownDurationValue: number | null;
  countdownDurationUnit: OfferDurationUnit | null;
  timerVersion: number;
  maxTotalUses: number | null;
  currentUses: number;
  perCustomerLimit: number;
  rules: OfferEligibilityRules;
  createdAt?: string;
  updatedAt?: string;
}

export interface PromotionSettings {
  promoSectionEnabled: boolean;
  featuredOfferId: string | null;
  updatedAt?: string;
}

export interface VisitorOfferTimerRecord {
  offerId: string;
  timerVersion: number;
  startedAt: string;
  expiresAt: string;
  expired: boolean;
}

export interface AdminTestimonial {
  id: string;
  customerName: string;
  customerLocation: string;
  packageId: string | null;
  packageName: string;
  travelDate: string | null;
  rating: number;
  quote: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OfferRedemptionRecord {
  id: string;
  offerId: string;
  offerTitle?: string;
  couponCode: string | null;
  bookingReference: string;
  customerIdentifier: string;
  customerEmail: string | null;
  packageId: string;
  travelDate: string;
  adults: number;
  children: number;
  originalAmountAed: number;
  discountAmountAed: number;
  finalAmountAed: number;
  status: 'applied' | 'reversed' | 'cancelled';
  redeemedAt: string;
}

export interface OfferAnalyticsRow {
  offerId: string;
  title: string;
  status: OfferStatus;
  impressions: number;
  clicks: number;
  eligibilityChecks: number;
  redemptions: number;
  currentUses: number;
  maxTotalUses: number | null;
  totalDiscountAed: number;
  totalRevenueAed: number;
  conversionRatePct: number;
}

export interface AdminAnalyticsDashboard {
  summary: {
    activeOffers: number;
    scheduledOffers: number;
    pausedOrDraftOffers: number;
    totalRedemptions: number;
    totalDiscountAed: number;
    totalImpressions: number;
    totalClicks: number;
  };
  offers: OfferAnalyticsRow[];
  recentRedemptions: OfferRedemptionRecord[];
}

export interface OfferValidationResponse {
  eligible: boolean;
  reason: string;
  couponStatus: 'none' | 'applied' | 'invalid';
  appliedOffer: DynamicOffer | null;
  savingsAed: number;
  originalTotalAed: number;
  baselineTotalAed: number;
  finalTotalAed: number;
  evaluatedAtDubai: string;
  candidateOffers?: Array<{
    offer: DynamicOffer;
    savingsAed: number;
    finalTotalAed: number;
  }>;
}

export interface ScratchSettings {
  isEnabled: boolean;
  popupDelaySeconds: number;
  expiryMinutes: number;
  dailyScratchLimit: number;
  soundEnabled: boolean;
  updatedAt?: string;
}

export interface ScratchReward {
  id: string;
  title: string;
  badge: string;
  couponCode: string;
  discountAed: number;
  weight: number;
  eligiblePackageIds: string[];
  isActive: boolean;
  maxTotalUses: number | null;
  currentUses: number;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScratchClaim {
  id: string;
  visitorKey: string;
  rewardId: string;
  title: string;
  badge: string;
  baseCouponCode: string;
  uniqueCode: string;
  discountAed: number;
  eligiblePackageIds: string[];
  dubaiDate: string;
  revealedAt: string;
  expiresAt: string;
  status: 'active' | 'redeemed' | 'expired';
  bookingReference?: string | null;
  redeemedAt?: string | null;
}

export interface ScratchRedemptionRecord {
  id: string;
  claimId: string | null;
  rewardId: string;
  rewardTitle?: string;
  couponCode: string;
  bookingReference: string;
  customerIdentifier: string;
  customerEmail: string | null;
  packageId: string;
  travelDate: string;
  adults: number;
  children: number;
  originalAmountAed: number;
  discountAmountAed: number;
  finalAmountAed: number;
  status: 'applied' | 'reversed' | 'cancelled';
  redeemedAt: string;
}

export interface ScratchPublicState {
  settings: ScratchSettings;
  activeClaim: ScratchClaim | null;
  scratchesToday: number;
  remainingScratchesToday: number;
  canScratch: boolean;
  serverNowMs: number;
  dubaiDate: string;
}

export interface ScratchAdminOverview {
  settings: ScratchSettings;
  rewards: ScratchReward[];
  redemptions: ScratchRedemptionRecord[];
  claimsCountToday: number;
  dubaiDate: string;
}

export type BookingOrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type BookingPaymentStatus = 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
export type BookingPaymentMethod = 'pay_on_pickup' | 'card' | 'bank_transfer' | 'cash';
export type BookingChannel = 'direct_request' | 'whatsapp_inquiry';

export interface BookingAddOnItem {
  id: string;
  name: string;
  priceAed: number;
}

export interface BookingRecord {
  id: string;
  bookingReference: string;
  packageId: string;
  packageName: string;
  travelDate: string;
  preferredTime: string;
  adults: number;
  smallChildren: number;
  olderChildren: number;
  privateVehicle: boolean;
  vehiclesCount: number;
  selectedAddOns: BookingAddOnItem[];
  pickupLocation: string;
  pickupDetails: string;
  specialRequests: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  originalAmountAed: number;
  /** Persist server-calculated extras separately (historical records may omit this). */
  addOnsTotalAed?: number;
  unitAdultSaleAed?: number;
  isFixedPackage?: boolean;
  packageDiscountAed: number;
  promoDiscountAed: number;
  finalAmountAed: number;
  appliedOfferId: string | null;
  appliedOfferTitle: string | null;
  couponCode: string | null;
  scratchClaimId: string | null;
  bookingStatus: BookingOrderStatus;
  paymentStatus: BookingPaymentStatus;
  paymentMethod: BookingPaymentMethod;
  bookingChannel: BookingChannel;
  clientRequestId?: string | null;
  visitorKey?: string | null;
  adminNotes: string;
  whatsappDispatched: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type SupportInquiryStatus = 'new' | 'read' | 'in_progress' | 'resolved';

export interface SupportInquiryRecord {
  id: string;
  inquiryReference?: string;
  source: 'support' | 'contact';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  topic: string;
  message: string;
  status: SupportInquiryStatus;
  adminReply: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerSummaryRecord {
  key: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  bookingsCount: number;
  confirmedBookingsCount: number;
  totalSpentAed: number;
  totalSavedAed: number;
  lastTourDate: string;
  lastBookedAt: string;
  bookingReferences: string[];
}

export function buildOfferFromScratchData(params: {
  id: string;
  title: string;
  badge: string;
  couponCode: string;
  discountAed: number;
  eligiblePackageIds: string[];
  expiresAt?: string | null;
}): DynamicOffer {
  const cleanCode = params.couponCode.trim().toUpperCase();
  const amount = Math.max(1, Math.round(params.discountAed));
  const pkgIds = Array.isArray(params.eligiblePackageIds)
    ? params.eligiblePackageIds.filter(Boolean)
    : [];

  return {
    id: `scratch:${params.id}`,
    slug: `scratch-${params.id}`,
    badge: params.badge || `AED ${amount} Off`,
    title: params.title || `AED ${amount} Off One Guest`,
    subtitle: `Choose any safari package and enjoy AED ${amount} off one guest's fare. Additional guests are charged at their regular rates.`,
    description: `Single-guest fixed AED ${amount} coupon deduction applied once per booking.`,
    packageId: pkgIds.length === 1 ? pkgIds[0] : 'all',
    packageSlug: '/booking',
    discountPercentage: 0,
    discountType: 'fixed_amount',
    offerType: 'fixed_amount',
    discountValue: amount,
    fixedDiscountAed: amount,
    discountScope: 'single_guest',
    maxDiscountAed: amount,
    originalPriceAed: 0,
    discountedPriceAed: 0,
    expiryDate: params.expiresAt ? params.expiresAt.slice(0, 10) : '2099-12-31',
    couponCode: cleanCode,
    displayPositions: ['booking_auto'],
    status: 'active',
    isActive: true,
    priority: 1,
    autoApply: false,
    stackable: false,
    startAt: null,
    endAt: params.expiresAt || null,
    countdownMode: 'fixed_deadline',
    countdownDurationValue: null,
    countdownDurationUnit: null,
    timerVersion: 1,
    maxTotalUses: null,
    currentUses: 0,
    perCustomerLimit: 1,
    allowedPackageIds: pkgIds,
    excludedPackageIds: [],
    rules: {
      allowedPackageIds: pkgIds,
      excludedPackageIds: [],
      minAdults: 1,
      minGuests: 1,
      maxGuests: null,
      minBookingAmountAed: 0,
      applicableTravelDays: [],
      travelDateStart: null,
      travelDateEnd: null,
      requirePrivateVehicle: false,
    },
  };
}

export interface PackageOverrideRecord {
  id: string;
  adultPrice: number;
  sellingPrice: number | null;
  privateVehiclePrice: number | null;
  availability: 'Daily' | 'Morning Only' | 'Seasonal' | 'Limited';
  featured: boolean;
  isPublished: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export type AdminNotificationType = 'booking' | 'support' | 'coupon' | 'review' | 'system';

export interface AdminNotificationRecord {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  relatedId?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface RevenueReportSummary {
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  grossRevenueAed: number;
  collectedRevenueAed: number;
  pendingCollectionAed: number;
  refundedAmountAed: number;
  packageDiscountsAed: number;
  couponDiscountsAed: number;
  directBookingsCount: number;
  directRevenueAed: number;
  whatsappBookingsCount: number;
  whatsappRevenueAed: number;
  byPaymentStatus: Array<{
    status: BookingPaymentStatus;
    count: number;
    amountAed: number;
  }>;
  byPaymentMethod: Array<{
    method: BookingPaymentMethod;
    count: number;
    amountAed: number;
  }>;
  byPackage: Array<{
    packageId: string;
    packageName: string;
    bookingsCount: number;
    guestsCount: number;
    revenueAed: number;
    couponSavingsAed: number;
  }>;
  dailyTrend: Array<{
    date: string;
    bookingsCount: number;
    revenueAed: number;
  }>;
}

export function applyPackageOverrides<
  T extends {
    id: string;
    adultPrice: number;
    sellingPrice?: number;
    privateVehiclePrice?: number;
    discountPercentage: number;
    availability: 'Daily' | 'Morning Only' | 'Seasonal' | 'Limited';
    featured: boolean;
    isPublished?: boolean;
    sortOrder?: number;
  },
>(basePackages: T[], overrides: PackageOverrideRecord[]): T[] {
  if (!Array.isArray(overrides) || overrides.length === 0) {
    return basePackages;
  }
  const byId = new Map(overrides.map((ov) => [ov.id, ov]));
  return basePackages
    .map((pkg, idx) => {
      const ov = byId.get(pkg.id);
      if (!ov) return pkg;
      const adultPrice = Math.max(1, Math.round(Number(ov.adultPrice) || pkg.adultPrice));
      const sellingPrice =
        ov.sellingPrice !== null && ov.sellingPrice !== undefined && Number(ov.sellingPrice) >= 0
          ? Math.round(Number(ov.sellingPrice))
          : pkg.sellingPrice;
      const effectiveSale = sellingPrice ?? adultPrice;
      const discountPercentage =
        adultPrice > 0 && effectiveSale < adultPrice
          ? Math.max(0, Math.min(90, Math.round(((adultPrice - effectiveSale) / adultPrice) * 100)))
          : 0;

      return {
        ...pkg,
        adultPrice,
        sellingPrice,
        privateVehiclePrice:
          ov.privateVehiclePrice !== null && ov.privateVehiclePrice !== undefined
            ? Math.max(0, Math.round(Number(ov.privateVehiclePrice))) || undefined
            : pkg.privateVehiclePrice,
        discountPercentage,
        availability: ov.availability || pkg.availability,
        featured: typeof ov.featured === 'boolean' ? ov.featured : pkg.featured,
        isPublished: typeof ov.isPublished === 'boolean' ? ov.isPublished : (pkg.isPublished ?? true),
        sortOrder: Number.isFinite(ov.sortOrder) ? ov.sortOrder : (pkg.sortOrder ?? (idx + 1) * 10),
      };
    })
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  bookingReference: string;
  customerName: string;
  customerEmail?: string;
  amountAed: number;
  discountAed: number;
  paymentMethod: BookingPaymentMethod;
  paymentStatus: BookingPaymentStatus;
  recordedBy?: string;
  notes?: string;
  paidAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetCollection: string;
  targetId?: string | null;
  summary: string;
  createdAt: string;
}

export type SupportChatStatus = 'open' | 'pending' | 'resolved';

export interface SupportConversationRecord {
  id: string;
  ownerUid?: string | null;
  visitorKey: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp?: string;
  topic: string;
  status: SupportInquiryStatus | SupportChatStatus;
  lastMessageText: string;
  lastSender: 'customer' | 'agent';
  unreadByAdmin: boolean;
  unreadCount?: number;
  ackSent?: boolean;
  customerTypingAt?: string | null;
  agentTypingAt?: string | null;
  customerLastSeenAt?: string | null;
  adminLastSeenAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function isValidSafeAssetOrHttpUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

