import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedPackage } from '../i18n/package-translations';
import { isValidReviewPhotoSrc } from '../services/site-data';
import { CustomerReview, ReviewStats } from '../types/site';
import { StarRatingDisplay } from './StarRatingDisplay';
import { useScrollReveal } from '../utils/scroll-reveal';

interface CustomerReviewsSectionProps {
  reviews: CustomerReview[];
  stats: ReviewStats;
  eyebrow?: string;
  title?: string;
  previewLimit?: number;
  compactFeatured?: boolean;
  sourceContext?: 'all' | 'company' | 'google';
  selectedStarFilter?: number | null;
  onSelectStarFilter?: (star: number | null) => void;
  showHeader?: boolean;
  showSummaryBar?: boolean;
  showViewAllLink?: boolean;
  showWriteReviewCta?: boolean;
  onRequestWriteReview?: () => void;
}

const AVATAR_TONES = [
  'bg-[#1A73E8] text-white',
  'bg-[#B8531E] text-white',
  'bg-[#116B3C] text-white',
  'bg-[#7C3AED] text-white',
  'bg-[#141210] text-[#E4B36C]',
];

function getAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatReviewDate(isoDate: string, lang: 'en' | 'ar' | 'hi'): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const locale = lang === 'ar' ? 'ar-AE' : lang === 'hi' ? 'hi-IN' : 'en-US';
  return d.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function GoogleMarkIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.27v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.37l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.26 6.63l4.01 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

interface ReviewCardProps {
  rev: CustomerReview;
  language: 'en' | 'ar' | 'hi';
  compact?: boolean;
  travelerTypeLabels: Record<string, string>;
  onOpenLightbox: (src: string, alt: string, triggerEl: HTMLElement) => void;
}

function ReviewCard({
  rev,
  language,
  compact = false,
  travelerTypeLabels,
  onOpenLightbox,
}: ReviewCardProps) {
  const { t } = useLanguage();
  const { packages } = useSiteData();
  const [expanded, setExpanded] = useState(false);

  const safePhoto =
    rev.photoUrl && isValidReviewPhotoSrc(rev.photoUrl) ? rev.photoUrl : undefined;
  const rawMatchedPkg = rev.packageId
    ? packages.find((p) => p.id === rev.packageId)
    : undefined;
  const localizedPkg = rawMatchedPkg
    ? getLocalizedPackage(rawMatchedPkg, language)
    : undefined;
  const travelerLabel = rev.travelerType
    ? travelerTypeLabels[rev.travelerType.toLowerCase()] || rev.travelerType
    : undefined;

  const isGoogle = rev.source === 'google';
  const originalDate = formatReviewDate(rev.submittedAt || rev.createdAt, language);
  const charCap = compact ? 135 : 165;
  const isLong = rev.reviewText.length > charCap;
  const displayReview =
    isLong && !expanded ? `${rev.reviewText.slice(0, charCap).trim()}…` : rev.reviewText;

  return (
    <article
      className={`card-depth-lift flex h-full flex-col justify-between rounded-xl border border-[#E5DAC8] bg-white shadow-xs hover:border-[#D2C0A4] ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              aria-hidden="true"
              className={`flex shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                compact ? 'h-8 w-8' : 'h-9 w-9'
              } ${getAvatarTone(rev.customerName)}`}
            >
              {getAuthorInitials(rev.customerName)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-sm font-semibold text-[#141210]">
                  {rev.customerName}
                </h3>
                {rev.isVerifiedBooking && (
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-[#116B3C]"
                    aria-label={t.reviews.verifiedBadge}
                  />
                )}
              </div>
              <p className="truncate text-[11px] text-[#5D554B] tabular-nums">
                {originalDate}
                {rev.customerLocation ? ` · ${rev.customerLocation}` : ''}
                {!compact && travelerLabel ? ` · ${travelerLabel}` : ''}
              </p>
            </div>
          </div>

          {isGoogle ? (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E5DAC8] bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#5D554B]"
              title={t.reviews.googleBadgeLabel}
            >
              <GoogleMarkIcon className="h-3 w-3 shrink-0" />
              {!compact && <span>Google</span>}
            </span>
          ) : (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D2C0A4] bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#943F13]"
              title={t.reviews.companyBadgeLabel}
            >
              <ShieldCheck className="h-3 w-3 shrink-0 text-[#B8531E]" aria-hidden="true" />
              {!compact && <span>{t.reviews.companyBadgeLabel}</span>}
            </span>
          )}
        </div>

        {/* Stars + Optional Package Name */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <StarRatingDisplay rating={rev.rating} size="sm" />
          {(localizedPkg || rev.packageName) && (
            <>
              <span aria-hidden="true" className="text-xs text-[#D2C0A4]">
                ·
              </span>
              {localizedPkg ? (
                <Link
                  to={localizedPkg.routePath}
                  className="truncate text-xs font-medium text-[#5D554B] hover:text-[#B8531E] hover:underline max-w-[180px]"
                >
                  {localizedPkg.name}
                </Link>
              ) : (
                <span className="truncate text-xs font-medium text-[#5D554B] max-w-[180px]">
                  {rev.packageName}
                </span>
              )}
            </>
          )}
        </div>

        {/* Concise Review Prose */}
        <p className={`mt-2 leading-relaxed text-[#221E1A] ${compact ? 'text-[13.5px]' : 'text-sm'}`}>
          {displayReview}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-1 text-xs font-semibold text-[#B8531E] hover:underline cursor-pointer"
          >
            {expanded ? t.reviews.showLess : t.reviews.readMore}
          </button>
        )}
      </div>

      {/* Optional Guest Photo Thumbnail */}
      {safePhoto && !compact && (
        <div className="mt-4 pt-3 border-t border-[#F2ECE1]">
          <button
            type="button"
            onClick={(e) =>
              onOpenLightbox(
                safePhoto,
                `${t.common.photo} — ${rev.customerName}`,
                e.currentTarget
              )
            }
            className="group relative block h-16 w-24 overflow-hidden rounded-lg border border-[#E5DAC8] bg-[#221E1A] cursor-pointer"
            aria-label={`${t.galleryPage.openLightboxHint}: ${rev.customerName}`}
          >
            <img
              src={safePhoto}
              alt={`${t.common.photo} — ${rev.customerName}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </button>
        </div>
      )}
    </article>
  );
}

export function CustomerReviewsSection({
  reviews,
  stats,
  eyebrow,
  title,
  previewLimit,
  compactFeatured = false,
  sourceContext = 'all',
  selectedStarFilter = null,
  onSelectStarFilter,
  showHeader = true,
  showSummaryBar = true,
  showViewAllLink = false,
  showWriteReviewCta = true,
  onRequestWriteReview,
}: CustomerReviewsSectionProps) {
  const { t, language } = useLanguage();
  const { siteSettings } = useSiteData();
  const [lightboxPhoto, setLightboxPhoto] = useState<{ src: string; alt: string } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  useScrollReveal(sectionRef, [reviews.length, previewLimit, selectedStarFilter, sourceContext]);

  const openLightbox = (src: string, alt: string, triggerEl: HTMLElement) => {
    lastTriggerRef.current = triggerEl;
    setLightboxPhoto({ src, alt });
  };

  const closeLightbox = () => {
    setLightboxPhoto(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  };

  useEffect(() => {
    if (!lightboxPhoto) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        closeBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto]);

  const approvedReviews = reviews.filter(
    (r) => !r.status || r.status === 'approved'
  );
  const visibleReviews =
    typeof previewLimit === 'number' && previewLimit > 0
      ? approvedReviews.slice(0, previewLimit)
      : approvedReviews;

  const travelerTypeLabels: Record<string, string> = {
    couple: t.reviews.travelerTypes.couple,
    family: t.reviews.travelerTypes.family,
    solo: t.reviews.travelerTypes.solo,
    group: t.reviews.travelerTypes.group,
  };

  const googleReviewUrl = siteSettings.googleReviewUrl?.trim();

  const renderWriteButton = () => {
    if (!showWriteReviewCta && !onRequestWriteReview) return null;
    const btnClasses =
      'inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer';

    if (onRequestWriteReview) {
      return (
        <button type="button" onClick={onRequestWriteReview} className={btnClasses}>
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.reviews.writeReviewCta}</span>
        </button>
      );
    }

    return (
      <Link to="/reviews#write-review" className={btnClasses}>
        <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.reviews.writeReviewCta}</span>
      </Link>
    );
  };

  const gridClasses =
    compactFeatured && visibleReviews.length === 5
      ? 'mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
      : 'mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div ref={sectionRef} className="overflow-x-clip">
      {/* Compact Section Header */}
      {showHeader && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {eyebrow || t.sections.reviewsEyebrow}
            </p>
            <h2
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-1.5 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
            >
              {title || t.sections.reviewsTitle}
            </h2>
          </div>

          {showViewAllLink && stats.totalCount > 0 && (
            <Link
              to="/reviews"
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-right inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8531E] hover:text-[#943F13] whitespace-nowrap shrink-0"
            >
              <span>
                {t.reviews.viewAllReviews} ({stats.totalCount})
              </span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {/* Summary Bar (Empty State OR Active Rating Bar) */}
      {stats.totalCount === 0 && showSummaryBar ? (
        <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-[#E5DAC8] bg-white px-5 py-5 sm:px-7 sm:py-6 shadow-xs md:flex-row md:items-center md:justify-between">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5DAC8] bg-[#FAF7F2]">
              {sourceContext === 'google' ? (
                <GoogleMarkIcon className="h-6 w-6" />
              ) : (
                <Star className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-[#141210]">
                  {t.reviews.noReviewsYetTitle}
                </span>
                <div className="flex items-center gap-0.5 text-[#D2C0A4]" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-3.5 w-3.5" />
                  ))}
                </div>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#5D554B]">
                {t.reviews.noReviewsYetBody}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {googleReviewUrl && (
              <a
                href={googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#FAF7F2] min-h-[40px] whitespace-nowrap"
              >
                <GoogleMarkIcon className="h-3.5 w-3.5" />
                <span>{t.reviews.googleReviewCta}</span>
                <ExternalLink className="h-3 w-3 text-[#5D554B]" aria-hidden="true" />
              </a>
            )}
            {renderWriteButton()}
          </div>
        </div>
      ) : (
        <>
          {showSummaryBar && stats.totalCount > 0 && (
            <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-[#E5DAC8] bg-white px-5 py-5 sm:px-7 shadow-xs lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5DAC8] bg-[#FAF7F2]">
                  {sourceContext === 'google' ? (
                    <GoogleMarkIcon className="h-6 w-6" />
                  ) : (
                    <Star className="h-5 w-5 fill-[#FBBC04] text-[#FBBC04]" aria-hidden="true" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="text-2xl font-semibold text-[#141210]">
                      {stats.averageRating.toFixed(1)}
                    </span>
                    <StarRatingDisplay
                      rating={stats.averageRating}
                      size="md"
                      ariaLabel={`${t.reviews.averageLabel}: ${stats.averageRating.toFixed(1)} / 5`}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-[#5D554B] tabular-nums">
                    {stats.totalCount} {t.reviews.totalVerifiedLabel}
                    {(stats.companyCount > 0 || stats.googleCount > 0) && (
                      <>
                        {stats.companyCount > 0
                          ? ` · ${t.reviews.companyReviewsTab}: ${stats.companyCount}`
                          : ''}
                        {stats.googleCount > 0
                          ? ` · ${t.reviews.googleReviewsTab}: ${stats.googleCount}`
                          : ''}
                      </>
                    )}
                  </p>
                </div>
              </div>

              {onSelectStarFilter && (
                <div className="flex flex-wrap items-center gap-2">
                  {([5, 4, 3, 2, 1] as const).map((star) => {
                    const count = stats.counts[star] || 0;
                    if (count === 0) return null;
                    const isSelected = selectedStarFilter === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => onSelectStarFilter(isSelected ? null : star)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#1A73E8] bg-[#1A73E8]/10 text-[#1A73E8]'
                            : 'border-[#E5DAC8] bg-[#FAF7F2] text-[#221E1A] hover:border-[#D2C0A4]'
                        }`}
                      >
                        <span>{star}</span>
                        <Star className="h-3 w-3 fill-[#FBBC04] text-[#FBBC04]" aria-hidden="true" />
                        <span className="text-[#5D554B]">({count})</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {googleReviewUrl && (
                  <a
                    href={googleReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#FAF7F2] min-h-[40px] whitespace-nowrap"
                  >
                    <GoogleMarkIcon className="h-3.5 w-3.5" />
                    <span>{t.reviews.googleReviewCta}</span>
                    <ExternalLink className="h-3 w-3 text-[#5D554B]" aria-hidden="true" />
                  </a>
                )}
                {renderWriteButton()}
              </div>
            </div>
          )}

          {/* Review Cards */}
          {visibleReviews.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E5DAC8] bg-white p-6 text-center">
              <p className="text-sm font-semibold text-[#141210]">
                {t.packagesPage.emptyStateTitle}
              </p>
              {onSelectStarFilter && (
                <button
                  type="button"
                  onClick={() => onSelectStarFilter(null)}
                  className="mt-3 inline-flex items-center rounded-lg border border-[#D2C0A4] px-4 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                >
                  {t.reviews.filterAllRatings}
                </button>
              )}
            </div>
          ) : (
            <div className={gridClasses}>
              {visibleReviews.map((rev, idx) => (
                <div
                  key={rev.id}
                  data-scroll-reveal
                  data-reveal-delay={(idx % 3) * 65}
                  className="reveal-3d h-full"
                >
                  <ReviewCard
                    rev={rev}
                    language={language}
                    compact={compactFeatured}
                    travelerTypeLabels={travelerTypeLabels}
                    onOpenLightbox={openLightbox}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Focus-Managed Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.alt}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-xl bg-white p-2 shadow-2xl"
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeLightbox}
              aria-label={t.common.close}
              className="absolute top-3 end-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#141210]/85 text-white hover:bg-[#B8531E] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.alt}
              className="max-h-[82vh] w-auto rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

