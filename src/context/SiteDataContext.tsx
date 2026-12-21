import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildDynamicWhatsAppUrl,
  computeReviewStats,
  DEFAULT_MANAGED_FAQS,
  DEFAULT_MANAGED_GALLERY,
  DEFAULT_MANAGED_PACKAGES,
  DEFAULT_SITE_SETTINGS,
} from '../services/site-data';
import {
  CustomerReview,
  ManagedFaq,
  ManagedGalleryAsset,
  ManagedOffer,
  ManagedSafariPackage,
  PageSeoOverride,
  ReviewStats,
  SiteSettings,
} from '../types/site';
import {
  AdminTestimonial,
  applyPackageOverrides,
  buildOfferFromScratchData,
  DynamicOffer,
  PackageOverrideRecord,
  PromotionSettings,
  ScratchClaim,
  ScratchPublicState,
  ScratchSettings,
  VisitorOfferTimerRecord,
} from '../types/offers';
import {
  type FirebaseConnectionState,
  getInitialFirebaseConnectionState,
  isFirebaseClientConfigured,
} from '../lib/firebase-env';
import { extractApiErrorMessage, readJsonSafe } from '../lib/safe-json';
import {
  getOrCreateClientVisitorKey,
  loadStoredScratchClaim,
  loadStoredVisitorTimers,
  saveStoredScratchClaim,
  saveStoredVisitorTimers,
} from '../lib/visitor-session';
import { isOfferCurrentlyLiveInDubai } from '../utils/pricing-engine';

interface SiteDataContextValue {
  packages: ManagedSafariPackage[];
  allPackages: ManagedSafariPackage[];
  siteSettings: SiteSettings;
  offers: ManagedOffer[];
  dynamicOffers: DynamicOffer[];
  promotionSettings: PromotionSettings;
  testimonials: AdminTestimonial[];
  visitorTimers: Record<string, VisitorOfferTimerRecord>;
  visitorExpiries: Record<string, string>;
  getOfferExpiryIso: (offer?: DynamicOffer | null) => string | null;
  gallery: ManagedGalleryAsset[];
  allGallery: ManagedGalleryAsset[];
  faqs: ManagedFaq[];
  seoOverrides: PageSeoOverride[];
  reviews: CustomerReview[];
  featuredReviews: CustomerReview[];
  companyReviews: CustomerReview[];
  googleReviews: CustomerReview[];
  reviewStats: ReviewStats;
  loading: boolean;
  realtimeConnected: boolean;
  firebaseConnectionState: FirebaseConnectionState;
  recheckFirebaseConnection: () => Promise<FirebaseConnectionState>;
  buildWhatsAppUrl: (customMessage?: string) => string;
  refreshSiteData: () => void;
  refreshPublicOffers: () => Promise<void>;
  refreshPublicReviews: () => Promise<void>;
  trackOfferEvent: (
    offerId: string,
    eventType: 'impression' | 'click' | 'eligibility_check' | 'checkout_apply',
    position?: string,
    packageId?: string
  ) => void;
  scratchSettings: ScratchSettings;
  scratchClaim: ScratchClaim | null;
  scratchCanScratch: boolean;
  scratchRemainingToday: number;
  activeScratchOffer: DynamicOffer | null;
  scratchModalOpen: boolean;
  openScratchModal: () => void;
  closeScratchModal: () => void;
  revealScratchReward: () => Promise<ScratchClaim | null>;
  refreshScratchState: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

const DEFAULT_SCRATCH_SETTINGS: ScratchSettings = {
  isEnabled: true,
  popupDelaySeconds: 3,
  expiryMinutes: 10,
  dailyScratchLimit: 1,
  soundEnabled: false,
};

function dynamicToManagedOffer(o: DynamicOffer, idx: number): ManagedOffer {
  return {
    ...o,
    sortOrder: o.priority ?? idx + 1,
    isPublished: o.status === 'active' || o.status === 'scheduled',
  };
}

function buildExpiryMap(timers: Record<string, VisitorOfferTimerRecord>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [offerId, rec] of Object.entries(timers)) {
    if (rec?.expiresAt) {
      map[offerId] = rec.expiresAt;
    }
  }
  return map;
}

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [allPackages, setAllPackages] = useState<ManagedSafariPackage[]>(DEFAULT_MANAGED_PACKAGES);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [dynamicOffers, setDynamicOffers] = useState<DynamicOffer[]>([]);
  const [promotionSettings, setPromotionSettings] = useState<PromotionSettings>({
    promoSectionEnabled: true,
    featuredOfferId: null,
  });
  const [testimonials, setTestimonials] = useState<AdminTestimonial[]>([]);
  const [visitorTimers, setVisitorTimers] = useState<Record<string, VisitorOfferTimerRecord>>(() =>
    loadStoredVisitorTimers()
  );
  const visitorTimersRef = useRef<Record<string, VisitorOfferTimerRecord>>(visitorTimers);
  visitorTimersRef.current = visitorTimers;

  const [allGallery, setAllGallery] = useState<ManagedGalleryAsset[]>(DEFAULT_MANAGED_GALLERY);
  const [faqs] = useState<ManagedFaq[]>(DEFAULT_MANAGED_FAQS);
  const [seoOverrides] = useState<PageSeoOverride[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<CustomerReview[]>([]);
  const [companyReviews, setCompanyReviews] = useState<CustomerReview[]>([]);
  const [googleReviews, setGoogleReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);
  const [firebaseConnectionState, setFirebaseConnectionState] = useState<FirebaseConnectionState>(
    () => getInitialFirebaseConnectionState()
  );

  const [scratchSettings, setScratchSettings] = useState<ScratchSettings>(DEFAULT_SCRATCH_SETTINGS);
  const [scratchClaim, setScratchClaim] = useState<ScratchClaim | null>(() => loadStoredScratchClaim());
  const [scratchCanScratch, setScratchCanScratch] = useState<boolean>(true);
  const [scratchRemainingToday, setScratchRemainingToday] = useState<number>(1);
  const [scratchModalOpen, setScratchModalOpen] = useState<boolean>(false);

  const refreshScratchState = useCallback(async () => {
    try {
      const visitorKey = getOrCreateClientVisitorKey();
      const resp = await fetch(`/api/scratch/state?visitorKey=${encodeURIComponent(visitorKey)}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!resp.ok) return;
      const { data } = await readJsonSafe<ScratchPublicState>(resp);
      if (!data) return;
      if (data.settings) {
        setScratchSettings(data.settings);
      }
      setScratchCanScratch(Boolean(data.canScratch));
      setScratchRemainingToday(Math.max(0, Number(data.remainingScratchesToday) || 0));
      setScratchClaim(data.activeClaim ?? null);
      saveStoredScratchClaim(data.activeClaim ?? null);
    } catch {
      // Non-fatal; fallback to locally persisted claim if unexpired
    }
  }, []);

  const refreshPublicOffers = useCallback(async () => {
    try {
      const visitorKey = getOrCreateClientVisitorKey();
      const resp = await fetch(`/api/offers/public?visitorKey=${encodeURIComponent(visitorKey)}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!resp.ok) return;
      const { data } = await readJsonSafe<{
        offers?: DynamicOffer[];
        promotionSettings?: PromotionSettings;
        testimonials?: AdminTestimonial[];
        visitorTimers?: Record<string, VisitorOfferTimerRecord>;
      }>(resp);
      if (!data) return;

      let mergedTimers = visitorTimersRef.current;
      if (data.visitorTimers && typeof data.visitorTimers === 'object') {
        mergedTimers = saveStoredVisitorTimers(data.visitorTimers);
        visitorTimersRef.current = mergedTimers;
        setVisitorTimers(mergedTimers);
      }

      if (data.promotionSettings && typeof data.promotionSettings === 'object') {
        setPromotionSettings({
          promoSectionEnabled: data.promotionSettings.promoSectionEnabled !== false,
          featuredOfferId: data.promotionSettings.featuredOfferId ?? null,
          updatedAt: data.promotionSettings.updatedAt,
        });
      }

      if (Array.isArray(data.testimonials)) {
        setTestimonials(data.testimonials.filter((t) => t.isPublished !== false));
      }

      if (Array.isArray(data.offers)) {
        const expMap = buildExpiryMap(mergedTimers);
        const liveOnly = data.offers.filter((o) =>
          isOfferCurrentlyLiveInDubai(o, Date.now(), expMap)
        );
        setDynamicOffers(liveOnly);
      }
    } catch {
      // Non-fatal in case server is restarting
    }
  }, []);

  const refreshSiteState = useCallback(async () => {
    try {
      const [stateResp, galleryResp] = await Promise.all([
        fetch('/api/site/state', {
          cache: 'no-store',
          credentials: 'same-origin',
        }),
        fetch('/api/gallery', {
          cache: 'no-store',
          credentials: 'same-origin',
        }).catch(() => null),
      ]);
      if (stateResp.ok) {
        const { data } = await readJsonSafe<{
          packageOverrides?: PackageOverrideRecord[];
          siteSettings?: Partial<SiteSettings>;
          promotionSettings?: PromotionSettings;
        }>(stateResp);
        if (data && Array.isArray(data.packageOverrides)) {
          setAllPackages(applyPackageOverrides(DEFAULT_MANAGED_PACKAGES, data.packageOverrides));
        }
        if (data?.siteSettings && typeof data.siteSettings === 'object') {
          setSiteSettings((prev) => ({
            ...prev,
            ...data.siteSettings,
          }));
        }
        if (data?.promotionSettings && typeof data.promotionSettings === 'object') {
          setPromotionSettings({
            promoSectionEnabled: data.promotionSettings.promoSectionEnabled !== false,
            featuredOfferId: data.promotionSettings.featuredOfferId ?? null,
            updatedAt: data.promotionSettings.updatedAt,
          });
        }
      }
      if (galleryResp && galleryResp.ok) {
        const { data: gData } = await readJsonSafe<{ gallery?: ManagedGalleryAsset[] }>(galleryResp);
        if (gData && Array.isArray(gData.gallery) && gData.gallery.length > 0) {
          setAllGallery(gData.gallery);
        }
      }
    } catch {
      // Non-fatal fallback to defaults
    }
  }, []);

  const recheckFirebaseConnection = useCallback(async () => {
    if (!isFirebaseClientConfigured()) {
      const unconfigured: FirebaseConnectionState = {
        checkedAt: new Date().toISOString(),
        connected: false,
        configured: false,
        code: 'not-configured',
        message: 'Firebase environment variables are not configured yet.',
      };
      setFirebaseConnectionState(unconfigured);
      return unconfigured;
    }
    const { testFirebaseConnection } = await import('../services/firebase-service');
    const next = await testFirebaseConnection(true);
    setFirebaseConnectionState(next);
    return next;
  }, []);

  const refreshPublicReviews = useCallback(async () => {
    try {
      const resp = await fetch('/api/reviews', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!resp.ok) return;
      const { data } = await readJsonSafe<{
        reviews?: CustomerReview[];
        featuredReviews?: CustomerReview[];
        companyReviews?: CustomerReview[];
        googleReviews?: CustomerReview[];
      }>(resp);
      if (!data) return;
      if (Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
      if (Array.isArray(data.featuredReviews)) {
        setFeaturedReviews(data.featuredReviews.slice(0, 5));
      }
      if (Array.isArray(data.companyReviews)) {
        setCompanyReviews(data.companyReviews);
      }
      if (Array.isArray(data.googleReviews)) {
        setGoogleReviews(data.googleReviews);
      }
    } catch {
      // Non-fatal fallback
    }
  }, []);

  const refreshSiteData = useCallback(() => {
    setLoading(false);
    void Promise.all([
      refreshSiteState(),
      refreshPublicOffers(),
      refreshScratchState(),
      refreshPublicReviews(),
    ]);
  }, [refreshPublicOffers, refreshPublicReviews, refreshScratchState, refreshSiteState]);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  // Real-time synchronization: Firebase Firestore listeners + SSE fallback
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let disposed = false;
    const fbUnsubs: Array<() => void> = [];

    if (isFirebaseClientConfigured()) {
      void import('../services/firebase-service').then((fb) => {
        if (disposed) return;
        void fb.testFirebaseConnection().then((state) => {
          if (disposed) return;
          setFirebaseConnectionState(state);
          if (!state.connected) {
            return;
          }
          fbUnsubs.push(
            fb.subscribePublicSiteSettings((settingsPatch) => {
              setSiteSettings((prev) => ({ ...prev, ...settingsPatch }));
            })
          );
          fbUnsubs.push(
            fb.subscribePublicGallery((items) => {
              if (items.length > 0) setAllGallery(items);
            })
          );
          fbUnsubs.push(
            fb.subscribePublicPackages((overrides) => {
              if (overrides.length > 0) {
                setAllPackages(applyPackageOverrides(DEFAULT_MANAGED_PACKAGES, overrides));
              }
            })
          );
        });
      }).catch(() => {
        // Non-fatal fallback to server API + SSE
      });
    }

    if (typeof window !== 'undefined' && 'EventSource' in window) {
      const es = new EventSource('/api/offers/stream');
      es.addEventListener('connected', () => {
        setRealtimeConnected(true);
      });
      es.addEventListener('offers_updated', () => {
        void Promise.all([
          refreshSiteState(),
          refreshPublicOffers(),
          refreshScratchState(),
          refreshPublicReviews(),
        ]);
      });
      es.onerror = () => {
        setRealtimeConnected(false);
      };
      cleanup = () => {
        setRealtimeConnected(false);
        es.close();
      };
    }

    // Precision expiry prune every 1s
    const expiryPruneTimer = window.setInterval(() => {
      const expMap = buildExpiryMap(visitorTimersRef.current);
      const nowMs = Date.now();
      setDynamicOffers((prev) => {
        if (prev.length === 0) return prev;
        const filtered = prev.filter((o) => isOfferCurrentlyLiveInDubai(o, nowMs, expMap));
        return filtered.length === prev.length ? prev : filtered;
      });
      setScratchClaim((prev) => {
        if (!prev) return prev;
        const expMs = Date.parse(prev.expiresAt);
        if (Number.isNaN(expMs) || nowMs >= expMs) {
          saveStoredScratchClaim(null);
          return null;
        }
        return prev;
      });
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(expiryPruneTimer);
      cleanup?.();
      for (const unsub of fbUnsubs) {
        unsub();
      }
    };
  }, [refreshPublicOffers, refreshPublicReviews, refreshScratchState, refreshSiteState]);

  const visitorExpiries = useMemo(() => buildExpiryMap(visitorTimers), [visitorTimers]);

  const getOfferExpiryIso = useCallback(
    (offer?: DynamicOffer | null): string | null => {
      if (!offer) return null;
      if (offer.countdownMode === 'evergreen_visitor') {
        const rec = visitorTimers[offer.id];
        if (rec?.expiresAt) {
          return rec.expiresAt;
        }
      }
      return offer.endAt || offer.expiryDate || null;
    },
    [visitorTimers]
  );

  const trackOfferEvent = useCallback(
    (
      offerId: string,
      eventType: 'impression' | 'click' | 'eligibility_check' | 'checkout_apply',
      position?: string,
      packageId?: string
    ) => {
      if (!offerId || offerId.startsWith('scratch:')) return;
      void fetch('/api/offers/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId, eventType, position, packageId }),
      }).catch(() => undefined);
    },
    []
  );

  const openScratchModal = useCallback(() => setScratchModalOpen(true), []);
  const closeScratchModal = useCallback(() => setScratchModalOpen(false), []);

  const revealScratchReward = useCallback(async (): Promise<ScratchClaim | null> => {
    const visitorKey = getOrCreateClientVisitorKey();
    const resp = await fetch('/api/scratch/reveal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ visitorKey }),
    });
    const { data, isJson } = await readJsonSafe<ScratchPublicState & { error?: string }>(resp);
    if (!resp.ok || !isJson || !data) {
      throw new Error(
        extractApiErrorMessage(
          data,
          !isJson
            ? `Scratch reward service returned an invalid response (HTTP ${resp.status}). Please redeploy API or try again.`
            : 'Could not reveal your scratch coupon.'
        )
      );
    }
    if (data.settings) setScratchSettings(data.settings);
    setScratchCanScratch(Boolean(data.canScratch));
    setScratchRemainingToday(Math.max(0, Number(data.remainingScratchesToday) || 0));
    setScratchClaim(data.activeClaim ?? null);
    saveStoredScratchClaim(data.activeClaim ?? null);
    return data.activeClaim ?? null;
  }, []);

  const activeScratchOffer = useMemo<DynamicOffer | null>(() => {
    if (!scratchClaim || scratchClaim.status !== 'active') return null;
    const expMs = Date.parse(scratchClaim.expiresAt);
    if (Number.isNaN(expMs) || Date.now() >= expMs) return null;
    return buildOfferFromScratchData({
      id: scratchClaim.rewardId,
      title: scratchClaim.title,
      badge: scratchClaim.badge,
      couponCode: scratchClaim.uniqueCode,
      discountAed: scratchClaim.discountAed,
      eligiblePackageIds: scratchClaim.eligiblePackageIds,
      expiresAt: scratchClaim.expiresAt,
    });
  }, [scratchClaim]);

  const managedOffers = useMemo(() => {
    return dynamicOffers.map((o, idx) => dynamicToManagedOffer(o, idx));
  }, [dynamicOffers]);

  const publishedPackages = allPackages.filter((p) => p.isPublished !== false);
  const sortedAllGallery = [...allGallery].sort(
    (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
  );
  const publishedGallery = sortedAllGallery.filter((g) => g.isPublished !== false);
  const reviewStats = useMemo(() => computeReviewStats(reviews), [reviews]);

  const buildWhatsAppUrl = useCallback(
    (customMessage?: string) => buildDynamicWhatsAppUrl(siteSettings, customMessage),
    [siteSettings]
  );

  return (
    <SiteDataContext.Provider
      value={{
        packages: publishedPackages.length > 0 ? publishedPackages : DEFAULT_MANAGED_PACKAGES,
        allPackages,
        siteSettings,
        offers: managedOffers,
        dynamicOffers,
        promotionSettings,
        testimonials,
        visitorTimers,
        visitorExpiries,
        getOfferExpiryIso,
        gallery: publishedGallery,
        allGallery: sortedAllGallery,
        faqs,
        seoOverrides,
        reviews,
        featuredReviews,
        companyReviews,
        googleReviews,
        reviewStats,
        loading,
        realtimeConnected,
        firebaseConnectionState,
        recheckFirebaseConnection,
        buildWhatsAppUrl,
        refreshSiteData,
        refreshPublicOffers,
        refreshPublicReviews,
        trackOfferEvent,
        scratchSettings,
        scratchClaim,
        scratchCanScratch,
        scratchRemainingToday,
        activeScratchOffer,
        scratchModalOpen,
        openScratchModal,
        closeScratchModal,
        revealScratchReward,
        refreshScratchState,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}
