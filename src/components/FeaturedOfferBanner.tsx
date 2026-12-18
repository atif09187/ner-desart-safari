import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { useDubaiCountdown } from '../hooks/useDubaiCountdown';
import { calculatePackagePricing } from '../config/package-data';
import { durationToMs } from '../lib/dubai-time';
import { isOfferCurrentlyLiveInDubai } from '../utils/pricing-engine';
import { DynamicOffer } from '../types/offers';

export function FeaturedOfferBanner({ overrideOffer }: { overrideOffer?: DynamicOffer | null }) {
  const { t } = useLanguage();
  const {
    dynamicOffers,
    promotionSettings,
    visitorExpiries,
    getOfferExpiryIso,
    packages,
    trackOfferEvent,
  } = useSiteData();
  const impressionTrackedRef = useRef<string | null>(null);

  const featuredOffer = useMemo(() => {
    if (overrideOffer) return overrideOffer;
    if (!promotionSettings.promoSectionEnabled) return null;

    const livePool = dynamicOffers.filter((o) =>
      isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
    );

    if (promotionSettings.featuredOfferId) {
      const explicit = livePool.find((o) => o.id === promotionSettings.featuredOfferId);
      if (explicit) return explicit;
    }

    return (
      livePool
        .filter((o) => o.displayPositions.includes('hero_banner'))
        .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100))[0] || null
    );
  }, [dynamicOffers, overrideOffer, promotionSettings, visitorExpiries]);

  const previewFallbackExpiry = useMemo(() => {
    if (!overrideOffer) return null;
    if (overrideOffer.countdownMode === 'evergreen_visitor') {
      const dur = durationToMs(
        overrideOffer.countdownDurationValue || 15,
        overrideOffer.countdownDurationUnit || 'minutes'
      );
      return new Date(Date.now() + dur).toISOString();
    }
    return overrideOffer.endAt || overrideOffer.expiryDate || null;
  }, [overrideOffer]);

  const countdownTarget = overrideOffer
    ? getOfferExpiryIso(overrideOffer) || previewFallbackExpiry
    : getOfferExpiryIso(featuredOffer);

  const countdown = useDubaiCountdown(countdownTarget);

  useEffect(() => {
    if (!featuredOffer || overrideOffer) return;
    if (!countdown) return;
    if (impressionTrackedRef.current === featuredOffer.id) return;
    impressionTrackedRef.current = featuredOffer.id;
    trackOfferEvent(featuredOffer.id, 'impression', 'hero_banner', featuredOffer.packageId);
  }, [featuredOffer, overrideOffer, countdown, trackOfferEvent]);

  if (!overrideOffer && !promotionSettings.promoSectionEnabled) return null;
  if (!featuredOffer) return null;
  if (!overrideOffer && countdownTarget && !countdown) return null;

  const explicitPkg =
    packages.find((p) => p.id === featuredOffer.packageId) ||
    packages.find((p) => featuredOffer.rules.allowedPackageIds.includes(p.id)) ||
    null;
  const targetPkg = explicitPkg || packages[0];

  const bannerImage = featuredOffer.bannerImageUrl || targetPkg?.coverImage || '';
  const pkgRates = targetPkg ? calculatePackagePricing(targetPkg) : null;
  const origAed = featuredOffer.originalPriceAed || pkgRates?.originalPrice || 0;
  const discAed = featuredOffer.discountedPriceAed || pkgRates?.finalPrice || origAed;
  const savingsAed =
    featuredOffer.discountType === 'fixed_amount'
      ? Math.max(featuredOffer.discountValue || 0, Math.max(0, origAed - discAed))
      : Math.max(0, origAed - discAed);
  const savingsPct =
    origAed > 0 && savingsAed > 0
      ? Math.round((savingsAed / origAed) * 100)
      : featuredOffer.discountType === 'percentage'
      ? Math.round(featuredOffer.discountValue || 0)
      : 0;

  const badgeText =
    featuredOffer.discountType === 'percentage'
      ? `${featuredOffer.discountValue}% ${t.common.off}`
      : featuredOffer.discountType === 'fixed_amount'
      ? `AED ${featuredOffer.discountValue} ${t.common.off}`
      : savingsPct > 0
      ? `${savingsPct}% ${t.common.off}`
      : featuredOffer.badge || 'Special Offer';

  const ctaDestination =
    featuredOffer.ctaUrl ||
    (explicitPkg
      ? `/booking?package=${encodeURIComponent(
          explicitPkg.slug.replace(/^\//, '')
        )}&offer=${encodeURIComponent(featuredOffer.id)}${
          featuredOffer.couponCode ? `&coupon=${encodeURIComponent(featuredOffer.couponCode)}` : ''
        }`
      : `/booking?offer=${encodeURIComponent(featuredOffer.id)}${
          featuredOffer.couponCode ? `&coupon=${encodeURIComponent(featuredOffer.couponCode)}` : ''
        }`);

  return (
    <section
      aria-label={featuredOffer.title}
      className="relative border-b border-[#D2C0A4] bg-[#181411] text-white"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
        <div className="group flex flex-col sm:flex-row items-center justify-between gap-3 overflow-hidden rounded-xl border border-[#C68B3C]/40 bg-[#231D18] px-4 py-3 shadow-md">
          {/* Left Thumbnail + Title & Description */}
          <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
            {bannerImage && (
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#120F0D]">
                <img
                  src={bannerImage}
                  alt={featuredOffer.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded bg-[#B8531E] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{badgeText}</span>
                </span>
                <h2 className="font-display text-base sm:text-lg font-semibold tracking-tight text-white truncate">
                  {featuredOffer.title}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#D2C0A4] truncate max-w-xl">
                {featuredOffer.description || featuredOffer.subtitle}
              </p>
            </div>
          </div>

          {/* Right: Pricing, Compact Countdown & Book Button */}
          <div className="flex items-center gap-4 shrink-0 w-full sm:w-auto justify-between sm:justify-end border-t border-white/10 sm:border-t-0 pt-2.5 sm:pt-0">
            {discAed > 0 && (
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-base sm:text-lg font-semibold text-white">
                  AED {discAed.toLocaleString('en-US')}
                </span>
                {origAed > discAed && (
                  <span className="text-xs text-[#B9AEA0] line-through">
                    AED {origAed.toLocaleString('en-US')}
                  </span>
                )}
              </div>
            )}

            {countdown && (
              <div className="hidden md:flex items-center gap-1.5 rounded-md bg-[#14100E] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#E4B36C] tabular-nums border border-[#C68B3C]/30">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {countdown.days > 0 ? `${countdown.days}d ` : ''}
                  {String(countdown.hours).padStart(2, '0')}:
                  {String(countdown.minutes).padStart(2, '0')}:
                  {String(countdown.seconds).padStart(2, '0')}
                </span>
              </div>
            )}

            <Link
              to={overrideOffer ? '#' : ctaDestination}
              onClick={(e) => {
                if (overrideOffer) {
                  e.preventDefault();
                  return;
                }
                trackOfferEvent(
                  featuredOffer.id,
                  'click',
                  'hero_banner',
                  featuredOffer.packageId
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#943F13] whitespace-nowrap min-h-[38px]"
            >
              <span>{featuredOffer.ctaLabel || t.offersSystem.claimOfferBookNow}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
