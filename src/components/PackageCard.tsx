import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
} from 'lucide-react';
import { SafariPackage, calculatePackagePricing } from '../config/package-data';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedPackage } from '../i18n/package-translations';
import { getActiveOffersForPackage } from '../utils/pricing-engine';
import { getInteractiveTiltHandlers } from '../utils/tilt3d';
import { OptimizedImage } from './OptimizedImage';

interface PackageCardProps {
  pkg: SafariPackage;
  isCompared?: boolean;
  onToggleCompare?: (packageId: string) => void;
}

export function PackageCard({ pkg, isCompared = false, onToggleCompare }: PackageCardProps) {
  const { language, t } = useLanguage();
  const { offers, siteSettings } = useSiteData();
  const localizedPkg = getLocalizedPackage(pkg, language);
  const tiltHandlers = getInteractiveTiltHandlers(3.5);

  const slides =
    localizedPkg.galleryImages && localizedPkg.galleryImages.length > 0
      ? localizedPkg.galleryImages
      : [{ src: localizedPkg.coverImage, alt: localizedPkg.coverAlt }];

  const [slideIdx, setSlideIdx] = useState(0);
  const [imgError, setImgError] = useState(false);

  const pricing = calculatePackagePricing(pkg, siteSettings);
  const isPrivateOnly =
    pkg.pricingModel === 'per_vehicle' ||
    pkg.pricingModel === 'per_package' ||
    pkg.pricingMode === 'fixed_package';
  const durationLabel = localizedPkg.duration.split('(')[0].trim();

  const activeOffers = getActiveOffersForPackage(offers, pkg.id);
  const bogoOffer = activeOffers.find((o) => o.offerType === 'bogo_adults');
  const promoBadge = bogoOffer
    ? bogoOffer.badge ||
      (language === 'ar'
        ? 'اشترِ 1 واحصل على 1 مجاناً'
        : language === 'hi'
        ? '1 खरीदें 1 मुफ़्त पाएं'
        : 'Buy 1 Get 1 Free')
    : activeOffers[0]?.badge || null;

  const activeSlide = slides[slideIdx] || slides[0];

  const handlePrevSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgError(false);
    setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgError(false);
    setSlideIdx((prev) => (prev + 1) % slides.length);
  };

  const childSummaryLine = pricing.isFixedPackage
    ? t.packageDetail.childrenFixedLine
    : language === 'ar'
    ? `الأطفال 1–${pricing.childFreeMaxAge} سنوات: مجاناً · 6+ سنوات: السعر العادي`
    : language === 'hi'
    ? `1–${pricing.childFreeMaxAge} वर्ष के बच्चे: निःशुल्क · 6+ वर्ष: नियमित किराया`
    : `Children 1–${pricing.childFreeMaxAge} yrs: Free · Ages 6+: Regular fare`;

  return (
    <article
      {...tiltHandlers}
      className="card-3d-interactive group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5DAC8] bg-white shadow-xs hover:border-[#C68B3C]"
    >
      <div className="img-reveal relative aspect-[16/9] sm:aspect-[4/3] w-full overflow-hidden bg-[#221E1A]">
        <Link to={localizedPkg.routePath} className="block h-full w-full">
          {!imgError ? (
            <OptimizedImage
              src={activeSlide.src}
              alt={activeSlide.alt || localizedPkg.coverAlt}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#2C1E16] via-[#7C3E1D] to-[#C68B3C] p-6 text-center text-white">
              <Compass className="h-8 w-8 mb-2 opacity-80" aria-hidden="true" />
              <span className="font-display text-xl font-semibold">{localizedPkg.name}</span>
            </div>
          )}
        </Link>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/65 via-transparent to-transparent"
        />

        {promoBadge ? (
          <span className="pointer-events-none absolute top-3 end-3 rounded-md bg-[#116B3C] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm">
            {promoBadge}
          </span>
        ) : pricing.hasDiscount ? (
          <span className="pointer-events-none absolute top-3 end-3 rounded-md bg-[#B8531E] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm tabular-nums">
            {pricing.discountPercentage}% {t.common.off}
          </span>
        ) : null}

        {onToggleCompare && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleCompare(pkg.id);
            }}
            aria-pressed={isCompared}
            className={`absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold shadow-sm transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#141210] text-[#E4B36C] border border-[#E4B36C]'
                : 'bg-[#FAF7F2]/95 text-[#141210] hover:bg-white'
            }`}
          >
            <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
            <span>{isCompared ? t.common.comparing : t.common.compare}</span>
          </button>
        )}

        {/* Interactive Image Preview Controls */}
        {slides.length > 1 && (
          <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label={t.common.previous}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141210]/70 text-white hover:bg-[#141210] opacity-85 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1.5 rounded-full bg-[#141210]/55 px-2 py-1">
              {slides.slice(0, 5).map((s, idx) => (
                <button
                  key={`${s.src}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImgError(false);
                    setSlideIdx(idx);
                  }}
                  aria-label={`${t.common.photo} ${idx + 1} ${t.common.of} ${slides.length}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-4 bg-[#E4B36C]' : 'w-1.5 bg-white/60 hover:bg-white'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNextSlide}
              aria-label={t.common.next}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141210]/70 text-white hover:bg-[#141210] opacity-85 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#5D554B]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#B8531E] shrink-0" aria-hidden="true" />
            <span>{durationLabel}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#B8531E] shrink-0" aria-hidden="true" />
            <span>{localizedPkg.pickupTiming}</span>
          </span>
        </div>

        {localizedPkg.subCategory && (
          <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8531E]">
            {localizedPkg.subCategory}
          </p>
        )}

        <h3
          className={`${
            localizedPkg.subCategory ? 'mt-1' : 'mt-2.5'
          } font-display text-[1.0625rem] sm:text-[1.125rem] font-medium tracking-tight leading-snug text-[#141210]`}
        >
          <Link to={localizedPkg.routePath} className="hover:text-[#B8531E] transition-colors">
            {localizedPkg.name}
          </Link>
        </h3>

        <p className="mt-2 text-[14px] leading-relaxed text-[#5D554B]">
          {localizedPkg.shortDescription}
        </p>

        <ul className="mt-4 flex-1 space-y-1.5 border-t border-[#E5DAC8]/70 pt-4">
          {localizedPkg.cardHighlights.slice(0, 3).map((highlight) => (
            <li key={highlight} className="flex items-start gap-2 text-xs text-[#221E1A]">
              <Check className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#116B3C]" aria-hidden="true" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-[#E5DAC8] pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-[#5D554B]">
                {t.common.startingFrom}
              </span>
              <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                <span className="font-price text-xl font-semibold text-[#141210]">
                  AED {pricing.finalPrice.toLocaleString('en-US')}
                </span>
                {pricing.hasDiscount && (
                  <span className="font-price text-sm text-[#5D554B] line-through">
                    {pricing.originalPrice.toLocaleString('en-US')}
                  </span>
                )}
              </div>
            </div>
            <span className="text-xs font-medium text-[#5D554B]">
              {localizedPkg.unitDisplayLabel
                ? localizedPkg.unitDisplayLabel
                : isPrivateOnly
                ? t.common.perVehicle
                : t.common.perAdult}
            </span>
          </div>

          <p className="mt-1.5 text-[11px] font-medium text-[#5D554B] tabular-nums">
            {childSummaryLine}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to={localizedPkg.routePath}
              className="inline-flex items-center justify-center rounded-lg border border-[#D2C0A4] min-h-[44px] sm:min-h-0 px-3 py-2.5 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#F2ECE1] whitespace-nowrap min-h-[42px]"
            >
              {t.common.viewDetails}
            </Link>
            <Link
              to={`/booking?package=${encodeURIComponent(pkg.slug)}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B8531E] min-h-[44px] sm:min-h-0 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#943F13] whitespace-nowrap min-h-[42px]"
            >
              <span>{t.common.bookNow}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
