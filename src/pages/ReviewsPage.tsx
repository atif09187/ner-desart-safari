import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ImagePlus, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedPackage } from '../i18n/package-translations';
import { computeReviewStats, localSiteService } from '../services/site-data';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { InteractiveStarPicker } from '../components/StarRatingDisplay';
import { CustomSelect } from '../components/CustomSelect';
import { useScrollReveal } from '../utils/scroll-reveal';
import { CustomerReviewSource } from '../types/site';

const REVIEWS_PER_PAGE = 6;

function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ReviewsPage() {
  const { t, language } = useLanguage();
  const { reviews, reviewStats, packages, refreshPublicReviews } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);

  const [sourceFilter, setSourceFilter] = useState<'all' | CustomerReviewSource>('all');
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [visibleCount, setVisibleCount] = useState<number>(REVIEWS_PER_PAGE);

  // Submit review form state
  const [customerName, setCustomerName] = useState('');
  const [customerLocation, setCustomerLocation] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [packageId, setPackageId] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [travelerType, setTravelerType] = useState('');
  const [bookingReference, setBookingReference] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const formMountedAtRef = useRef<number>(Date.now());
  const requestIdRef = useRef<string>(generateRequestId());

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedState, setSubmittedState] = useState<{
    ok: boolean;
    isVerifiedBooking: boolean;
  } | null>(null);

  const localizedPackages = useMemo(
    () => packages.map((pkg) => getLocalizedPackage(pkg, language)),
    [packages, language]
  );

  useEffect(() => {
    setVisibleCount(REVIEWS_PER_PAGE);
  }, [sourceFilter, starFilter, sortBy]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const activeSourceStats = useMemo(() => {
    if (sourceFilter === 'all') return reviewStats;
    return computeReviewStats(reviews.filter((r) => (r.source || 'company') === sourceFilter));
  }, [reviews, reviewStats, sourceFilter]);

  const filteredAndSorted = useMemo(() => {
    const bySource =
      sourceFilter === 'all'
        ? reviews
        : reviews.filter((r) => (r.source || 'company') === sourceFilter);
    const base =
      starFilter !== null
        ? bySource.filter((r) => Math.round(r.rating) === starFilter)
        : bySource;
    return [...base].sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.rating !== a.rating) return b.rating - a.rating;
      } else if (sortBy === 'lowest') {
        if (a.rating !== b.rating) return a.rating - b.rating;
      }
      const dateA = a.submittedAt || a.createdAt;
      const dateB = b.submittedAt || b.createdAt;
      return dateB.localeCompare(dateA);
    });
  }, [reviews, sourceFilter, starFilter, sortBy]);

  const paginatedReviews = filteredAndSorted.slice(0, visibleCount);
  const hasMore = filteredAndSorted.length > visibleCount;

  const companyPaginated = useMemo(
    () => paginatedReviews.filter((r) => (r.source || 'company') === 'company'),
    [paginatedReviews]
  );
  const googlePaginated = useMemo(
    () => paginatedReviews.filter((r) => r.source === 'google'),
    [paginatedReviews]
  );

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSubmitError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitError(t.reviews.errorFileType);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setSubmitError(t.reviews.errorFileSize);
      return;
    }
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');
    setSubmittedState(null);

    if (Date.now() - formMountedAtRef.current < 1500) {
      setSubmitError(t.reviews.errorTooFast);
      return;
    }

    const chosenPackage = packages.find((p) => p.id === packageId);
    setSubmitting(true);
    try {
      const res = await localSiteService.submitCustomerReview({
        customerName,
        customerLocation: customerLocation.trim() || undefined,
        rating,
        reviewText,
        bookingReference: bookingReference.trim() || undefined,
        packageId: chosenPackage?.id || undefined,
        packageName: chosenPackage?.name || undefined,
        travelDate: travelDate.trim() || undefined,
        travelerType: travelerType.trim() || undefined,
        photoFile,
        honeypot,
        formLoadedAt: formMountedAtRef.current,
        clientRequestId: requestIdRef.current,
      });

      if (!res.ok) {
        setSubmitError(res.error || t.reviews.errorSubmitFailed);
        return;
      }

      await refreshPublicReviews();
      setSubmittedState({ ok: true, isVerifiedBooking: res.isVerifiedBooking });
      requestIdRef.current = generateRequestId();
      setCustomerName('');
      setCustomerLocation('');
      setRating(5);
      setPackageId('');
      setTravelDate('');
      setTravelerType('');
      setBookingReference('');
      setReviewText('');
      clearPhoto();
    } finally {
      setSubmitting(false);
    }
  };

  useScrollReveal(
    pageRef,
    [sourceFilter, starFilter, sortBy, visibleCount, Boolean(submittedState), language]
  );

  const companyTotalCount = reviewStats.companyCount;
  const googleTotalCount = reviewStats.googleCount;
  const showSeparateSections =
    sourceFilter === 'all' && companyPaginated.length > 0 && googlePaginated.length > 0;

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.reviews}</span>
        </nav>

        {/* Page Intro */}
        <div className="mt-6 max-w-xl">
          <p
            data-scroll-reveal
            className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
          >
            {t.reviews.pageEyebrow}
          </p>
          <h1
            data-scroll-reveal
            data-reveal-delay="60"
            className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]"
          >
            {t.reviews.pageTitle}
          </h1>
          <p
            data-scroll-reveal
            data-reveal-delay="120"
            className="reveal-3d mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
          >
            {t.reviews.pageSubtitle}
          </p>
        </div>

        {/* Summary + Filter Controls + Reviews List */}
        <div className="mt-10">
          {reviews.length > 0 && (
            <div
              data-scroll-reveal
              className="reveal-3d mb-6 flex flex-col gap-3 rounded-xl border border-[#E5DAC8] bg-white px-4 py-3.5"
            >
              {/* Source Separation Tabs: All / Company Reviews / Google Reviews */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2ECE1] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSourceFilter('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                      sourceFilter === 'all'
                        ? 'bg-[#141210] text-white'
                        : 'bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {t.reviews.allSourcesTab} ({reviews.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFilter('company')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                      sourceFilter === 'company'
                        ? 'bg-[#B8531E] text-white'
                        : 'bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {t.reviews.companyReviewsTab} ({companyTotalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFilter('google')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                      sourceFilter === 'google'
                        ? 'bg-[#1A73E8] text-white'
                        : 'bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    {t.reviews.googleReviewsTab} ({googleTotalCount})
                  </button>
                </div>

                <div className="flex items-center gap-2 min-w-[170px]">
                  <CustomSelect
                    id="reviews-sort"
                    ariaLabel={t.reviews.sortLabel}
                    size="sm"
                    value={sortBy}
                    onChange={(v) => setSortBy(v as 'newest' | 'highest' | 'lowest')}
                    options={[
                      { value: 'newest', label: t.reviews.sortNewest },
                      { value: 'highest', label: t.reviews.sortHighest },
                      { value: 'lowest', label: t.reviews.sortLowest },
                    ]}
                  />
                </div>
              </div>

              {/* Star Rating Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStarFilter(null)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    starFilter === null
                      ? 'bg-[#141210] text-white'
                      : 'bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                  }`}
                >
                  {t.reviews.filterAllRatings} ({activeSourceStats.totalCount})
                </button>
                {([5, 4, 3, 2, 1] as const).map((star) => {
                  const cnt = activeSourceStats.counts[star] || 0;
                  if (cnt === 0) return null;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setStarFilter(starFilter === star ? null : star)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        starFilter === star
                          ? 'bg-[#B8531E] text-white'
                          : 'bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                      }`}
                    >
                      {star} ★ ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {showSeparateSections ? (
            <div className="space-y-12">
              <CustomerReviewsSection
                reviews={companyPaginated}
                stats={activeSourceStats}
                eyebrow={t.reviews.companyReviewsTab}
                title={t.reviews.companyReviewsSectionTitle}
                sourceContext={sourceFilter}
                selectedStarFilter={starFilter}
                onSelectStarFilter={setStarFilter}
                showViewAllLink={false}
                showWriteReviewCta={false}
              />

              <CustomerReviewsSection
                reviews={googlePaginated}
                stats={computeReviewStats(
                  reviews.filter((r) => r.source === 'google')
                )}
                eyebrow={t.reviews.googleReviewsTab}
                title={t.reviews.googleReviewsSectionTitle}
                sourceContext="google"
                showHeader
                showSummaryBar={false}
                showViewAllLink={false}
                showWriteReviewCta={false}
              />
            </div>
          ) : (
            <CustomerReviewsSection
              reviews={paginatedReviews}
              stats={activeSourceStats}
              eyebrow={
                sourceFilter === 'company'
                  ? t.reviews.companyReviewsTab
                  : sourceFilter === 'google'
                  ? t.reviews.googleReviewsTab
                  : t.sections.reviewsEyebrow
              }
              title={
                sourceFilter === 'company'
                  ? t.reviews.companyReviewsSectionTitle
                  : sourceFilter === 'google'
                  ? t.reviews.googleReviewsSectionTitle
                  : t.sections.reviewsTitle
              }
              sourceContext={sourceFilter}
              selectedStarFilter={starFilter}
              onSelectStarFilter={setStarFilter}
              showViewAllLink={false}
              showWriteReviewCta={false}
              onRequestWriteReview={() => {
                const el = document.getElementById('write-review');
                el?.scrollIntoView({ behavior: 'smooth' });
                window.setTimeout(() => {
                  document.getElementById('rev-name')?.focus();
                }, 350);
              }}
            />
          )}

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + REVIEWS_PER_PAGE)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#141210] bg-white px-6 py-3 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#141210] hover:text-white min-h-[44px] cursor-pointer tabular-nums"
              >
                + {filteredAndSorted.length - visibleCount} {t.reviews.totalVerifiedLabel}
              </button>
            </div>
          )}
        </div>

        {/* Submit a Review Form */}
        <section
          id="write-review"
          data-scroll-reveal
          className="reveal-3d mt-16 scroll-mt-28 rounded-2xl border border-[#D2C0A4] bg-white p-6 sm:p-10 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]">
                {t.reviews.writeReviewCta}
              </p>
              <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                {t.reviews.shareStoryTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#5D554B]">
                {t.reviews.shareStorySubtitle}
              </p>

              <div className="rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-4 text-xs text-[#5D554B] space-y-2">
                <p className="flex items-center gap-2 font-semibold text-[#141210]">
                  <ShieldCheck className="h-4 w-4 text-[#116B3C]" aria-hidden="true" />
                  <span>{t.reviews.verifiedBadge}</span>
                </p>
                <p>
                  {t.reviews.inviteVerifiedPoint} ({t.reviews.formBookingRefPlaceholder})
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {submittedState?.ok ? (
                <div
                  role="status"
                  className="rounded-xl border border-[#116B3C]/30 bg-[#116B3C]/10 p-6 space-y-3"
                >
                  <div className="flex items-center gap-2.5 text-[#116B3C]">
                    <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-[1.0625rem] sm:text-[1.125rem] font-medium text-[#141210]">
                      {t.reviews.submitSuccess}
                    </h3>
                  </div>
                  {submittedState.isVerifiedBooking && (
                    <p className="text-xs font-semibold text-[#116B3C]">
                      {t.reviews.verifiedBadge}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedState(null);
                        formMountedAtRef.current = Date.now();
                        requestIdRef.current = generateRequestId();
                      }}
                      className="rounded-lg border border-[#D2C0A4] bg-white px-4 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                    >
                      {t.reviews.writeReviewCta}
                    </button>
                    <Link
                      to="/packages"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13]"
                    >
                      <span>{t.nav.allPackages}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-5" noValidate>
                  {/* Honeypot field against automated spam */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="review-website-hp">Leave this blank</label>
                    <input
                      id="review-website-hp"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rev-name"
                        className="block text-xs font-semibold text-[#5D554B]"
                      >
                        {t.reviews.formNameLabel} *
                      </label>
                      <input
                        id="rev-name"
                        type="text"
                        required
                        maxLength={80}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={t.reviews.formNamePlaceholder}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rev-location"
                        className="block text-xs font-semibold text-[#5D554B]"
                      >
                        {t.reviews.formLocationLabel}
                      </label>
                      <input
                        id="rev-location"
                        type="text"
                        maxLength={80}
                        value={customerLocation}
                        onChange={(e) => setCustomerLocation(e.target.value)}
                        placeholder={t.reviews.formLocationPlaceholder}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
                    <div>
                      <span className="block text-xs font-semibold text-[#5D554B] mb-1.5">
                        {t.reviews.formRatingLabel} *
                      </span>
                      <InteractiveStarPicker value={rating} onChange={setRating} />
                    </div>

                    <div>
                      <label
                        htmlFor="rev-booking-ref"
                        className="block text-xs font-semibold text-[#5D554B]"
                      >
                        {t.reviews.formBookingRefLabel}
                      </label>
                      <input
                        id="rev-booking-ref"
                        type="text"
                        maxLength={32}
                        value={bookingReference}
                        onChange={(e) => setBookingReference(e.target.value.toUpperCase())}
                        placeholder={t.reviews.formBookingRefPlaceholder}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-mono uppercase text-[#141210] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="rev-package"
                        className="block text-xs font-semibold text-[#5D554B] mb-1.5"
                      >
                        {t.reviews.formPackageLabel}
                      </label>
                      <CustomSelect
                        id="rev-package"
                        label={t.reviews.formPackageLabel}
                        value={packageId}
                        onChange={setPackageId}
                        options={[
                          { value: '', label: t.reviews.formPackageOptional },
                          ...localizedPackages.map((pkg) => ({
                            value: pkg.id,
                            label: pkg.name,
                          })),
                        ]}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rev-travel-date"
                        className="block text-xs font-semibold text-[#5D554B]"
                      >
                        {t.reviews.formTravelDateLabel}
                      </label>
                      <input
                        id="rev-travel-date"
                        type="month"
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rev-traveler-type"
                        className="block text-xs font-semibold text-[#5D554B] mb-1.5"
                      >
                        {t.reviews.formTravelerTypeLabel}
                      </label>
                      <CustomSelect
                        id="rev-traveler-type"
                        label={t.reviews.formTravelerTypeLabel}
                        value={travelerType}
                        onChange={setTravelerType}
                        options={[
                          { value: '', label: '—' },
                          { value: 'couple', label: t.reviews.travelerTypes.couple },
                          { value: 'family', label: t.reviews.travelerTypes.family },
                          { value: 'solo', label: t.reviews.travelerTypes.solo },
                          { value: 'group', label: t.reviews.travelerTypes.group },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5D554B]">
                      <label htmlFor="rev-text">{t.reviews.formReviewLabel} *</label>
                      <span className="tabular-nums">{reviewText.length} / 2000</span>
                    </div>
                    <textarea
                      id="rev-text"
                      rows={4}
                      required
                      maxLength={2000}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder={t.reviews.formReviewPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                    />
                  </div>

                  {/* Optional Guest Photo Upload */}
                  <div>
                    <span className="block text-xs font-semibold text-[#5D554B]">
                      {t.reviews.formPhotoLabel}
                    </span>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-4 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[42px]">
                        <ImagePlus className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                        <span>{t.reviews.formPhotoHint}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                      </label>

                      {photoPreviewUrl && (
                        <div className="flex items-center gap-2 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-1.5">
                          <img
                            src={photoPreviewUrl}
                            alt={t.common.photo}
                            className="h-10 w-14 rounded object-cover"
                          />
                          <span className="max-w-[140px] truncate text-xs text-[#5D554B]">
                            {photoFile?.name}
                          </span>
                          <button
                            type="button"
                            onClick={clearPhoto}
                            aria-label={t.common.close}
                            className="rounded p-1 text-[#5D554B] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {submitError && (
                    <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                      {submitError}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8531E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#943F13] cursor-pointer disabled:opacity-60 min-h-[46px]"
                    >
                      <span>{submitting ? t.reviews.submittingReview : t.reviews.submitReview}</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

