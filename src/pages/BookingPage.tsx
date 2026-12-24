import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Info,
  Lock,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Users,
  X,
} from 'lucide-react';
import { SafariPackage, calculatePackagePricing } from '../config/package-data';
import { BookingChannel, BookingRecord, DynamicOffer } from '../types/offers';
import { extractApiErrorMessage, readJsonSafe } from '../lib/safe-json';
import { getConfirmedBooking } from '../lib/booking-receipt';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import {
  getLocalizedAddOn,
  getLocalizedPackage,
} from '../i18n/package-translations';
import { InteractiveDateCalendar } from '../components/InteractiveDateCalendar';
import { OptimizedImage } from '../components/OptimizedImage';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { CustomSelect } from '../components/CustomSelect';
import { getOrCreateClientVisitorKey } from '../lib/visitor-session';
import { getInteractiveTiltHandlers } from '../utils/tilt3d';
import { useScrollReveal } from '../utils/scroll-reveal';
import {
  calculateBookingPrice,
  getActiveOffersForPackage,
  getTodayIsoDate,
  isValidEmail,
} from '../utils/pricing-engine';
import {
  buildBookingWhatsAppUrl,
  isValidPhoneNumber,
} from '../utils/whatsapp-booking';
import { useMarketingConsent } from '../components/MetaPixelTracker';
import {
  trackMetaInitiateCheckout,
  trackMetaLead,
} from '../lib/meta-pixel';

const BOOKING_DRAFT_STORAGE_KEY = 'ddst_booking_draft_v3';
const BOOKING_REQUEST_KEY = 'ddst_booking_request_v1';
function getBookingRequestId(payload: object): string {
  const { offerId: _offerId, ...stableInput } = payload as Record<string, unknown>;
  const fingerprint = JSON.stringify(stableInput);
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(BOOKING_REQUEST_KEY) || 'null');
    if (stored?.fingerprint === fingerprint && typeof stored.id === 'string') return stored.id;
    const id = createIdempotencyKey();
    window.sessionStorage.setItem(BOOKING_REQUEST_KEY, JSON.stringify({ id, fingerprint }));
    return id;
  } catch {
    return createIdempotencyKey();
  }
}


function formatCountdownMmSs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const DUBAI_PICKUP_SUGGESTIONS = [
  'Downtown Dubai / Burj Khalifa',
  'Dubai Marina / JBR',
  'Palm Jumeirah',
  'Business Bay',
  'Deira / Bur Dubai',
  'Al Barsha / Mall of the Emirates',
  'Port Rashid Cruise Terminal',
] as const;

interface SubmittedBookingSummary {
  channel: BookingChannel;
  referenceId: string;
  whatsappUrl: string;
  packageName: string;
  packageUnitPriceLabel: string;
  date: string;
  preferredTime: string;
  adults: number;
  freeChildrenCount: number;
  addOnsTotalAed: number;
  originalTotalAed: number;
  discountAed: number;
  finalTotalAed: number;
  vehiclesCount: number;
  appliedOfferTitle: string | null;
  appliedCouponCode: string | null;
  fullName: string;
  phoneWhatsapp: string;
  email: string;
  pickupLocation: string;
  pickupDetails: string;
  specialRequests: string;
  selectedAddOnNames: string[];
}

interface BookingDraftState {
  step: number;
  selectedPkgId: string;
  date: string;
  preferredTime: string;
  adults: number;
  freeChildrenCount: number;
  privateVehicle: boolean;
  selectedAddOnIds: string[];
  selectedOfferId: string | null;
  couponInput: string;
  fullName: string;
  email: string;
  phoneWhatsapp: string;
  pickupLocation: string;
  pickupDetails: string;
  specialRequests: string;
}

function loadBookingDraft(): Partial<BookingDraftState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function clearBookingDraftState(keepContactOnly?: {
  fullName: string;
  email: string;
  phoneWhatsapp: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    if (keepContactOnly) {
      window.sessionStorage.setItem(BOOKING_DRAFT_STORAGE_KEY, JSON.stringify(keepContactOnly));
    } else {
      window.sessionStorage.removeItem(BOOKING_DRAFT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

type PackageFilterCategory = 'all' | 'evening' | 'morning' | 'private' | 'buggy' | 'experience';

function getTimeSlotsForPackage(pkg: SafariPackage): string[] {
  const sub = (pkg.subCategory || '').toLowerCase();
  const slug = pkg.slug.toLowerCase();

  if (sub.includes('morning') || slug.includes('morning')) {
    return ['7:30 AM – 8:00 AM', '8:00 AM – 8:30 AM'];
  }
  if (slug.includes('overnight')) {
    return ['2:00 PM – 2:30 PM', '2:30 PM – 3:00 PM'];
  }
  if (sub.includes('private') || slug.includes('private')) {
    return ['8:00 AM – 8:30 AM', '1:30 PM – 2:00 PM', '2:30 PM – 3:00 PM'];
  }
  if (pkg.category === 'experience' || sub.includes('buggy')) {
    return ['8:00 AM – 9:30 AM', '1:30 PM – 3:00 PM', '3:30 PM – 5:00 PM'];
  }
  return ['1:00 PM – 1:30 PM', '2:00 PM – 2:30 PM', '2:30 PM – 3:00 PM'];
}

function getRelativeIsoDate(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 86400000).toISOString().split('T')[0];
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bk_${crypto.randomUUID()}`;
  }
  return `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function launchExternalUrlSafely(url: string) {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
  }, 150);
}

export function BookingPage() {
  const { language, t } = useLanguage();
  const {
    packages,
    offers,
    dynamicOffers,
    siteSettings,
    refreshPublicOffers,
    activeScratchOffer,
    scratchClaim,
    refreshScratchState,
  } = useSiteData();
  const [searchParams] = useSearchParams();
  const todayIso = getTodayIsoDate();
  const tomorrowIso = getRelativeIsoDate(1);
  const freeAgeCutoff = siteSettings.childFreeMaxAge ?? 5;
  const tiltHandlers = useMemo(() => getInteractiveTiltHandlers(2.5), []);

  const hasExplicitPkgParam = Boolean(searchParams.get('package'));
  const hasExplicitIntent = Boolean(
    searchParams.get('package') ||
      searchParams.get('date') ||
      searchParams.get('guests') ||
      searchParams.get('adults') ||
      searchParams.get('children') ||
      searchParams.get('smallChildren') ||
      searchParams.get('privateVehicle') ||
      searchParams.get('coupon') ||
      searchParams.get('offer') ||
      searchParams.get('scratchCoupon')
  );

  const initialDraft = useMemo(() => loadBookingDraft(), []);

  const resolvePackageFromParam = (slugOrId: string | null) => {
    if (!slugOrId) return undefined;
    return packages.find(
      (p) => p.slug === slugOrId || p.routePath === `/${slugOrId}` || p.id === slugOrId
    );
  };

  const initialPkgSlug = searchParams.get('package');
  const initialResolvedPkg = resolvePackageFromParam(initialPkgSlug);
  const initialDateParam = searchParams.get('date');
  const initialDate =
    initialDateParam && initialDateParam >= todayIso
      ? initialDateParam
      : initialDraft?.date && initialDraft.date >= todayIso
      ? initialDraft.date
      : tomorrowIso;
  const initialGuests = Number(searchParams.get('guests')) || 0;
  const initialOlderLegacy = Math.max(0, Number(searchParams.get('olderChildren')) || 0);
  const initialAdults =
    (Number(searchParams.get('adults')) ||
      (initialGuests > 0 ? initialGuests : initialDraft?.adults || 2)) +
    initialOlderLegacy;

  const initialFreeChildren = useMemo(() => {
    const smallParam = searchParams.get('smallChildren');
    if (smallParam !== null) {
      return Math.max(0, Number(smallParam) || 0);
    }
    const legacyChildrenParam = searchParams.get('children');
    if (legacyChildrenParam !== null) {
      return Math.max(0, Number(legacyChildrenParam) || 0);
    }
    if (typeof initialDraft?.freeChildrenCount === 'number') {
      return Math.max(0, Number(initialDraft.freeChildrenCount) || 0);
    }
    return 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const urlCouponParam = searchParams.get('scratchCoupon') ?? searchParams.get('coupon');
  const initialCoupon =
    urlCouponParam !== null
      ? urlCouponParam
      : initialDraft?.couponInput
      ? initialDraft.couponInput
      : '';

  const [selectedPkgId, setSelectedPkgId] = useState(() => {
    if (initialResolvedPkg) return initialResolvedPkg.id;
    if (
      initialDraft?.selectedPkgId &&
      packages.some((p) => p.id === initialDraft.selectedPkgId)
    ) {
      return initialDraft.selectedPkgId;
    }
    return packages[0]?.id || '';
  });

  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});
  const [preselectedPkgId, setPreselectedPkgId] = useState<string | null>(() =>
    initialResolvedPkg ? initialResolvedPkg.id : null
  );

  const rawSelectedPkg = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) || packages[0],
    [packages, selectedPkgId]
  );
  const selectedPkg = useMemo(
    () => getLocalizedPackage(rawSelectedPkg, language),
    [rawSelectedPkg, language]
  );

  const availableTimeSlots = useMemo(() => getTimeSlotsForPackage(rawSelectedPkg), [rawSelectedPkg]);
  const [date, setDate] = useState(initialDate);
  const [preferredTime, setPreferredTime] = useState<string>(() => {
    const slots = getTimeSlotsForPackage(rawSelectedPkg);
    if (initialDraft?.preferredTime && slots.includes(initialDraft.preferredTime)) {
      return initialDraft.preferredTime;
    }
    return slots[0] || rawSelectedPkg.pickupTiming;
  });

  const [adults, setAdults] = useState(Math.max(1, initialAdults));
  const [freeChildrenCount, setFreeChildrenCount] = useState(initialFreeChildren);

  const childrenAges = useMemo(
    () => Array.from({ length: freeChildrenCount }, () => 3),
    [freeChildrenCount]
  );

  const preservesSamePkgDraft =
    !initialResolvedPkg || initialResolvedPkg.id === initialDraft?.selectedPkgId;

  const [privateVehicle, setPrivateVehicle] = useState(() => {
    const privParam = searchParams.get('privateVehicle');
    if (privParam === '1') return true;
    if (privParam === '0') return false;
    return Boolean(preservesSamePkgDraft && initialDraft?.privateVehicle);
  });
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>(() =>
    preservesSamePkgDraft && Array.isArray(initialDraft?.selectedAddOnIds)
      ? initialDraft.selectedAddOnIds
      : []
  );
  const initialOfferParam = searchParams.get('offer');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(() => {
    if (initialOfferParam) return initialOfferParam;
    if (preservesSamePkgDraft && typeof initialDraft?.selectedOfferId === 'string') {
      return initialDraft.selectedOfferId;
    }
    return null;
  });
  const [couponInput, setCouponInput] = useState(() => {
    if (initialCoupon) return initialCoupon.toUpperCase();
    if (preservesSamePkgDraft && initialDraft?.couponInput) return initialDraft.couponInput;
    if (activeScratchOffer?.couponCode) return activeScratchOffer.couponCode;
    return '';
  });
  const [rewardSkipped, setRewardSkipped] = useState(false);
  const [serverValidatedCouponOffer, setServerValidatedCouponOffer] = useState<DynamicOffer | null>(null);
  const [serverCouponFeedback, setServerCouponFeedback] = useState<string | null>(null);
  const [serverCouponInvalid, setServerCouponInvalid] = useState(false);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [scratchNowMs, setScratchNowMs] = useState(() => Date.now());
  const [submittingChannel, setSubmittingChannel] = useState<BookingChannel | null>(null);
  const submittingRef = useRef(false);

  // Customer & pickup state
  const [fullName, setFullName] = useState(() => initialDraft?.fullName || '');
  const [email, setEmail] = useState(() => initialDraft?.email || '');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(() => initialDraft?.phoneWhatsapp || '');
  const [pickupLocation, setPickupLocation] = useState(() => initialDraft?.pickupLocation || '');
  const [pickupDetails, setPickupDetails] = useState(() => initialDraft?.pickupDetails || '');
  const [specialRequests, setSpecialRequests] = useState(
    () => initialDraft?.specialRequests || ''
  );

  const [pkgCategoryFilter, setPkgCategoryFilter] = useState<PackageFilterCategory>('all');
  const [pkgSearch, setPkgSearch] = useState('');
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [validationError, setValidationError] = useState('');
  const [submittedBooking, setSubmittedBooking] = useState<SubmittedBookingSummary | null>(null);
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState(false);

  const [step, setStep] = useState<number>(() => {
    if (initialResolvedPkg) return 2;
    return 1;
  });

  // Auto-carry active scratch coupon on arrival unless skipped
  useEffect(() => {
    if (rewardSkipped) return;
    if (!couponInput.trim() && activeScratchOffer?.couponCode) {
      setCouponInput(activeScratchOffer.couponCode);
    }
  }, [activeScratchOffer, couponInput, rewardSkipped]);

  // 1s timer for active scratch claim countdown during booking
  useEffect(() => {
    if (!scratchClaim) return;
    setScratchNowMs(Date.now());
    const id = window.setInterval(() => setScratchNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [scratchClaim]);

  const scratchRemainingMs = useMemo(() => {
    if (!scratchClaim) return 0;
    return Math.max(0, Date.parse(scratchClaim.expiresAt) - scratchNowMs);
  }, [scratchClaim, scratchNowMs]);
  const scratchExpired = Boolean(scratchClaim && scratchRemainingMs <= 0);

  useEffect(() => {
    if (!scratchExpired || !scratchClaim) return;
    if (couponInput.trim().toUpperCase() === scratchClaim.uniqueCode.toUpperCase()) {
      setServerValidatedCouponOffer(null);
      setServerCouponInvalid(true);
      setServerCouponFeedback('Your 10-minute scratch coupon has expired.');
    }
    void refreshScratchState();
  }, [scratchExpired, scratchClaim, couponInput, refreshScratchState]);

  // Sync URL query params when clicking links while BookingPage is mounted
  const searchKey = searchParams.toString();
  const initialMountRef = useRef(true);
  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    const pkgParam = searchParams.get('package');
    const dateParam = searchParams.get('date');
    const adultsParam = searchParams.get('adults');
    const guestsParam = searchParams.get('guests');
    const smallParam = searchParams.get('smallChildren');
    const olderParam = searchParams.get('olderChildren');
    const privParam = searchParams.get('privateVehicle');
    const scratchParam = searchParams.get('scratchCoupon');
    const cpnParam = scratchParam ?? searchParams.get('coupon');
    const offerParam = searchParams.get('offer');

    const matchedPkg = pkgParam ? resolvePackageFromParam(pkgParam) : undefined;
    if (matchedPkg) {
      const switchingPkg = matchedPkg.id !== selectedPkgId;
      setSelectedPkgId(matchedPkg.id);
      setPreselectedPkgId(matchedPkg.id);
      if (switchingPkg) {
        setSelectedAddOnIds([]);
        setSelectedOfferId(offerParam || null);
        setPrivateVehicle(privParam === '1');
      } else {
        if (offerParam !== null) {
          setSelectedOfferId(offerParam || null);
        }
        if (privParam === '1' || privParam === '0') {
          setPrivateVehicle(privParam === '1');
        }
      }
      setStep(2);
    } else {
      if (offerParam !== null) {
        setSelectedOfferId(offerParam || null);
      }
      setPreselectedPkgId(null);
      setStep(1);
    }

    if (scratchParam) {
      setRewardSkipped(false);
    }
    if (dateParam && dateParam >= todayIso) {
      setDate(dateParam);
    }
    const olderNum = Math.max(0, Number(olderParam) || 0);
    if (adultsParam) {
      setAdults(Math.max(1, Number(adultsParam) || 1) + olderNum);
    } else if (guestsParam) {
      setAdults(Math.max(1, Number(guestsParam) || 1) + olderNum);
    }
    if (smallParam !== null) {
      setFreeChildrenCount(Math.max(0, Number(smallParam) || 0));
    }
    if (cpnParam !== null) {
      setCouponInput(cpnParam.toUpperCase());
    }
    setSubmittedBooking(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  useEffect(() => {
    setPreferredTime((current) =>
      availableTimeSlots.includes(current)
        ? current
        : availableTimeSlots[0] || rawSelectedPkg.pickupTiming
    );
  }, [availableTimeSlots, rawSelectedPkg.pickupTiming]);

  const pkgPricing = calculatePackagePricing(rawSelectedPkg, siteSettings);
  const isPrivatePackage = pkgPricing.isFixedPackage;

  // Validate manual or carried coupon codes directly against server-side expiry & eligibility
  useEffect(() => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setServerValidatedCouponOffer(null);
      setServerCouponFeedback(null);
      setServerCouponInvalid(false);
      setValidatingCoupon(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setValidatingCoupon(true);
      try {
        const resp = await fetch('/api/scratch/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            packageId: rawSelectedPkg.id,
            travelDate: date,
            adults,
            children: freeChildrenCount,
            childrenAges,
            privateVehicle: isPrivatePackage || privateVehicle,
            addOnIds: selectedAddOnIds,
            couponCode: clean,
            visitorKey: getOrCreateClientVisitorKey(),
          }),
        });
        if (!resp.ok) return;
        const parsed = await readJsonSafe<{
          eligible: boolean;
          reason: string;
          couponStatus: 'none' | 'applied' | 'invalid';
          appliedOffer: DynamicOffer | null;
        }>(resp);
        const data = parsed.data;
        if (!data) return;
        if (data.eligible && data.appliedOffer) {
          setServerValidatedCouponOffer(data.appliedOffer);
          setServerCouponInvalid(false);
          setServerCouponFeedback(data.reason);
        } else {
          setServerValidatedCouponOffer(null);
          setServerCouponInvalid(true);
          setServerCouponFeedback(data.reason);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setValidatingCoupon(false);
        }
      } finally {
        setValidatingCoupon(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [
    couponInput,
    rawSelectedPkg.id,
    date,
    adults,
    freeChildrenCount,
    childrenAges,
    isPrivatePackage,
    privateVehicle,
    selectedAddOnIds,
  ]);

  const effectiveOffers = useMemo(() => {
    const merged: DynamicOffer[] = [...dynamicOffers];
    if (activeScratchOffer && !rewardSkipped) {
      if (!merged.some((o) => o.id === activeScratchOffer.id)) {
        merged.unshift(activeScratchOffer);
      }
    }
    if (serverValidatedCouponOffer && !rewardSkipped) {
      if (
        !merged.some(
          (o) => o.couponCode?.toUpperCase() === serverValidatedCouponOffer.couponCode?.toUpperCase()
        )
      ) {
        merged.unshift(serverValidatedCouponOffer);
      }
    }
    return merged;
  }, [dynamicOffers, activeScratchOffer, serverValidatedCouponOffer, rewardSkipped]);

  const activePackageOffers = useMemo(
    () => getActiveOffersForPackage(offers, rawSelectedPkg.id, date),
    [offers, rawSelectedPkg.id, date]
  );

  // Filter out redundant private-transfer add-on if privateVehicle or per_vehicle model applies
  const visibleAddOns = useMemo(
    () =>
      rawSelectedPkg.addOns
        .filter(
          (a) =>
            !(
              a.id === 'private-transfer' &&
              (isPrivatePackage || (privateVehicle && Boolean(rawSelectedPkg.privateVehiclePrice)))
            )
        )
        .map((a) => getLocalizedAddOn(a, language)),
    [rawSelectedPkg.addOns, rawSelectedPkg.privateVehiclePrice, isPrivatePackage, privateVehicle, language]
  );

  const pricing = useMemo(
    () =>
      calculateBookingPrice({
        pkg: rawSelectedPkg,
        adults,
        children: freeChildrenCount,
        childrenAges,
        childPricingDefaults: siteSettings,
        privateVehicle,
        addOnIds: selectedAddOnIds,
        offers: effectiveOffers,
        selectedOfferId,
        couponCode: rewardSkipped ? '' : couponInput,
        referenceDateIso: date,
      }),
    [
      rawSelectedPkg,
      adults,
      freeChildrenCount,
      childrenAges,
      siteSettings,
      privateVehicle,
      selectedAddOnIds,
      effectiveOffers,
      selectedOfferId,
      rewardSkipped,
      couponInput,
      date,
    ]
  );

  const marketingConsent = useMarketingConsent();

  useEffect(() => {
    if (!marketingConsent || submittedBooking || !rawSelectedPkg?.id) return;
    trackMetaInitiateCheckout({
      contentIds: [rawSelectedPkg.id],
      contentName: rawSelectedPkg.name,
      contentCategory: rawSelectedPkg.subCategory || rawSelectedPkg.category,
      value: pricing.finalTotalAed,
      currency: 'AED',
      numItems: Math.max(1, adults),
      routeKey: '/booking',
    });
  }, [
    marketingConsent,
    submittedBooking,
    rawSelectedPkg.id,
    rawSelectedPkg.name,
    rawSelectedPkg.subCategory,
    rawSelectedPkg.category,
    pricing.finalTotalAed,
    adults,
  ]);

  // Exactly 3 Steps:
  // Step 1: Choose Your Safari | Step 2: Customize Your Booking | Step 3: Customer & Pickup Details
  const isStep1Valid = Boolean(rawSelectedPkg && rawSelectedPkg.id);
  const dateValid = Boolean(date && date >= todayIso);
  const slotValid = Boolean(preferredTime.trim());
  const guestsValid = adults >= 1 && !pricing.guestLimitError;
  const isStep2Valid = dateValid && slotValid && guestsValid;

  const nameValid = fullName.trim().length >= 2;
  const phoneValid = isValidPhoneNumber(phoneWhatsapp);
  const emailValid = isValidEmail(email);
  const pickupValid = pickupLocation.trim().length >= 3;
  const isStep3Valid = nameValid && phoneValid && emailValid && pickupValid;

  const highestReachableStep = useMemo(() => {
    if (!isStep1Valid) return 1;
    if (!isStep2Valid) return 2;
    return 3;
  }, [isStep1Valid, isStep2Valid]);

  useEffect(() => {
    if (step > highestReachableStep) {
      setStep(highestReachableStep);
    }
  }, [step, highestReachableStep]);

  const currentStepValid =
    step === 1
      ? isStep1Valid
      : step === 2
      ? isStep2Valid
      : isStep1Valid && isStep2Valid && isStep3Valid;

  const pageRef = useRef<HTMLDivElement>(null);
  const bookingWorkspaceRef = useRef<HTMLDivElement>(null);
  const hasInitializedStepScrollRef = useRef(false);

  // Save draft to sessionStorage
  useEffect(() => {
    if (submittedBooking) {
      clearBookingDraftState({
        fullName,
        email,
        phoneWhatsapp,
      });
      return;
    }
    try {
      const payload: BookingDraftState = {
        step,
        selectedPkgId,
        date,
        preferredTime,
        adults,
        freeChildrenCount,
        privateVehicle,
        selectedAddOnIds,
        selectedOfferId,
        couponInput,
        fullName,
        email,
        phoneWhatsapp,
        pickupLocation,
        pickupDetails,
        specialRequests,
      };
      window.sessionStorage.setItem(BOOKING_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [
    submittedBooking,
    step,
    selectedPkgId,
    date,
    preferredTime,
    adults,
    freeChildrenCount,
    privateVehicle,
    selectedAddOnIds,
    selectedOfferId,
    couponInput,
    fullName,
    email,
    phoneWhatsapp,
    pickupLocation,
    pickupDetails,
    specialRequests,
  ]);

  useEffect(() => {
    if (!hasInitializedStepScrollRef.current) {
      hasInitializedStepScrollRef.current = true;
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      const target = bookingWorkspaceRef.current;
      if (!target) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        return;
      }
      const headerHeight =
        Math.ceil(document.querySelector('header')?.getBoundingClientRect().height || 72) + 16;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top,
        left: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [step, submittedBooking]);

  const filteredPackages = useMemo(() => {
    const q = pkgSearch.trim().toLowerCase();
    const list = packages.filter((pkg) => {
      const sub = (pkg.subCategory || '').toLowerCase();
      const slug = pkg.slug.toLowerCase();
      let catOk = true;
      if (pkgCategoryFilter === 'evening') {
        catOk = sub.includes('evening') || slug.includes('evening');
      } else if (pkgCategoryFilter === 'morning') {
        catOk = sub.includes('morning') || slug.includes('morning');
      } else if (pkgCategoryFilter === 'private') {
        catOk = sub.includes('private') || slug.includes('private');
      } else if (pkgCategoryFilter === 'buggy') {
        catOk = sub.includes('buggy') || pkg.id === 'pkg-evening-buggy-2seater';
      } else if (pkgCategoryFilter === 'experience') {
        catOk = pkg.category === 'experience';
      }
      if (!catOk) return false;
      if (!q) return true;
      const localized = getLocalizedPackage(pkg, language);
      return (
        pkg.name.toLowerCase().includes(q) ||
        sub.includes(q) ||
        pkg.shortDescription.toLowerCase().includes(q) ||
        localized.name.toLowerCase().includes(q) ||
        localized.shortDescription.toLowerCase().includes(q)
      );
    });

    if (preselectedPkgId) {
      return [...list].sort((a, b) => {
        if (a.id === preselectedPkgId && b.id !== preselectedPkgId) return -1;
        if (b.id === preselectedPkgId && a.id !== preselectedPkgId) return 1;
        return 0;
      });
    }
    return list;
  }, [packages, pkgCategoryFilter, pkgSearch, language, preselectedPkgId]);

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCardExpanded = (pkgId: string) => {
    setExpandedCardIds((prev) => ({
      ...prev,
      [pkgId]: !prev[pkgId],
    }));
  };

  const handleSelectPackageAndAdvance = (pkgId: string) => {
    if (pkgId !== selectedPkgId) {
      setSelectedPkgId(pkgId);
      setSelectedAddOnIds([]);
      setSelectedOfferId(null);
      setPrivateVehicle(false);
    }
    setValidationError('');
    setStep(2);
  };

  const handleSkipReward = () => {
    setRewardSkipped(true);
    setCouponInput('');
    setSelectedOfferId(null);
    setServerValidatedCouponOffer(null);
    setServerCouponFeedback(null);
    setServerCouponInvalid(false);
  };

  const validateStep = (targetStep: number): boolean => {
    setValidationError('');
    if (targetStep === 1 && !isStep1Valid) {
      setValidationError(t.booking.step1.heading);
      return false;
    }
    if (targetStep === 2) {
      if (!dateValid) {
        setValidationError(t.booking.step4.validationDate);
        return false;
      }
      if (pricing.guestLimitError) {
        setValidationError(pricing.guestLimitError);
        return false;
      }
    }
    if (targetStep === 3) {
      if (!nameValid) {
        setValidationError(t.booking.step4.validationName);
        return false;
      }
      if (!phoneValid) {
        setValidationError(t.booking.step4.validationPhone);
        return false;
      }
      if (!emailValid) {
        setValidationError(t.booking.step4.validationEmail);
        return false;
      }
      if (!pickupValid) {
        setValidationError(t.booking.step4.validationPickup);
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleBack = () => {
    setValidationError('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleStepJump = (targetId: number) => {
    if (submittedBooking) return;
    if (targetId > highestReachableStep) {
      validateStep(highestReachableStep);
      return;
    }
    setValidationError('');
    setStep(targetId);
  };

  const submitBookingWithChannel = async (channel: BookingChannel) => {
    if (submittedBooking || submittingChannel || submittingRef.current) return;

    setTouchedFields({
      fullName: true,
      phoneWhatsapp: true,
      email: true,
      pickupLocation: true,
      date: true,
    });
    if (!validateStep(2)) {
      setStep(2);
      return;
    }
    if (!validateStep(3)) {
      setStep(3);
      return;
    }

    submittingRef.current = true;
    setSubmittingChannel(channel);
    setValidationError('');

    let confirmed: BookingRecord;
    try {
      const payload = {
        packageId: rawSelectedPkg.id,
        travelDate: date,
        preferredTime,
        adults,
        smallChildren: freeChildrenCount,
        privateVehicle: isPrivatePackage || privateVehicle,
        addOnIds: selectedAddOnIds,
        pickupLocation: pickupLocation.trim(),
        pickupDetails: pickupDetails.trim(),
        specialRequests: specialRequests.trim(),
        customerName: fullName.trim(),
        customerPhone: phoneWhatsapp.trim(),
        customerEmail: email.trim(),
        couponCode: !rewardSkipped ? couponInput.trim() || undefined : undefined,
        offerId: !rewardSkipped ? pricing.appliedOfferId : null,
        visitorKey: getOrCreateClientVisitorKey(),
        whatsappDispatched: channel === 'whatsapp_inquiry',
        bookingChannel: channel,
      };
      const resp = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, clientRequestId: getBookingRequestId(payload) }),
      });
      const parsed = await readJsonSafe<unknown>(resp);
      if (!resp.ok) {
        setValidationError(extractApiErrorMessage(parsed.data, t.booking.step4.offerRedeemError));
        // Preserve inputs and coupon on failure; refreshing could change the request ID.
        return;
      }
      const receipt = getConfirmedBooking(parsed.data);
      if (!receipt) throw new Error('Booking confirmation unavailable');
      confirmed = receipt;
    } catch {
      setValidationError('We could not confirm your booking. Please try again with the same details.');
      return;
    } finally {
      submittingRef.current = false;
      setSubmittingChannel(null);
    }

    const referenceId = confirmed.bookingReference;
    const confirmedAddOns = confirmed.addOnsTotalAed ?? pricing.addOnsTotalAed;
    const confirmedPricing = {
      ...pricing,
      unitAdultSaleAed: confirmed.unitAdultSaleAed ?? pricing.unitAdultSaleAed,
      isFixedPackage: confirmed.isFixedPackage ?? pricing.isFixedPackage,
      originalTotalAed: confirmed.originalAmountAed - confirmedAddOns,
      baselineTotalAed: confirmed.originalAmountAed - confirmed.packageDiscountAed - confirmedAddOns,
      packageDiscountAed: confirmed.packageDiscountAed,
      promotionalSavingsAed: confirmed.promoDiscountAed,
      totalDiscountAed: confirmed.packageDiscountAed + confirmed.promoDiscountAed,
      addOnsTotalAed: confirmedAddOns,
      finalTotalAed: confirmed.finalAmountAed,
      appliedOfferId: confirmed.appliedOfferId,
      appliedOfferTitle: confirmed.appliedOfferTitle,
      appliedCouponCode: confirmed.couponCode,
      vehiclesCount: confirmed.vehiclesCount,
      freeChildrenCount: confirmed.smallChildren,
    };
    void Promise.allSettled([refreshPublicOffers(), refreshScratchState()]);

    const { url } = buildBookingWhatsAppUrl({
      referenceId,
      pkg: rawSelectedPkg,
      date,
      preferredTime,
      adults,
      freeChildrenCount,
      privateVehicle: isPrivatePackage || privateVehicle,
      selectedAddOnIds: confirmed.selectedAddOns.map((item) => item.id),
      customer: {
        fullName: fullName.trim(),
        phoneWhatsapp: phoneWhatsapp.trim(),
        email: email.trim(),
        pickupLocation: pickupLocation.trim(),
        pickupDetails: pickupDetails.trim(),
        specialRequests: specialRequests.trim(),
      },
      pricing: confirmedPricing,
    });

    if (channel === 'whatsapp_inquiry') {
      launchExternalUrlSafely(url);
    }

    const selectedAddOnNames = confirmed.selectedAddOns.map((a) => `${a.name} (+AED ${a.priceAed})`);

    const isPrivateRate =
      isPrivatePackage || Boolean(privateVehicle && rawSelectedPkg.privateVehiclePrice);
    const effectiveUnit =
      !isPrivatePackage && privateVehicle && rawSelectedPkg.privateVehiclePrice
        ? rawSelectedPkg.privateVehiclePrice
        : confirmedPricing.unitAdultSaleAed;
    const packageUnitPriceLabel = isPrivateRate
      ? `AED ${effectiveUnit.toLocaleString('en-US')} (${selectedPkg.unitDisplayLabel || t.common.perVehicle})`
      : `AED ${confirmedPricing.unitAdultSaleAed.toLocaleString('en-US')} ${t.common.perAdult}`;

    try { window.sessionStorage.removeItem(BOOKING_REQUEST_KEY); } catch { /* unavailable */ }
    setSubmittedBooking({
      channel,
      referenceId,
      whatsappUrl: url,
      packageName:
        selectedPkg.name +
        (!isPrivatePackage && privateVehicle ? ` (${t.packageDetail.privateUpgradeToggle})` : ''),
      packageUnitPriceLabel,
      date,
      preferredTime,
      adults,
      freeChildrenCount: confirmedPricing.freeChildrenCount,
      addOnsTotalAed: confirmedPricing.addOnsTotalAed,
      originalTotalAed: confirmedPricing.baselineTotalAed + confirmedPricing.addOnsTotalAed,
      discountAed: confirmedPricing.promotionalSavingsAed,
      finalTotalAed: confirmedPricing.finalTotalAed,
      vehiclesCount: confirmedPricing.vehiclesCount,
      appliedOfferTitle: confirmedPricing.appliedOfferTitle,
      appliedCouponCode: confirmedPricing.appliedCouponCode,
      fullName: fullName.trim(),
      phoneWhatsapp: phoneWhatsapp.trim(),
      email: email.trim(),
      pickupLocation: pickupLocation.trim(),
      pickupDetails: pickupDetails.trim(),
      specialRequests: specialRequests.trim(),
      selectedAddOnNames,
    });

    trackMetaLead({
      referenceId,
      contentName: rawSelectedPkg.name,
      contentCategory: rawSelectedPkg.subCategory || rawSelectedPkg.category,
      value: confirmedPricing.finalTotalAed,
      currency: 'AED',
      leadType: channel === 'whatsapp_inquiry' ? 'whatsapp_inquiry' : 'booking',
    });
  };

  const STEPS = [
    { id: 1, label: t.booking.steps.packageTitle },
    { id: 2, label: t.booking.steps.dateGuestsTitle },
    { id: 3, label: t.booking.steps.confirmTitle },
  ] as const;

  const minGuests = rawSelectedPkg.minGuests ?? 1;
  const maxGuests = rawSelectedPkg.maxGuests ?? rawSelectedPkg.maxCapacity ?? 30;
  const totalSeatsUsed = adults + freeChildrenCount;
  const showFixedVehicleBreakdown =
    isPrivatePackage || Boolean(privateVehicle && rawSelectedPkg.privateVehiclePrice);

  useScrollReveal(pageRef, [step, Boolean(submittedBooking), filteredPackages.length, language]);

  const renderFareBreakdownRows = () => {
    const baselineFareWithAddons = pricing.baselineTotalAed + pricing.addOnsTotalAed;
    return (
      <dl className="space-y-2.5 text-sm tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-[#5D554B]">
            {showFixedVehicleBreakdown
              ? `${t.booking.summary.privateVehicleLine}${pricing.vehiclesCount > 1 ? ` (× ${pricing.vehiclesCount})` : ''}`
              : `${t.booking.summary.basePackageLabel} (${adults} × AED ${pricing.unitAdultSaleAed.toLocaleString('en-US')})`}
          </dt>
          <dd className="font-price font-semibold text-[#141210]">
            AED {pricing.baselineTotalAed.toLocaleString('en-US')}
          </dd>
        </div>

        {pricing.freeAdults > 0 && (
          <div className="flex justify-between gap-4 text-[#116B3C]">
            <dt className="font-semibold">
              {t.packageDetail.freeAdultsAdded} ({pricing.freeAdults})
            </dt>
            <dd className="font-price font-semibold">AED 0</dd>
          </div>
        )}

        {pricing.freeChildrenCount > 0 && (
          <div className="flex justify-between gap-4 text-[#116B3C]">
            <dt>
              {t.booking.summary.freeChildrenLine} ({pricing.freeChildrenCount})
            </dt>
            <dd className="font-price font-semibold">AED 0</dd>
          </div>
        )}

        {pricing.addOnsTotalAed > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-[#5D554B]">{t.booking.summary.addOnsLine}</dt>
            <dd className="font-price font-semibold text-[#141210]">
              +AED {pricing.addOnsTotalAed.toLocaleString('en-US')}
            </dd>
          </div>
        )}

        <div className="flex justify-between gap-4 border-t border-dashed border-[#E5DAC8] pt-2 text-xs text-[#5D554B]">
          <dt>Original Subtotal</dt>
          <dd className="font-price font-semibold text-[#141210]">
            AED {baselineFareWithAddons.toLocaleString('en-US')}
          </dd>
        </div>

        {pricing.appliedOfferTitle && pricing.promotionalSavingsAed > 0 && (
          <div className="flex justify-between gap-4 text-[#116B3C]">
            <dt className="font-semibold">
              {t.booking.summary.discountLine}
              {pricing.appliedCouponCode ? ` (${pricing.appliedCouponCode})` : ''}
            </dt>
            <dd className="font-price font-semibold">
              -AED {pricing.promotionalSavingsAed.toLocaleString('en-US')}
            </dd>
          </div>
        )}

        <div className="flex justify-between gap-4 border-t border-[#E5DAC8] pt-3 text-base font-semibold text-[#141210]">
          <dt>{t.booking.summary.totalDue}</dt>
          <dd
            key={pricing.finalTotalAed}
            className="counter-pop font-price text-lg font-semibold text-[#B8531E]"
          >
            AED {pricing.finalTotalAed.toLocaleString('en-US')}
          </dd>
        </div>
      </dl>
    );
  };

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-28 lg:pb-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.bookNow}</span>
        </nav>

        <div
          ref={bookingWorkspaceRef}
          className="mt-5 scroll-mt-24 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.booking.eyebrow}
            </p>
            <h1
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold tracking-tight leading-tight text-[#141210] [text-wrap:balance]"
            >
              {t.booking.title}
            </h1>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-3d mt-2.5 max-w-xl text-sm sm:text-[15px] leading-relaxed text-[#5D554B]"
            >
              {t.booking.subtitle}
            </p>
          </div>
        </div>

        {/* Persistent Scratch Reward & Live 10-Min Countdown Banner */}
        {!submittedBooking && scratchClaim && !scratchExpired && !rewardSkipped && (
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#C68B3C]/65 bg-[#141210] px-4 py-3.5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E4B36C]" aria-hidden="true" />
              <div className="min-w-0 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-price text-sm font-semibold text-white">
                    AED {scratchClaim.discountAed} Off One Guest
                  </strong>
                  <span className="rounded border border-[#C68B3C]/60 bg-[#C68B3C]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F1C98D]">
                    {scratchClaim.uniqueCode}
                  </span>
                  <span className="font-price inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-semibold text-[#E4B36C] tabular-nums">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>{formatCountdownMmSs(scratchRemainingMs)}</span>
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#D2C0A4]">
                  Choose any safari package and enjoy AED {scratchClaim.discountAed} off one guest&apos;s fare. Additional guests are charged at their regular rates.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {pricing.appliedOfferId && pricing.promotionalSavingsAed > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#116B3C] px-2.5 py-1.5 text-[11px] font-semibold text-white">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Applied</span>
                </span>
              )}
              <button
                type="button"
                onClick={handleSkipReward}
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-semibold text-[#E7DED2] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Skip Reward</span>
              </button>
            </div>
          </div>
        )}

        {!submittedBooking && scratchClaim && !scratchExpired && rewardSkipped && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D2C0A4] bg-white px-4 py-2.5 text-xs text-[#5D554B]">
            <span>
              Reward skipped — continuing with standard rates. (Coupon expires in{' '}
              <strong className="font-price tabular-nums text-[#141210]">
                {formatCountdownMmSs(scratchRemainingMs)}
              </strong>
              )
            </span>
            <button
              type="button"
              onClick={() => {
                setRewardSkipped(false);
                setCouponInput(scratchClaim.uniqueCode);
              }}
              className="font-semibold text-[#B8531E] hover:underline cursor-pointer"
            >
              Re-apply AED {scratchClaim.discountAed} Coupon
            </button>
          </div>
        )}

        {/* Animated 3-Step Progress Indicator */}
        {!submittedBooking && (
          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#5D554B] tabular-nums">
              <span>
                Step {step} of {STEPS.length} ·{' '}
                <strong className="text-[#141210]">{STEPS[step - 1].label}</strong>
              </span>
              <span className="hidden sm:inline">{t.booking.summary.freeCancellationNote}</span>
            </div>

            <div aria-hidden="true" className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5DAC8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8531E] to-[#C68B3C] transition-all duration-300"
                style={{ width: `${(step / STEPS.length) * 100}%` }}
              />
            </div>

            <ol className="grid grid-cols-3 gap-2" aria-label={t.booking.eyebrow}>
              {STEPS.map((s) => {
                const active = step === s.id;
                const locked = s.id > highestReachableStep;
                const completed = !locked && s.id < step;

                return (
                  <li key={s.id} className="min-w-0">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => handleStepJump(s.id)}
                      aria-current={active ? 'step' : undefined}
                      aria-disabled={locked || undefined}
                      className={`btn-tactile flex w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition-colors min-h-[44px] ${
                        active
                          ? 'border-[#B8531E] bg-[#B8531E] text-white shadow-xs cursor-pointer'
                          : locked
                          ? 'border-[#E5DAC8] bg-[#FAF7F2] text-[#9C9083] opacity-75 cursor-not-allowed'
                          : completed
                          ? 'border-[#116B3C]/40 bg-[#116B3C]/10 text-[#116B3C] hover:bg-[#116B3C]/15 cursor-pointer'
                          : 'border-[#D2C0A4] bg-white text-[#141210] hover:bg-[#F2ECE1] cursor-pointer'
                      }`}
                    >
                      {completed ? (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : locked ? (
                        <Lock className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                      ) : (
                        <span className="font-price tabular-nums shrink-0">{s.id}.</span>
                      )}
                      <span className="truncate">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Mobile Fixed Bottom Summary Bar (<= 13% viewport height) + Expandable Breakdown Sheet */}
        {!submittedBooking && (
          <>
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D2C0A4] bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-[0_-8px_24px_-8px_rgba(20,18,16,0.16)] lg:hidden safe-bottom">
              <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setMobileSummaryExpanded((v) => !v)}
                  aria-expanded={mobileSummaryExpanded}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#141210]">{selectedPkg.name}</p>
                    <p className="text-[11px] text-[#5D554B] tabular-nums">
                      {date} · {totalSeatsUsed} {t.quickSearch.guests}
                      {pricing.promotionalSavingsAed > 0
                        ? ` · -AED ${pricing.promotionalSavingsAed}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-price text-base font-semibold text-[#B8531E] tabular-nums">
                      AED {pricing.finalTotalAed.toLocaleString('en-US')}
                    </span>
                    {mobileSummaryExpanded ? (
                      <ChevronDown className="h-4 w-4 text-[#5D554B]" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-4 w-4 text-[#5D554B]" aria-hidden="true" />
                    )}
                  </div>
                </button>
              </div>
            </div>

            {mobileSummaryExpanded && (
              <div
                className="fixed inset-0 z-40 flex items-end bg-[#141210]/55 backdrop-blur-[1px] lg:hidden"
                onClick={() => setMobileSummaryExpanded(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={t.booking.summary.eyebrow}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-h-[78vh] overflow-y-auto rounded-t-2xl border-t border-[#D2C0A4] bg-white p-5 shadow-2xl safe-bottom step-fade-in"
                >
                  <div className="flex items-center justify-between border-b border-[#E5DAC8] pb-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8531E]">
                        {t.booking.summary.eyebrow}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#141210]">
                        {selectedPkg.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileSummaryExpanded(false)}
                      aria-label={t.common.close}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] text-[#141210]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4">{renderFareBreakdownRows()}</div>
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-4 sm:mt-6 lg:mt-8 grid grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12">
          {/* Main 3-Step Interactive Booking Workspace */}
          <div className="lg:col-span-8 rounded-2xl border border-[#D2C0A4] bg-white p-5 sm:p-8 shadow-sm">
            {submittedBooking ? (
              /* Confirmation Screen for Direct Request or WhatsApp Inquiry (NO message preview / NO copy-message button) */
              <div className="py-2 step-fade-in">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#116B3C]/12 text-[#116B3C]">
                      {submittedBooking.channel === 'whatsapp_inquiry' ? (
                        <WhatsAppIcon className="h-6 w-6" />
                      ) : (
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
                        {submittedBooking.channel === 'whatsapp_inquiry'
                          ? t.booking.confirmation.eyebrow
                          : t.booking.confirmation.directEyebrow}
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#141210]">
                        {submittedBooking.channel === 'whatsapp_inquiry'
                          ? t.booking.confirmation.title
                          : t.booking.confirmation.directTitle}
                      </h2>
                    </div>
                  </div>
                  <span className="font-price rounded-md border border-[#C68B3C]/50 bg-[#F2ECE1] px-3 py-1.5 text-xs font-semibold text-[#7C3E1D] tabular-nums">
                    {t.booking.confirmation.referenceLabel}: {submittedBooking.referenceId}
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-[#C68B3C]/45 bg-[#FAF7F2] p-4 text-sm leading-relaxed text-[#221E1A]">
                  <p>
                    {submittedBooking.channel === 'whatsapp_inquiry'
                      ? t.booking.confirmation.subtitle
                      : t.booking.confirmation.directSubtitle}
                  </p>
                </div>

                <dl className="mt-6 divide-y divide-[#E5DAC8] rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] px-5 py-2 text-sm tabular-nums">
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#5D554B]">{t.booking.confirmation.packageLabel}</dt>
                    <dd className="text-end font-semibold text-[#141210]">
                      {submittedBooking.packageName} ({submittedBooking.packageUnitPriceLabel})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#5D554B]">{t.booking.confirmation.dateLabel}</dt>
                    <dd className="text-end font-semibold text-[#141210]">
                      {submittedBooking.date} · {submittedBooking.preferredTime}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#5D554B]">{t.booking.confirmation.guestsLabel}</dt>
                    <dd className="text-end font-semibold text-[#141210]">
                      {submittedBooking.adults} {t.booking.step3.adultsLabel}
                      {submittedBooking.freeChildrenCount > 0
                        ? ` · ${submittedBooking.freeChildrenCount} Free Child (1–${freeAgeCutoff} yrs)`
                        : ''}
                      {submittedBooking.vehiclesCount > 1
                        ? ` · × ${submittedBooking.vehiclesCount} ${t.booking.summary.vehiclesLabel}`
                        : ''}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#5D554B]">{t.booking.confirmation.pickupLabel}</dt>
                    <dd className="text-end font-semibold text-[#141210]">
                      {submittedBooking.pickupLocation}
                      {submittedBooking.pickupDetails ? ` (${submittedBooking.pickupDetails})` : ''}
                    </dd>
                  </div>
                  {submittedBooking.selectedAddOnNames.length > 0 && (
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-[#5D554B]">{t.booking.summary.addOnsLine}</dt>
                      <dd className="text-end font-semibold text-[#141210]">
                        {submittedBooking.selectedAddOnNames.join(', ')}
                      </dd>
                    </div>
                  )}
                  {submittedBooking.discountAed > 0 && (
                    <div className="flex justify-between gap-4 py-2.5 text-[#116B3C]">
                      <dt>
                        {t.booking.summary.discountLine}
                        {submittedBooking.appliedCouponCode
                          ? ` (${submittedBooking.appliedCouponCode})`
                          : ''}
                      </dt>
                      <dd className="font-price font-semibold">
                        -AED {submittedBooking.discountAed.toLocaleString('en-US')}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 py-3 text-base font-semibold text-[#141210]">
                    <dt>{t.booking.confirmation.totalLabel}</dt>
                    <dd className="font-price text-lg text-[#B8531E]">
                      AED {submittedBooking.finalTotalAed.toLocaleString('en-US')}
                    </dd>
                  </div>
                </dl>

                <div className="mt-7 flex flex-wrap gap-3">
                  {submittedBooking.channel === 'whatsapp_inquiry' && (
                    <a
                      href={submittedBooking.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[#116B3C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0C502C] min-h-[46px]"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>{t.booking.confirmation.openWhatsappAgain}</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedBooking(null);
                      try { window.sessionStorage.removeItem(BOOKING_REQUEST_KEY); } catch { /* unavailable */ }
                      setStep(1);
                    }}
                    className="btn-tactile inline-flex items-center gap-2 rounded-xl border border-[#D2C0A4] bg-white px-5 py-3 text-sm font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[46px]"
                  >
                    <Edit3 className="h-4 w-4 text-[#5D554B]" aria-hidden="true" />
                    <span>{t.booking.confirmation.bookAnother}</span>
                  </button>

                  <Link
                    to="/"
                    className="btn-tactile inline-flex items-center gap-2 rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] px-5 py-3 text-sm font-semibold text-[#5D554B] hover:text-[#141210] min-h-[46px]"
                  >
                    <span>{t.booking.confirmation.backHome}</span>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* STEP 1 — CHOOSE YOUR SAFARI (Compact Horizontal Cards + See More + Select -> Auto-Advance) */}
                {step === 1 && (
                  <div key="step-1" className="step-fade-in">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium text-[#141210]">
                        {t.booking.step1.heading}
                      </h2>
                      <span className="text-xs font-medium text-[#5D554B] tabular-nums">
                        {filteredPackages.length} {t.common.packagesCount}
                      </span>
                    </div>

                    {preselectedPkgId && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8531E]/40 bg-[#FAF7F2] px-4 py-3 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Check className="h-4 w-4 shrink-0 text-[#B8531E]" aria-hidden="true" />
                          <span className="truncate text-[#141210]">
                            Preselected: <strong>{selectedPkg.name}</strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectPackageAndAdvance(rawSelectedPkg.id)}
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer whitespace-nowrap"
                        >
                          <span>{t.booking.step1.nextButton}</span>
                          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    <div className="mt-5 flex flex-col gap-3">
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { id: 'all', label: t.booking.step1.filterAll },
                            { id: 'morning', label: t.booking.step1.filterMorning },
                            { id: 'evening', label: t.booking.step1.filterEvening },
                            { id: 'private', label: t.booking.step1.filterPrivate },
                            { id: 'buggy', label: t.booking.step1.filterBuggy },
                            { id: 'experience', label: t.booking.step1.filterExperiences },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setPkgCategoryFilter(cat.id)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer min-h-[44px] sm:min-h-[38px] whitespace-nowrap ${
                              pkgCategoryFilter === cat.id
                                ? 'border-[#141210] bg-[#141210] text-white'
                                : 'border-[#D2C0A4] bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D554B]"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={pkgSearch}
                            onChange={(e) => setPkgSearch(e.target.value)}
                            placeholder={t.packagesPage.searchPlaceholder}
                            aria-label={t.packagesPage.searchPlaceholder}
                            className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-9 pe-4 py-2.5 text-sm text-[#141210] min-h-[44px]"
                          />
                        </div>

                        <div className="relative flex items-center gap-2">
                          <Tag
                            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8531E]"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => {
                              setRewardSkipped(false);
                              setCouponInput(e.target.value.toUpperCase());
                            }}
                            placeholder="Have a coupon code? (Optional)"
                            aria-label="Coupon code"
                            className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-9 pe-3 py-2.5 text-xs font-mono uppercase text-[#141210] min-h-[44px]"
                          />
                          {couponInput.trim() && (
                            <button
                              type="button"
                              onClick={handleSkipReward}
                              title="Clear coupon"
                              className="shrink-0 rounded-xl border border-[#D2C0A4] bg-white px-3 py-2.5 text-xs font-semibold text-[#5D554B] hover:text-[#141210] cursor-pointer min-h-[44px]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {couponInput.trim() && (serverCouponFeedback || validatingCoupon) && (
                        <p
                          className={`text-xs font-semibold ${
                            validatingCoupon
                              ? 'text-[#5D554B]'
                              : serverCouponInvalid
                              ? 'text-[#B91C1C]'
                              : 'text-[#116B3C]'
                          }`}
                        >
                          {validatingCoupon ? 'Checking coupon eligibility…' : serverCouponFeedback}
                        </p>
                      )}
                    </div>

                    {/* Compact Horizontal Package Cards */}
                    <div className="mt-5 space-y-3">
                      {filteredPackages.map((rawPkg, idx) => {
                        const locPkg = getLocalizedPackage(rawPkg, language);
                        const p = calculatePackagePricing(rawPkg, siteSettings);
                        const isSelected = rawPkg.id === rawSelectedPkg.id;
                        const isExpanded = Boolean(expandedCardIds[rawPkg.id]);
                        const pkgOffers = getActiveOffersForPackage(offers, rawPkg.id);
                        const topOffer = pkgOffers[0];
                        const cardCoupon = !rewardSkipped
                          ? serverValidatedCouponOffer || activeScratchOffer
                          : null;
                        const cardCouponApplies = Boolean(
                          cardCoupon &&
                            (!cardCoupon.allowedPackageIds?.length ||
                              cardCoupon.allowedPackageIds.includes('all') ||
                              cardCoupon.allowedPackageIds.includes(rawPkg.id))
                        );

                        return (
                          <article
                            key={rawPkg.id}
                            data-scroll-reveal
                            data-reveal-delay={Math.min(idx * 45, 220)}
                            onMouseMove={tiltHandlers.onMouseMove}
                            onMouseLeave={tiltHandlers.onMouseLeave}
                            className={`reveal-3d card-3d-interactive overflow-hidden rounded-xl border transition-colors ${
                              isSelected
                                ? 'border-[#B8531E] bg-[#FAF7F2] ring-1 ring-[#B8531E]/60'
                                : 'border-[#E5DAC8] bg-white hover:border-[#C68B3C]'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-stretch">
                              {/* Small Landscape Thumbnail */}
                              <div className="img-reveal relative aspect-[2/1] sm:aspect-auto sm:w-44 md:w-48 shrink-0 overflow-hidden bg-[#221E1A]">
                                <OptimizedImage
                                  src={locPkg.coverImage}
                                  alt={locPkg.coverAlt}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                                {cardCouponApplies && cardCoupon ? (
                                  <span className="font-price absolute top-2 start-2 rounded bg-[#116B3C] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums shadow-xs">
                                    -AED {cardCoupon.discountValue}
                                  </span>
                                ) : topOffer ? (
                                  <span className="absolute top-2 start-2 rounded bg-[#116B3C] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                                    {topOffer.badge || topOffer.title}
                                  </span>
                                ) : p.hasDiscount ? (
                                  <span className="font-price absolute top-2 start-2 rounded bg-[#B8531E] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums shadow-xs">
                                    {p.discountPercentage}% {t.common.off}
                                  </span>
                                ) : null}
                              </div>

                              {/* Content & Actions */}
                              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-3 sm:p-4">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="font-display text-[1.0625rem] font-medium text-[#141210] leading-snug">
                                        {locPkg.name}
                                      </h3>
                                      {isSelected && (
                                        <span className="inline-flex items-center gap-1 rounded bg-[#141210] px-2 py-0.5 text-[10px] font-semibold text-[#E4B36C]">
                                          <Check className="h-3 w-3" aria-hidden="true" />
                                          <span>{t.booking.step1.selectedLabel}</span>
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-1 line-clamp-1 text-xs text-[#5D554B]">
                                      {locPkg.shortDescription}
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5D554B]">
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
                                        <span>{locPkg.duration.split('(')[0].trim()}</span>
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        <MapPin className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
                                        <span>{locPkg.pickupTiming}</span>
                                      </span>
                                    </div>
                                  </div>

                                  <div className="shrink-0 sm:text-end tabular-nums">
                                    <div className="flex items-baseline gap-1.5 sm:justify-end">
                                      <span className="font-price text-lg font-semibold text-[#141210]">
                                        AED {p.finalPrice.toLocaleString('en-US')}
                                      </span>
                                      {p.hasDiscount && (
                                        <span className="font-price text-xs text-[#5D554B] line-through">
                                          {p.originalPrice.toLocaleString('en-US')}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-[#5D554B]">
                                      {locPkg.unitDisplayLabel ||
                                        (p.isFixedPackage ? t.common.perVehicle : t.common.perAdult)}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DAC8]/70 pt-2.5">
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    onClick={() => toggleCardExpanded(rawPkg.id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[44px] sm:min-h-[38px]"
                                  >
                                    <span>
                                      {isExpanded
                                        ? t.booking.step1.showLessLabel
                                        : t.booking.step1.seeMoreLabel}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleSelectPackageAndAdvance(rawPkg.id)}
                                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer min-h-[44px] sm:min-h-[38px] whitespace-nowrap"
                                  >
                                    <span>{t.booking.step1.selectLabel}</span>
                                    <ArrowRight
                                      className="h-3.5 w-3.5 rtl:rotate-180"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Expandable See More Details */}
                            {isExpanded && (
                              <div className="step-fade-in border-t border-[#E5DAC8] bg-[#FAF7F2]/85 px-4 py-3.5 text-xs text-[#221E1A]">
                                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                  {locPkg.cardHighlights.slice(0, 4).map((hl) => (
                                    <li key={hl} className="flex items-start gap-1.5">
                                      <Check
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#116B3C]"
                                        aria-hidden="true"
                                      />
                                      <span>{hl}</span>
                                    </li>
                                  ))}
                                </ul>
                                <p className="mt-2.5 border-t border-[#E5DAC8]/70 pt-2 text-[11px] font-medium text-[#5D554B]">
                                  {p.isFixedPackage
                                    ? t.packageDetail.childrenFixedLine
                                    : t.packageDetail.childAgeRuleBanner}
                                  {' · '}
                                  {locPkg.pickupDetails}
                                </p>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>

                    {filteredPackages.length === 0 && (
                      <div className="mt-6 rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-6 text-center">
                        <p className="text-sm text-[#5D554B]">{t.packagesPage.emptyStateTitle}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setPkgSearch('');
                            setPkgCategoryFilter('all');
                          }}
                          className="mt-3 rounded-lg border border-[#D2C0A4] bg-white px-4 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                        >
                          {t.packagesPage.resetFilters}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 2 — CUSTOMIZE YOUR BOOKING (Calendar, Guests, Free Kids 1-5, Activities, Coupon, Live Fare Breakdown) */}
                {step === 2 && (
                  <div key="step-2" className="step-fade-in space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DAC8] pb-4">
                      <div>
                        <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium text-[#141210]">
                          {t.booking.step3.heading}
                        </h2>
                        <p className="mt-1 text-sm font-medium text-[#5D554B]">
                          {selectedPkg.name} ·{' '}
                          <span className="font-price font-semibold text-[#B8531E]">
                            AED{' '}
                            {(isPrivatePackage
                              ? pkgPricing.finalPrice
                              : privateVehicle && rawSelectedPkg.privateVehiclePrice
                              ? rawSelectedPkg.privateVehiclePrice
                              : pkgPricing.finalPrice
                            ).toLocaleString('en-US')}
                          </span>{' '}
                          {isPrivatePackage || (privateVehicle && rawSelectedPkg.privateVehiclePrice)
                            ? selectedPkg.unitDisplayLabel || t.common.perVehicle
                            : t.common.perAdult}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer whitespace-nowrap"
                      >
                        {t.booking.step2.backButton}
                      </button>
                    </div>

                    {/* Interactive Calendar + Departure Window */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                      <div className="md:col-span-7">
                        <label
                          htmlFor="booking-date"
                          className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          <Calendar className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step3.tourDateLabel} *</span>
                        </label>

                        <InteractiveDateCalendar
                          value={date}
                          minDate={todayIso}
                          language={language}
                          todayLegend={t.booking.step3.calendarLegendToday}
                          selectedLegend={t.booking.step3.calendarLegendSelected}
                          prevMonthLabel={t.common.previous}
                          nextMonthLabel={t.common.next}
                          onChange={(nextIso) => {
                            setDate(nextIso);
                            setValidationError('');
                          }}
                        />

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            id="booking-date"
                            type="date"
                            min={todayIso}
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            aria-label={t.booking.step3.tourDateLabel}
                            className="w-full sm:w-40 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#141210] tabular-nums min-h-[40px]"
                          />
                          {[
                            { label: t.booking.step3.tomorrowChip, val: getRelativeIsoDate(1) },
                            { label: t.booking.step3.inTwoDaysChip, val: getRelativeIsoDate(2) },
                            { label: t.booking.step3.inThreeDaysChip, val: getRelativeIsoDate(3) },
                          ].map((preset) => (
                            <button
                              key={preset.val}
                              type="button"
                              onClick={() => setDate(preset.val)}
                              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                                date === preset.val
                                  ? 'border-[#B8531E] bg-[#B8531E]/10 text-[#B8531E]'
                                  : 'border-[#D2C0A4] bg-white text-[#5D554B] hover:bg-[#FAF7F2]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-5">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                          <Clock className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step3.timeSlotLabel} *</span>
                        </p>
                        <div className="space-y-2">
                          {availableTimeSlots.map((slot) => {
                            const activeSlot = preferredTime === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setPreferredTime(slot)}
                                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-start text-sm font-medium transition-colors cursor-pointer min-h-[46px] ${
                                  activeSlot
                                    ? 'border-[#B8531E] bg-[#FAF7F2] text-[#141210] ring-1 ring-[#B8531E]'
                                    : 'border-[#E5DAC8] bg-white text-[#221E1A] hover:border-[#D2C0A4]'
                                }`}
                              >
                                <span dir="ltr" className="font-price font-semibold">
                                  {slot}
                                </span>
                                {activeSlot && (
                                  <Check className="h-4 w-4 text-[#B8531E] shrink-0" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-3 rounded-lg bg-[#FAF7F2] p-3 text-xs leading-relaxed text-[#5D554B]">
                          {selectedPkg.pickupDetails}
                        </p>
                      </div>
                    </div>

                    {/* Two-Category Animated Guest Counters (Guests + Free Children Ages 1-5) */}
                    <div className="space-y-3 border-t border-[#E5DAC8] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                          <Users className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.summary.guestsLabel}</span>
                        </span>
                        <span className="text-xs font-medium text-[#5D554B] tabular-nums">
                          {totalSeatsUsed} seat{totalSeatsUsed === 1 ? '' : 's'}
                          {(minGuests > 1 || maxGuests < 30) && ` · Limit ${minGuests}–${maxGuests}`}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {/* Paying Guests (Ages 6+ & Adults) */}
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-4">
                          <div className="min-w-0">
                            <label
                              htmlFor="bk-adults"
                              className="block text-xs font-semibold uppercase tracking-wider text-[#141210]"
                            >
                              {t.booking.step3.adultsLabel}
                            </label>
                            <p className="mt-0.5 text-[11px] text-[#5D554B]">
                              {showFixedVehicleBreakdown
                                ? t.packageDetail.fixedVehicleSummary
                                : `AED ${pkgPricing.finalPrice.toLocaleString('en-US')} · ${t.booking.step3.adultsHint}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`${t.booking.step3.adultsLabel} -`}
                              onClick={() => setAdults((a) => Math.max(1, a - 1))}
                              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white font-semibold hover:bg-[#F2ECE1] cursor-pointer"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span
                              key={`adults-${adults}`}
                              id="bk-adults"
                              aria-live="polite"
                              className="counter-pop font-price w-10 text-center text-base font-semibold text-[#141210] tabular-nums"
                            >
                              {adults}
                            </span>
                            <button
                              type="button"
                              aria-label={`${t.booking.step3.adultsLabel} +`}
                              onClick={() => setAdults((a) => Math.min(maxGuests, a + 1))}
                              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white font-semibold hover:bg-[#F2ECE1] cursor-pointer"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* Children Aged 1-5 (FREE, Counted in Vehicle Capacity) */}
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wider text-[#141210]">
                                {t.booking.step3.infantsLabel}
                              </span>
                              <span className="rounded bg-[#116B3C]/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#116B3C]">
                                FREE · AED 0
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#5D554B]">
                              {t.booking.step3.infantsHint}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`${t.booking.step3.infantsLabel} -`}
                              onClick={() => setFreeChildrenCount((c) => Math.max(0, c - 1))}
                              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white font-semibold hover:bg-[#F2ECE1] cursor-pointer"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span
                              key={`free-kids-${freeChildrenCount}`}
                              aria-live="polite"
                              className="counter-pop font-price w-10 text-center text-base font-semibold text-[#141210] tabular-nums"
                            >
                              {freeChildrenCount}
                            </span>
                            <button
                              type="button"
                              aria-label={`${t.booking.step3.infantsLabel} +`}
                              onClick={() => setFreeChildrenCount((c) => Math.min(maxGuests, c + 1))}
                              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D2C0A4] bg-white font-semibold hover:bg-[#F2ECE1] cursor-pointer"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {pricing.vehiclesCount > 1 && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#C68B3C]/50 bg-[#F2ECE1] px-4 py-3 text-xs text-[#141210]">
                          <Car className="h-4 w-4 shrink-0 text-[#B8531E] mt-0.5" aria-hidden="true" />
                          <span>
                            {t.booking.step3.capacityWarning} (<strong>× {pricing.vehiclesCount}</strong> ·{' '}
                            {totalSeatsUsed} total seats incl. children 1–5)
                          </span>
                        </div>
                      )}

                      {pricing.guestLimitError && (
                        <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                          {pricing.guestLimitError}
                        </p>
                      )}
                    </div>

                    {/* Transport Mode Toggle (Shared vs Private 4x4) */}
                    {!isPrivatePackage && rawSelectedPkg.privateVehiclePrice && (
                      <div className="border-t border-[#E5DAC8] pt-5">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setPrivateVehicle(false)}
                            aria-pressed={!privateVehicle}
                            className={`flex flex-col justify-between rounded-xl border p-4 text-start transition-colors cursor-pointer ${
                              !privateVehicle
                                ? 'border-[#B8531E] bg-[#FAF7F2] ring-1 ring-[#B8531E]'
                                : 'border-[#E5DAC8] bg-white hover:border-[#D2C0A4]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#141210]">
                                {selectedPkg.tourType || 'Shared 4x4 Transfer'}
                              </span>
                              {!privateVehicle && (
                                <Check className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#5D554B]">
                              {t.booking.step2.sharedIncludedNote}
                            </p>
                            <p className="mt-2 font-price text-xs font-semibold text-[#116B3C] tabular-nums">
                              AED {pkgPricing.finalPrice.toLocaleString('en-US')} {t.common.perAdult}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPrivateVehicle(true)}
                            aria-pressed={privateVehicle}
                            className={`flex flex-col justify-between rounded-xl border p-4 text-start transition-colors cursor-pointer ${
                              privateVehicle
                                ? 'border-[#B8531E] bg-[#FAF7F2] ring-1 ring-[#B8531E]'
                                : 'border-[#E5DAC8] bg-white hover:border-[#D2C0A4]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#141210]">
                                {t.booking.step2.privateTransferCardTitle}
                              </span>
                              {privateVehicle && (
                                <Check className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#5D554B]">
                              {t.booking.step2.privateTransferCardDesc}
                            </p>
                            <p className="mt-2 font-price text-xs font-semibold text-[#B8531E] tabular-nums">
                              AED {rawSelectedPkg.privateVehiclePrice.toLocaleString('en-US')}{' '}
                              {t.common.perVehicle}
                            </p>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Optional Desert Activities */}
                    {visibleAddOns.length > 0 && (
                      <div className="border-t border-[#E5DAC8] pt-5">
                        <h3 className="font-display text-[1.0625rem] font-medium text-[#141210]">
                          {t.booking.step2.optionalAddOnsTitle}
                        </h3>
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {visibleAddOns.map((addon) => {
                            const checked = selectedAddOnIds.includes(addon.id);
                            return (
                              <label
                                key={addon.id}
                                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                                  checked
                                    ? 'border-[#B8531E] bg-[#FAF7F2] ring-1 ring-[#B8531E]/40'
                                    : 'border-[#E5DAC8] bg-white hover:border-[#D2C0A4]'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleAddOn(addon.id)}
                                    className="mt-0.5 h-4 w-4 accent-[#B8531E]"
                                  />
                                  <div>
                                    <span className="block text-xs font-semibold text-[#141210]">
                                      {addon.name}
                                    </span>
                                    <span className="block text-[11px] text-[#5D554B]">
                                      {addon.description}
                                    </span>
                                  </div>
                                </div>
                                <div className="text-end shrink-0 tabular-nums">
                                  <span className="font-price block text-xs font-semibold text-[#B8531E]">
                                    +AED {addon.priceAed}
                                  </span>
                                  <span className="block text-[10px] text-[#5D554B]">
                                    {addon.unitLabel}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Active Package Offers */}
                    {activePackageOffers.length > 0 && (
                      <div className="border-t border-[#E5DAC8] pt-5 space-y-2">
                        {activePackageOffers.map((offer) => {
                          const isChosen = pricing.appliedOfferId === offer.id;
                          return (
                            <button
                              key={offer.id}
                              type="button"
                              onClick={() => setSelectedOfferId(offer.id)}
                              className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-start text-xs cursor-pointer ${
                                isChosen
                                  ? 'border-[#116B3C] bg-[#116B3C]/10 text-[#116B3C]'
                                  : 'border-[#E5DAC8] bg-white text-[#221E1A] hover:border-[#D2C0A4]'
                              }`}
                            >
                              <span>
                                <strong className="block">{offer.title}</strong>
                                <span className="opacity-85">{offer.subtitle}</span>
                              </span>
                              <span className="shrink-0 font-semibold ms-3">
                                {isChosen ? t.booking.step1.selectedLabel : t.booking.step1.selectLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Coupon Input (Auto-Applied or Manual) */}
                    <div className="border-t border-[#E5DAC8] pt-5">
                      <label
                        htmlFor="booking-coupon"
                        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                      >
                        <Tag className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                        <span>{t.booking.step3.couponLabel}</span>
                      </label>
                      <div className="mt-2 flex flex-wrap items-center gap-2.5">
                        <input
                          id="booking-coupon"
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setRewardSkipped(false);
                            setCouponInput(e.target.value.toUpperCase());
                          }}
                          placeholder={t.booking.step3.couponPlaceholder}
                          className="w-full sm:w-64 rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-xs uppercase text-[#141210] min-h-[44px]"
                        />
                        {couponInput.trim() && (
                          <button
                            type="button"
                            onClick={handleSkipReward}
                            className="rounded-xl border border-[#D2C0A4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#5D554B] hover:text-[#141210] cursor-pointer min-h-[44px]"
                          >
                            Remove
                          </button>
                        )}
                        {pricing.couponStatus === 'applied' && !serverCouponInvalid && (
                          <span className="text-xs font-semibold text-[#116B3C]">
                            {serverCouponFeedback || t.booking.step3.couponApplied}
                          </span>
                        )}
                        {(pricing.couponStatus === 'invalid' || serverCouponInvalid) &&
                          couponInput.trim() && (
                            <span className="text-xs font-medium text-[#B91C1C]">
                              {serverCouponFeedback || t.booking.step3.couponInvalid}
                            </span>
                          )}
                      </div>
                    </div>

                    {/* Inline Animated Live Price Breakdown Card */}
                    <div className="rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] p-4 sm:p-5">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
                        {t.booking.summary.eyebrow}
                      </p>
                      {renderFareBreakdownRows()}
                    </div>
                  </div>
                )}

                {/* STEP 3 — CUSTOMER & PICKUP DETAILS (Dual Submit: Direct Request vs Continue on WhatsApp) */}
                {step === 3 && (
                  <div key="step-3" className="step-fade-in space-y-6">
                    <div className="border-b border-[#E5DAC8] pb-4">
                      <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium text-[#141210]">
                        {t.booking.step4.heading}
                      </h2>
                      <p className="mt-1 text-xs text-[#5D554B]">
                        {selectedPkg.name} · {date} ({preferredTime}) ·{' '}
                        <strong className="font-price text-[#B8531E]">
                          AED {pricing.finalTotalAed.toLocaleString('en-US')}
                        </strong>
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="bk-name"
                          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          <User className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step4.fullNameLabel} *</span>
                        </label>
                        <input
                          id="bk-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            setValidationError('');
                          }}
                          onBlur={() => setTouchedFields((p) => ({ ...p, fullName: true }))}
                          placeholder={t.booking.step4.fullNamePlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[46px]"
                        />
                        {touchedFields.fullName && !nameValid && (
                          <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                            {t.booking.step4.validationName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="bk-phone"
                          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step4.whatsappLabel} *</span>
                        </label>
                        <input
                          id="bk-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          dir="ltr"
                          value={phoneWhatsapp}
                          onChange={(e) => {
                            setPhoneWhatsapp(e.target.value);
                            setValidationError('');
                          }}
                          onBlur={() => setTouchedFields((p) => ({ ...p, phoneWhatsapp: true }))}
                          placeholder={t.booking.step4.whatsappPlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[46px] tabular-nums"
                        />
                        {touchedFields.phoneWhatsapp && !phoneValid && (
                          <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                            {t.booking.step4.validationPhone}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="bk-email"
                          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step4.emailLabel} *</span>
                        </label>
                        <input
                          id="bk-email"
                          type="email"
                          required
                          autoComplete="email"
                          dir="ltr"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setValidationError('');
                          }}
                          onBlur={() => setTouchedFields((p) => ({ ...p, email: true }))}
                          placeholder={t.booking.step4.emailPlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[46px]"
                        />
                        {touchedFields.email && !emailValid && (
                          <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                            {t.booking.step4.validationEmail}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2 space-y-2.5">
                        <label
                          htmlFor="bk-pickup-district"
                          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                          <span>{t.booking.step4.pickupLocationLabel} *</span>
                        </label>

                        <CustomSelect
                          id="bk-pickup-district"
                          label={t.booking.step4.pickupSuggestionsLabel}
                          placeholder={t.booking.step4.pickupSuggestionsLabel}
                          value={
                            DUBAI_PICKUP_SUGGESTIONS.includes(
                              pickupLocation as (typeof DUBAI_PICKUP_SUGGESTIONS)[number]
                            )
                              ? pickupLocation
                              : pickupLocation.trim()
                              ? '__custom__'
                              : ''
                          }
                          onChange={(val) => {
                            if (val === '__custom__') {
                              setPickupLocation('');
                              window.setTimeout(() => document.getElementById('bk-pickup')?.focus(), 50);
                            } else {
                              setPickupLocation(val);
                            }
                            setValidationError('');
                          }}
                          options={[
                            ...DUBAI_PICKUP_SUGGESTIONS.map((area) => ({
                              value: area,
                              label: area,
                              badge: 'Free Pickup',
                            })),
                            {
                              value: '__custom__',
                              label: 'Other Hotel, Residence, Villa or Airport',
                              description: 'Type exact Dubai hotel name or address below',
                            },
                          ]}
                        />

                        <input
                          id="bk-pickup"
                          type="text"
                          required
                          value={pickupLocation}
                          onChange={(e) => {
                            setPickupLocation(e.target.value);
                            setValidationError('');
                          }}
                          onBlur={() => setTouchedFields((p) => ({ ...p, pickupLocation: true }))}
                          placeholder={t.booking.step4.pickupLocationPlaceholder}
                          className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[46px]"
                        />

                        {touchedFields.pickupLocation && !pickupValid && (
                          <p className="text-xs font-medium text-[#B91C1C]">
                            {t.booking.step4.validationPickup}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="bk-pickup-details"
                          className="block text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          {t.booking.step4.pickupDetailsLabel}
                        </label>
                        <input
                          id="bk-pickup-details"
                          type="text"
                          value={pickupDetails}
                          onChange={(e) => setPickupDetails(e.target.value)}
                          placeholder={t.booking.step4.pickupDetailsPlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="bk-requests"
                          className="block text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                        >
                          {t.booking.step4.specialRequestsLabel}
                        </label>
                        <textarea
                          id="bk-requests"
                          rows={2}
                          value={specialRequests}
                          onChange={(e) => setSpecialRequests(e.target.value)}
                          placeholder={t.booking.step4.specialRequestsPlaceholder}
                          className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-[#116B3C]/25 bg-[#116B3C]/8 p-4 text-xs text-[#141210]">
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#116B3C]" aria-hidden="true" />
                      <span>{t.booking.summary.perPersonEquivalent}</span>
                    </div>
                  </div>
                )}

                {validationError && (
                  <p role="alert" className="mt-4 text-xs font-semibold text-[#B91C1C]">
                    {validationError}
                  </p>
                )}

                {/* Navigation & Submission Footer */}
                <div className="mt-7 flex flex-col-reverse gap-3 border-t border-[#E5DAC8] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={step === 1 || submittingChannel !== null}
                    className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl border border-[#D2C0A4] px-4 py-2.5 text-xs font-semibold text-[#141210] disabled:opacity-40 hover:bg-[#F2ECE1] cursor-pointer disabled:cursor-not-allowed min-h-[44px]"
                  >
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    <span>
                      {step === 2 ? t.booking.step2.backButton : t.booking.step4.backButton}
                    </span>
                  </button>

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!currentStepValid}
                      className={`btn-tactile inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs font-semibold transition-colors min-h-[44px] ${
                        currentStepValid
                          ? 'bg-[#B8531E] text-white hover:bg-[#943F13] cursor-pointer'
                          : 'bg-[#E5DAC8] text-[#5D554B] opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <span>
                        {step === 1 ? t.booking.step1.nextButton : t.booking.step2.nextButton}
                      </span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                  ) : (
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        disabled={submittingChannel !== null}
                        onClick={() => void submitBookingWithChannel('direct_request')}
                        className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl border border-[#141210] bg-[#141210] px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#2A2520] cursor-pointer disabled:opacity-60 min-h-[48px] whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
                        <span>
                          {submittingChannel === 'direct_request'
                            ? 'Submitting…'
                            : t.booking.step4.submitDirectButton}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={submittingChannel !== null}
                        onClick={() => void submitBookingWithChannel('whatsapp_inquiry')}
                        className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl bg-[#116B3C] px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#0C502C] cursor-pointer disabled:opacity-60 min-h-[48px] whitespace-nowrap"
                      >
                        <WhatsAppIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span>
                          {submittingChannel === 'whatsapp_inquiry'
                            ? 'Opening WhatsApp…'
                            : t.booking.step4.continueWhatsappButton}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Sticky Live Fare Summary Sidebar (Desktop lg+) */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-[#D2C0A4] bg-white p-6 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
                {t.booking.summary.eyebrow}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#141210]">
                {selectedPkg.name}
              </h3>

              <div className="mt-3 space-y-1 text-xs text-[#5D554B] tabular-nums">
                <p>
                  {t.booking.summary.tourDate}: <strong className="text-[#141210]">{date}</strong>
                </p>
                <p dir="ltr">
                  {t.booking.summary.departureSlot}:{' '}
                  <strong className="text-[#141210]">{preferredTime}</strong>
                </p>
                <p>
                  {t.booking.summary.guestsLabel}:{' '}
                  <strong className="text-[#141210]">
                    {adults} {t.booking.step3.adultsLabel}
                    {freeChildrenCount > 0 ? ` + ${freeChildrenCount} Free (1–5)` : ''}
                  </strong>
                </p>
              </div>

              <div className="mt-5 border-t border-[#E5DAC8] pt-4">{renderFareBreakdownRows()}</div>

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-[11px] text-[#5D554B]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#116B3C]" aria-hidden="true" />
                <span>{t.booking.summary.freeCancellationNote}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

