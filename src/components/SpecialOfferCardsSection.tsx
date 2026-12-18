import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, Copy, Sparkles, Tag, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { useDubaiCountdown } from '../hooks/useDubaiCountdown';
import { calculatePackagePricing } from '../config/package-data';
import { DynamicOffer } from '../types/offers';
import { isOfferCurrentlyLiveInDubai } from '../utils/pricing-engine';

import { useScrollReveal } from '../utils/scroll-reveal';

function OfferCardItem({ offer, previewMode = false }: { offer: DynamicOffer; previewMode?: boolean }) {
  const { t } = useLanguage();
  const { packages, getOfferExpiryIso, trackOfferEvent } = useSiteData();
  const [copied, setCopied] = useState(false);
  const countdownTarget = getOfferExpiryIso(offer);
  const countdown = useDubaiCountdown(countdownTarget);

  const explicitPkg =
    packages.find((p) => p.id === offer.packageId) ||
    packages.find((p) => offer.rules.allowedPackageIds.includes(p.id)) ||
    null;
  const pkg = explicitPkg || packages[0];

  const cardImage = offer.bannerImageUrl || pkg?.coverImage || '';
  const pkgRates = pkg ? calculatePackagePricing(pkg) : null;
  const origAed = offer.originalPriceAed || pkgRates?.originalPrice || 0;
  const discAed = offer.discountedPriceAed || pkgRates?.finalPrice || origAed;
  const remainingUses =
    typeof offer.maxTotalUses === 'number'
      ? Math.max(0, offer.maxTotalUses - (offer.currentUses ?? 0))
      : null;

  const discountLabel =
    offer.discountType === 'percentage'
      ? `${offer.discountValue}% ${t.common.off}`
      : offer.discountType === 'fixed_amount'
      ? `AED ${offer.discountValue} ${t.common.off}`
      : offer.badge || 'Special Rate';

  const bookUrl =
    offer.ctaUrl ||
    (explicitPkg
      ? `/booking?package=${encodeURIComponent(
          explicitPkg.slug.replace(/^\//, '')
        )}&offer=${encodeURIComponent(offer.id)}${
          offer.couponCode ? `&coupon=${encodeURIComponent(offer.couponCode)}` : ''
        }`
      : `/booking?offer=${encodeURIComponent(offer.id)}${
          offer.couponCode ? `&coupon=${encodeURIComponent(offer.couponCode)}` : ''
        }`);

  return (
    <article className="card-depth-lift group flex flex-col justify-between overflow-hidden rounded-xl border border-[#D2C0A4] bg-white shadow-xs hover:border-[#B8531E]">
      <div>
        <div className="img-reveal relative aspect-[16/9] w-full overflow-hidden bg-[#221E1A]">
          {cardImage && (
            <img
              src={cardImage}
              alt={offer.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/70 via-transparent to-transparent"
          />
          <span className="absolute top-3 start-3 inline-flex items-center gap-1 rounded-md bg-[#B8531E] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{discountLabel}</span>
          </span>
          {countdown && (
            <span className="absolute bottom-3 end-3 inline-flex items-center gap-1 rounded-md bg-[#141210]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#E4B36C] tabular-nums">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>
                {countdown.days > 0 ? `${countdown.days}${t.offersSystem.daysShort} ` : ''}
                {String(countdown.hours).padStart(2, '0')}:
                {String(countdown.minutes).padStart(2, '0')}:
                {String(countdown.seconds).padStart(2, '0')}
              </span>
            </span>
          )}
        </div>

        <div className="p-6">
          {offer.badge && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8531E]">
              {offer.badge}
            </p>
          )}
          <h3 className="mt-1 font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210]">
            {offer.title}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5D554B]">{offer.subtitle}</p>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#5D554B]">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
              {offer.rules.minGuests > 1
                ? `${t.offersSystem.gridMinGuests}: ${offer.rules.minGuests}`
                : offer.packageId === 'all'
                ? t.offersSystem.gridValidAllPackages
                : pkg?.name}
            </span>
            {remainingUses !== null && (
              <span className="tabular-nums font-medium text-[#7C3E1D]">
                {t.offersSystem.gridUsesRemaining}: {remainingUses}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#E5DAC8] bg-[#FAF7F2]/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 font-price">
          {discAed > 0 && (
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-semibold text-[#141210]">
                AED {discAed.toLocaleString('en-US')}
              </span>
              {origAed > discAed && (
                <span className="text-sm text-[#5D554B] line-through">
                  AED {origAed.toLocaleString('en-US')}
                </span>
              )}
            </div>
          )}

          {offer.couponCode && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(offer.couponCode || '');
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                } catch {
                  // ignore clipboard error
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-[#C68B3C] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
            >
              <Tag className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
              <span>{offer.couponCode}</span>
              {copied ? (
                <Check className="h-3 w-3 text-[#116B3C]" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3 text-[#5D554B]" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <Link
          to={previewMode ? '#' : bookUrl}
          onClick={(e) => {
            if (previewMode) {
              e.preventDefault();
              return;
            }
            trackOfferEvent(offer.id, 'click', 'offers_grid', offer.packageId);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#141210] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#B8531E] min-h-[42px]"
        >
          <span>{offer.ctaLabel || t.offersSystem.claimOfferCta}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export { OfferCardItem };

export function SpecialOfferCardsSection() {
  const { t } = useLanguage();
  const { dynamicOffers, visitorExpiries, trackOfferEvent } = useSiteData();
  const impressionTrackedRef = useRef<Set<string>>(new Set());
  const sectionRef = useRef<HTMLElement>(null);

  const gridOffers = dynamicOffers
    .filter(
      (o) =>
        o.displayPositions.includes('offers_grid') &&
        isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
    )
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));

  useScrollReveal(sectionRef, [gridOffers.length]);

  useEffect(() => {
    for (const offer of gridOffers) {
      if (!impressionTrackedRef.current.has(offer.id)) {
        impressionTrackedRef.current.add(offer.id);
        trackOfferEvent(offer.id, 'impression', 'offers_grid', offer.packageId);
      }
    }
  }, [gridOffers, trackOfferEvent]);

  if (gridOffers.length === 0) return null;

  return (
    <section ref={sectionRef} className="border-y border-[#E5DAC8] bg-[#F2ECE1] py-20 sm:py-24 overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-xl">
          <p
            data-scroll-reveal
            className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
          >
            {t.sections.offersEyebrow}
          </p>
          <h2
            data-scroll-reveal
            data-reveal-delay="60"
            className="reveal-3d mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
          >
            {t.sections.offersTitle}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {gridOffers.map((offer, idx) => (
            <div
              key={offer.id}
              data-scroll-reveal
              data-reveal-delay={(idx % 3) * 70}
              className={`${idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'} h-full`}
            >
              <OfferCardItem offer={offer} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
