import {
  ChildPricingPolicyConfig,
  SafariPackage,
  calculatePackagePricing,
  isFixedRatePackage,
} from '../config/package-data';
import { SpecialOffer } from '../config/website-config';
import {
  getDubaiDateIso,
  getDubaiIsoWeekday,
  parseDubaiTimestampMs,
} from '../lib/dubai-time';

export interface PricingCalculationInput {
  pkg: SafariPackage;
  adults: number;
  children: number;
  childrenAges?: number[];
  childPricingDefaults?: ChildPricingPolicyConfig;
  privateVehicle?: boolean;
  addOnIds?: string[];
  offers?: SpecialOffer[];
  selectedOfferId?: string | null;
  couponCode?: string;
  referenceDateIso?: string;
  visitorExpiries?: Record<string, string>;
}

export interface PricingBreakdownResult {
  originalTotalAed: number;
  baselineTotalAed: number;
  packageDiscountAed: number;
  promotionalSavingsAed: number;
  totalDiscountAed: number;
  adultsTotalAed: number;
  childrenTotalAed: number;
  addOnsTotalAed: number;
  finalTotalAed: number;
  payingAdults: number;
  freeAdults: number;
  freeChildrenCount: number;
  discountedChildrenCount: number;
  freeChildrenSavingsAed: number;
  freeGuests: number;
  payingGuests: number;
  unitAdultOriginalAed: number;
  unitAdultSaleAed: number;
  unitChildOriginalAed: number;
  unitChildSaleAed: number;
  childMinAge: number;
  childFreeMaxAge: number;
  childMaxAge: number;
  childDiscountPercentage: number;
  appliedOffer: SpecialOffer | null;
  appliedOfferId: string | null;
  appliedOfferTitle: string | null;
  appliedCouponCode: string | null;
  isFixedPackage: boolean;
  vehiclesCount: number;
  guestLimitError: string | null;
  couponStatus: 'none' | 'applied' | 'invalid';
}

export interface OfferEligibilityDiagnostic {
  eligible: boolean;
  reason: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function getTodayIsoDate(date = new Date()): string {
  return getDubaiDateIso(date);
}

export function isOfferCurrentlyLiveInDubai(
  offer: SpecialOffer,
  nowMs = Date.now(),
  visitorExpiries?: Record<string, string>
): boolean {
  if (offer.isActive === false) return false;
  if ('isPublished' in offer && (offer as SpecialOffer & { isPublished?: boolean }).isPublished === false) {
    return false;
  }
  if (offer.status && !['active', 'scheduled'].includes(offer.status)) {
    return false;
  }
  if (
    typeof offer.maxTotalUses === 'number' &&
    offer.maxTotalUses >= 1 &&
    (offer.currentUses ?? 0) >= offer.maxTotalUses
  ) {
    return false;
  }

  const startMs = parseDubaiTimestampMs(offer.startAt || offer.startDate || null, 'start');
  if (startMs !== null && nowMs < startMs) {
    return false;
  }

  const endMs = parseDubaiTimestampMs(offer.endAt || offer.expiryDate || null, 'end');
  if (endMs !== null && nowMs >= endMs) {
    return false;
  }

  if (offer.countdownMode === 'evergreen_visitor' && visitorExpiries) {
    const visitorExp = visitorExpiries[offer.id];
    if (visitorExp) {
      const visitorExpMs = Date.parse(visitorExp);
      if (!Number.isNaN(visitorExpMs) && nowMs >= visitorExpMs) {
        return false;
      }
    }
  }

  return true;
}

export function diagnoseOfferEligibility(
  offer: SpecialOffer,
  options: {
    packageId: string;
    adults: number;
    children: number;
    travelDateIso: string;
    baselineAmountAed?: number;
    privateVehicle?: boolean;
    nowMs?: number;
    visitorExpiries?: Record<string, string>;
  }
): OfferEligibilityDiagnostic {
  const {
    packageId,
    adults,
    children,
    travelDateIso,
    baselineAmountAed,
    privateVehicle = false,
    nowMs = Date.now(),
    visitorExpiries,
  } = options;

  if (!isOfferCurrentlyLiveInDubai(offer, nowMs, visitorExpiries)) {
    return { eligible: false, reason: 'Offer is inactive, scheduled for later, expired, or fully redeemed.' };
  }

  const allowedList = offer.allowedPackageIds && offer.allowedPackageIds.length > 0
    ? offer.allowedPackageIds
    : offer.packageId && offer.packageId !== 'all'
    ? [offer.packageId]
    : [];

  if (allowedList.length > 0 && !allowedList.includes('all') && !allowedList.includes(packageId)) {
    return { eligible: false, reason: 'This offer applies only to selected safari packages.' };
  }

  if (offer.excludedPackageIds && offer.excludedPackageIds.includes(packageId)) {
    return { eligible: false, reason: 'Selected package is excluded from this promotion.' };
  }

  const totalGuests = adults + children;
  if (offer.minAdults && adults < offer.minAdults) {
    return { eligible: false, reason: `Requires at least ${offer.minAdults} adult(s).` };
  }
  if (offer.minGuests && totalGuests < offer.minGuests) {
    return { eligible: false, reason: `Requires at least ${offer.minGuests} total guest(s).` };
  }
  if (typeof offer.maxGuests === 'number' && offer.maxGuests > 0 && totalGuests > offer.maxGuests) {
    return { eligible: false, reason: `Valid for groups up to ${offer.maxGuests} guest(s).` };
  }

  if (
    typeof offer.minBookingAmountAed === 'number' &&
    offer.minBookingAmountAed > 0 &&
    typeof baselineAmountAed === 'number' &&
    baselineAmountAed < offer.minBookingAmountAed
  ) {
    return {
      eligible: false,
      reason: `Minimum booking value of AED ${offer.minBookingAmountAed.toLocaleString('en-US')} required.`,
    };
  }

  if (offer.requirePrivateVehicle && !privateVehicle) {
    return { eligible: false, reason: 'Requires a Private 4x4 vehicle upgrade or charter.' };
  }

  if (offer.travelDateStart && travelDateIso < offer.travelDateStart) {
    return { eligible: false, reason: `Valid for tour dates starting ${offer.travelDateStart}.` };
  }
  if (offer.travelDateEnd && travelDateIso > offer.travelDateEnd) {
    return { eligible: false, reason: `Valid for tour dates up to ${offer.travelDateEnd}.` };
  }

  if (offer.applicableTravelDays && offer.applicableTravelDays.length > 0) {
    const isoDay = getDubaiIsoWeekday(travelDateIso);
    if (!offer.applicableTravelDays.includes(isoDay)) {
      return { eligible: false, reason: 'Not valid on the selected day of the week.' };
    }
  }

  return { eligible: true, reason: 'Eligible for your selected tour details.' };
}

export function isOfferEligibleForPackage(
  offer: SpecialOffer,
  packageId: string,
  adults: number,
  children: number,
  travelDateIso: string,
  baselineAmountAed?: number,
  privateVehicle?: boolean,
  visitorExpiries?: Record<string, string>
): boolean {
  return diagnoseOfferEligibility(offer, {
    packageId,
    adults,
    children,
    travelDateIso,
    baselineAmountAed,
    privateVehicle,
    visitorExpiries,
  }).eligible;
}

export function getActiveOffersForPackage(
  offers: SpecialOffer[] = [],
  packageId: string,
  travelDateIso = getTodayIsoDate(),
  visitorExpiries?: Record<string, string>
): SpecialOffer[] {
  return offers
    .filter((offer) => {
      if (!isOfferCurrentlyLiveInDubai(offer, Date.now(), visitorExpiries)) return false;
      const allowedList =
        offer.allowedPackageIds && offer.allowedPackageIds.length > 0
          ? offer.allowedPackageIds
          : offer.packageId && offer.packageId !== 'all'
          ? [offer.packageId]
          : [];
      if (allowedList.length > 0 && !allowedList.includes('all') && !allowedList.includes(packageId)) {
        return false;
      }
      if (offer.excludedPackageIds && offer.excludedPackageIds.includes(packageId)) {
        return false;
      }
      if (offer.travelDateStart && travelDateIso < offer.travelDateStart) return false;
      if (offer.travelDateEnd && travelDateIso > offer.travelDateEnd) return false;
      return true;
    })
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}

function getOfferSortPriority(offer: SpecialOffer): number {
  if (typeof offer.priority === 'number') {
    return offer.priority;
  }
  switch (offer.offerType) {
    case 'bogo_adults':
      return 1;
    case 'fixed_amount':
      return 2;
    case 'percentage':
      return 3;
    default:
      return 4;
  }
}

function applyOfferDiscountAmount(
  offer: SpecialOffer,
  baselineAdultTotal: number,
  baselineChildTotal: number,
  ctx: {
    isFixedPackage: boolean;
    units: number;
    effectiveAdults: number;
    discountedChildrenCount: number;
    adultSale: number;
    childSale: number;
  }
): {
  payableAdultTotal: number;
  payableChildTotal: number;
  payingAdults: number;
  freeAdults: number;
} {
  const { isFixedPackage, units, effectiveAdults, discountedChildrenCount, adultSale, childSale } = ctx;
  const offerType = offer.offerType || 'percentage';
  const baselineSum = baselineAdultTotal + baselineChildTotal;
  const maxCap = typeof offer.maxDiscountAed === 'number' && offer.maxDiscountAed > 0
    ? offer.maxDiscountAed
    : Infinity;

  if (offerType === 'bogo_adults' && !isFixedPackage && (offer.bogoEligibleTarget ?? 'adults') === 'adults') {
    const groupSize = Math.max(2, Math.floor(offer.bogoGroupSize ?? 2));
    const payingAdults = Math.ceil(effectiveAdults / groupSize);
    const freeAdults = Math.max(0, effectiveAdults - payingAdults);
    const unitPromoRate =
      offer.promoUnitPriceAed !== undefined && offer.promoUnitPriceAed >= 0
        ? offer.promoUnitPriceAed
        : offer.discountedPriceAed > 0
        ? offer.discountedPriceAed
        : adultSale;
    const rawAdultPayable = payingAdults * unitPromoRate;
    const rawSavings = Math.max(0, baselineAdultTotal - rawAdultPayable);
    const cappedSavings = Math.min(rawSavings, maxCap);
    return {
      payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings),
      payableChildTotal: discountedChildrenCount * childSale,
      payingAdults,
      freeAdults,
    };
  }

  if (offerType === 'percentage') {
    const pct = Math.min(95, Math.max(0, offer.discountPercentage || offer.discountValue || 0));
    if (pct > 0) {
      const rawSavings = Math.round((baselineSum * pct) / 100);
      const cappedSavings = Math.min(baselineSum, Math.min(rawSavings, maxCap));
      const adultShare =
        baselineSum > 0 ? Math.round((cappedSavings * baselineAdultTotal) / baselineSum) : 0;
      const childShare = Math.max(0, cappedSavings - adultShare);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - adultShare),
        payableChildTotal: Math.max(0, baselineChildTotal - childShare),
        payingAdults: effectiveAdults,
        freeAdults: 0,
      };
    }
  }

  if (offerType === 'fixed_amount') {
    const fixedAmt = offer.fixedDiscountAed ?? offer.discountValue ?? 0;
    if (fixedAmt > 0) {
      if (offer.discountScope === 'single_guest') {
        const singleUnitCap = isFixedPackage
          ? baselineAdultTotal
          : Math.min(adultSale, baselineAdultTotal);
        const cappedSavings = Math.max(
          0,
          Math.min(singleUnitCap, Math.min(Math.round(fixedAmt), maxCap))
        );
        return {
          payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings),
          payableChildTotal: baselineChildTotal,
          payingAdults: effectiveAdults,
          freeAdults: 0,
        };
      }

      const cappedSavings = Math.min(baselineSum, Math.min(Math.round(fixedAmt), maxCap));
      const adultShare = Math.min(baselineAdultTotal, cappedSavings);
      const remaining = Math.max(0, cappedSavings - adultShare);
      const childShare = Math.min(baselineChildTotal, remaining);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - adultShare),
        payableChildTotal: Math.max(0, baselineChildTotal - childShare),
        payingAdults: effectiveAdults,
        freeAdults: 0,
      };
    }
  }

  if (offerType === 'custom') {
    const promoUnit = offer.promoUnitPriceAed ?? offer.discountedPriceAed;
    if (promoUnit > 0) {
      const targetAdultTotal = isFixedPackage ? units * promoUnit : effectiveAdults * promoUnit;
      const rawSavings = Math.max(0, baselineAdultTotal - targetAdultTotal);
      const cappedSavings = Math.min(rawSavings, maxCap);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings),
        payableChildTotal: baselineChildTotal,
        payingAdults: effectiveAdults,
        freeAdults: 0,
      };
    }
  }

  return {
    payableAdultTotal: baselineAdultTotal,
    payableChildTotal: baselineChildTotal,
    payingAdults: effectiveAdults,
    freeAdults: 0,
  };
}

export function calculateBookingPrice(input: PricingCalculationInput): PricingBreakdownResult {
  const {
    pkg,
    adults: rawAdults,
    children: rawChildren,
    childrenAges = [],
    childPricingDefaults,
    privateVehicle = false,
    addOnIds = [],
    offers = [],
    selectedOfferId = null,
    couponCode = '',
    referenceDateIso = getTodayIsoDate(),
    visitorExpiries,
  } = input;

  const adults = Math.max(1, Math.floor(rawAdults || 1));
  const children = Math.max(0, Math.floor(rawChildren || 0));
  const totalGuests = adults + children;

  const minGuests = Math.max(1, pkg.minGuests ?? 1);
  const maxGuests = pkg.maxGuests ?? pkg.maxCapacity ?? 30;
  let guestLimitError: string | null = null;
  if (totalGuests < minGuests) {
    guestLimitError = `Minimum ${minGuests} guest(s) required for this package.`;
  } else if (totalGuests > maxGuests) {
    guestLimitError = `Maximum ${maxGuests} guest(s) allowed for this package.`;
  }

  const pkgPricing = calculatePackagePricing(pkg, childPricingDefaults);
  const adultOrig = pkgPricing.originalPrice;
  const adultSale = pkgPricing.finalPrice;
  const childOrig = pkgPricing.childOriginalPrice;
  const childSale = pkgPricing.childFinalPrice;
  const childMinAge = pkgPricing.childMinAge;
  const childFreeMaxAge = pkgPricing.childFreeMaxAge;
  const childMaxAge = childFreeMaxAge;
  const childDiscountPercentage = 0;

  let freeChildrenCount = 0;
  const discountedChildrenCount = 0;
  let overageChildrenAsAdults = 0;

  for (let i = 0; i < children; i += 1) {
    const rawAge = i < childrenAges.length ? childrenAges[i] : childFreeMaxAge + 1;
    const age = Number.isFinite(rawAge) ? Math.max(0, Math.floor(rawAge)) : childFreeMaxAge + 1;
    if (age <= childFreeMaxAge) {
      freeChildrenCount += 1;
    } else {
      overageChildrenAsAdults += 1;
    }
  }

  const effectiveAdults = adults + overageChildrenAsAdults;
  const isFixedPackage = isFixedRatePackage(pkg);
  const isPrivateUpgrade = Boolean(!isFixedPackage && privateVehicle && pkg.privateVehiclePrice);

  let origAdultTotal = 0;
  const origChildTotal = 0;
  let baselineAdultTotal = 0;
  const baselineChildTotal = 0;
  let vehiclesCount = 1;

  if (isFixedPackage) {
    const capacityPerUnit =
      pkg.includedPersons && pkg.includedPersons > 0
        ? pkg.includedPersons
        : pkg.maxCapacity && pkg.maxCapacity > 0
        ? pkg.maxCapacity
        : 6;
    const units = Math.max(1, Math.ceil(totalGuests / capacityPerUnit));
    vehiclesCount = units;
    origAdultTotal = units * adultOrig;
    baselineAdultTotal = Math.max(0, units * adultSale - (pkg.fixedDiscountAed ?? 0));
  } else if (isPrivateUpgrade && pkg.privateVehiclePrice) {
    const capacityPerPrivateVehicle = pkg.maxCapacity && pkg.maxCapacity > 0 ? pkg.maxCapacity : 6;
    const privateVehiclesNeeded = Math.max(1, Math.ceil(totalGuests / capacityPerPrivateVehicle));
    vehiclesCount = privateVehiclesNeeded;
    origAdultTotal = privateVehiclesNeeded * pkg.privateVehiclePrice;
    baselineAdultTotal = privateVehiclesNeeded * pkg.privateVehiclePrice;
  } else {
    const capacityPerSharedVehicle = pkg.maxCapacity && pkg.maxCapacity > 0 ? pkg.maxCapacity : 6;
    vehiclesCount = Math.max(1, Math.ceil(totalGuests / capacityPerSharedVehicle));
    origAdultTotal = effectiveAdults * adultOrig;
    baselineAdultTotal = Math.max(0, effectiveAdults * adultSale - (pkg.fixedDiscountAed ?? 0));
  }

  const baselineSumBeforePromo = baselineAdultTotal + baselineChildTotal;
  const hasPrivateOrFixedVehicle = isFixedPackage || isPrivateUpgrade;

  const cleanCoupon = couponCode.trim().toUpperCase();
  let appliedOffer: SpecialOffer | null = null;
  let couponStatus: 'none' | 'applied' | 'invalid' = 'none';

  // 1. Explicit coupon code takes highest precedence (non-stackable)
  if (cleanCoupon) {
    const matched = offers.find(
      (o) =>
        o.couponCode &&
        o.couponCode.trim().toUpperCase() === cleanCoupon &&
        isOfferEligibleForPackage(
          o,
          pkg.id,
          effectiveAdults,
          children,
          referenceDateIso,
          baselineSumBeforePromo,
          hasPrivateOrFixedVehicle,
          visitorExpiries
        )
    );
    if (matched) {
      appliedOffer = matched;
      couponStatus = 'applied';
    } else {
      couponStatus = 'invalid';
    }
  }

  // 2. Explicit selectedOfferId (e.g., clicked from Featured Banner or Offer Card)
  if (!cleanCoupon && !appliedOffer && selectedOfferId) {
    const matched = offers.find(
      (o) =>
        o.id === selectedOfferId &&
        !o.couponCode?.trim() &&
        isOfferEligibleForPackage(
          o,
          pkg.id,
          effectiveAdults,
          children,
          referenceDateIso,
          baselineSumBeforePromo,
          hasPrivateOrFixedVehicle,
          visitorExpiries
        )
    );
    if (matched) appliedOffer = matched;
  }

  // 3. Auto-apply best eligible non-coupon promotion (respecting priority & non-stacking)
  if (!cleanCoupon && !appliedOffer) {
    const autoCandidates = offers
      .filter(
        (o) =>
          (!o.couponCode || o.couponCode.trim() === '') &&
          o.autoApply !== false &&
          isOfferEligibleForPackage(
            o,
            pkg.id,
            effectiveAdults,
            children,
            referenceDateIso,
            baselineSumBeforePromo,
            hasPrivateOrFixedVehicle,
            visitorExpiries
          )
      )
      .sort((a, b) => getOfferSortPriority(a) - getOfferSortPriority(b));

    if (autoCandidates.length > 0) {
      // Pick the candidate producing the greatest savings while breaking ties by priority
      let bestCandidate = autoCandidates[0];
      let bestSavings = -1;
      for (const cand of autoCandidates) {
        const sim = applyOfferDiscountAmount(cand, baselineAdultTotal, baselineChildTotal, {
          isFixedPackage: isFixedPackage || isPrivateUpgrade,
          units: vehiclesCount,
          effectiveAdults,
          discountedChildrenCount,
          adultSale,
          childSale,
        });
        const simSavings = baselineSumBeforePromo - (sim.payableAdultTotal + sim.payableChildTotal);
        if (simSavings > bestSavings) {
          bestSavings = simSavings;
          bestCandidate = cand;
        }
      }
      if (bestSavings > 0) {
        appliedOffer = bestCandidate;
      }
    }
  }

  let payableAdultTotal = baselineAdultTotal;
  let payableChildTotal = baselineChildTotal;
  let payingAdults = isFixedPackage ? totalGuests : effectiveAdults;
  let freeAdults = 0;

  if (appliedOffer) {
    const discounted = applyOfferDiscountAmount(appliedOffer, baselineAdultTotal, baselineChildTotal, {
      isFixedPackage: isFixedPackage || isPrivateUpgrade,
      units: vehiclesCount,
      effectiveAdults,
      discountedChildrenCount,
      adultSale,
      childSale,
    });
    payableAdultTotal = discounted.payableAdultTotal;
    payableChildTotal = discounted.payableChildTotal;
    if (!isFixedPackage && !isPrivateUpgrade) {
      payingAdults = discounted.payingAdults;
      freeAdults = discounted.freeAdults;
    }
  }

  const addOnsTotalAed = addOnIds.reduce((sum, addOnId) => {
    const addon = pkg.addOns.find((a) => a.id === addOnId);
    if (!addon) return sum;
    if (
      addon.id === 'private-transfer' &&
      ((privateVehicle && pkg.privateVehiclePrice) || pkg.pricingModel === 'per_vehicle')
    ) {
      return sum;
    }
    const label = addon.unitLabel.toLowerCase();
    if (label.includes('guest') || label.includes('rider') || label.includes('person')) {
      return sum + addon.priceAed * effectiveAdults;
    }
    if (addon.id === 'private-transfer') {
      return sum + addon.priceAed * Math.max(1, Math.ceil(totalGuests / 6));
    }
    return sum + addon.priceAed;
  }, 0);

  const originalTotalAed = origAdultTotal + origChildTotal;
  const baselineTotalAed = baselineAdultTotal + baselineChildTotal;
  const afterPromoSubtotal = payableAdultTotal + payableChildTotal;

  const packageDiscountAed = Math.max(0, originalTotalAed - baselineTotalAed);
  const promotionalSavingsAed = Math.max(0, baselineTotalAed - afterPromoSubtotal);
  const totalDiscountAed = Math.max(0, originalTotalAed - afterPromoSubtotal);
  const finalTotalAed = Math.max(0, afterPromoSubtotal + addOnsTotalAed);

  const freeGuests = freeAdults + freeChildrenCount;
  const payingGuests =
    isFixedPackage || isPrivateUpgrade
      ? Math.max(0, totalGuests - freeChildrenCount)
      : payingAdults + discountedChildrenCount;

  const freeChildrenSavingsAed =
    isFixedPackage || isPrivateUpgrade ? 0 : freeChildrenCount * adultSale;

  return {
    originalTotalAed,
    baselineTotalAed,
    packageDiscountAed,
    promotionalSavingsAed,
    totalDiscountAed,
    adultsTotalAed: payableAdultTotal,
    childrenTotalAed: payableChildTotal,
    addOnsTotalAed,
    finalTotalAed,
    payingAdults,
    freeAdults,
    freeChildrenCount,
    discountedChildrenCount,
    freeChildrenSavingsAed,
    freeGuests,
    payingGuests,
    unitAdultOriginalAed: adultOrig,
    unitAdultSaleAed: adultSale,
    unitChildOriginalAed: childOrig,
    unitChildSaleAed: childSale,
    childMinAge,
    childFreeMaxAge,
    childMaxAge,
    childDiscountPercentage,
    appliedOffer,
    appliedOfferId: appliedOffer?.id || null,
    appliedOfferTitle: appliedOffer?.title || null,
    appliedCouponCode: appliedOffer?.couponCode || null,
    isFixedPackage,
    vehiclesCount,
    guestLimitError,
    couponStatus,
  };
}
