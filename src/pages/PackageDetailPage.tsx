import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  Users,
  Utensils,
  MessageCircle,
  Car,
  AlertCircle,
} from 'lucide-react';
import { SafariPackage, calculatePackagePricing } from '../config/package-data';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import {
  getLocalizedAddOn,
  getLocalizedPackage,
} from '../i18n/package-translations';
import { FaqAccordion } from '../components/FaqAccordion';
import { PackageCard } from '../components/PackageCard';
import { OptimizedImage } from '../components/OptimizedImage';
import { calculateBookingPrice, getActiveOffersForPackage } from '../utils/pricing-engine';
import { useScrollReveal } from '../utils/scroll-reveal';
import { useMarketingConsent } from '../components/MetaPixelTracker';
import { trackMetaViewContent } from '../lib/meta-pixel';

interface PackageDetailPageProps {
  pkg?: SafariPackage;
}

import { useRef } from 'react';
// pageRef hook below
export function PackageDetailPage({ pkg: propPkg }: PackageDetailPageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { packageSlug } = useParams();
  const { language, t } = useLanguage();
  const { packages, offers, siteSettings, buildWhatsAppUrl } = useSiteData();

  const rawPkg =
    packages.find(
      (p) =>
        (propPkg && p.id === propPkg.id) ||
        p.routePath === pathname ||
        (packageSlug && (p.slug === packageSlug || p.routePath === `/${packageSlug}`))
    ) ||
    propPkg ||
    packages[0];

  const pkg = getLocalizedPackage(rawPkg, language);
  const pricing = calculatePackagePricing(rawPkg, siteSettings);
  const isPrivateOnly = pricing.isFixedPackage;

  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [date, setDate] = useState(tomorrowIso);
  const [adults, setAdults] = useState(2);
  const [smallChildrenCount, setSmallChildrenCount] = useState(0);
  const [privateVehicle, setPrivateVehicle] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);

  const children = smallChildrenCount;
  const childrenAges = Array.from({ length: smallChildrenCount }, () => 3);

  const marketingConsent = useMarketingConsent();

  useEffect(() => {
    setActivePhoto(0);
    setPrivateVehicle(false);
  }, [rawPkg.id]);

  useEffect(() => {
    if (!marketingConsent || !rawPkg?.id) return;
    trackMetaViewContent({
      contentId: rawPkg.id,
      contentName: rawPkg.name,
      contentCategory: rawPkg.subCategory || rawPkg.category,
      value: pricing.finalPrice,
      currency: 'AED',
      routeKey: pathname,
    });
  }, [marketingConsent, pathname, pricing.finalPrice, rawPkg.category, rawPkg.id, rawPkg.name, rawPkg.subCategory]);

  const isEveningSafari =
    rawPkg.subCategory === 'Evening Desert Safari' || rawPkg.id === 'pkg-evening-safari';
  const isMorningSafari = rawPkg.subCategory === 'Morning Desert Safari';
  const related = isMorningSafari
    ? packages
        .filter(
          (p) =>
            p.id !== rawPkg.id &&
            (p.subCategory === 'Morning Desert Safari' || p.id === 'exp-sandboarding')
        )
        .slice(0, 3)
    : packages.filter((p) => p.id !== rawPkg.id).slice(0, 3);
  const eveningPackages = packages.filter(
    (p) => p.subCategory === 'Evening Desert Safari' || p.id === 'pkg-evening-safari'
  );
  const relatedActivities = packages.filter((p) => p.category === 'experience');

  const activeOffers = getActiveOffersForPackage(offers, rawPkg.id);
  const liveQuote = calculateBookingPrice({
    pkg: rawPkg,
    adults,
    children,
    childrenAges,
    privateVehicle,
    childPricingDefaults: siteSettings,
    offers,
  });
  const estimatedTotal = liveQuote.finalTotalAed;

  const handleReserveSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      package: rawPkg.slug,
      date,
      adults: String(adults),
      smallChildren: String(smallChildrenCount),
    });
    if (privateVehicle && rawPkg.privateVehiclePrice) {
      params.set('privateVehicle', '1');
    }
    navigate(`/booking?${params.toString()}`);
  };

  const rateLabel = pkg.unitDisplayLabel
    ? pkg.unitDisplayLabel
    : isPrivateOnly
    ? t.common.perVehicle
    : t.common.perAdult;

  const whatsappInquiry = buildWhatsAppUrl(
    `Hello ${siteSettings.brandName}, I would like to book "${rawPkg.name}" (AED ${pricing.finalPrice.toLocaleString('en-US')}) for ${adults} guest(s)${
      smallChildrenCount > 0
        ? ` and ${smallChildrenCount} child(ren) aged 1–${pricing.childFreeMaxAge} (FREE)`
        : ''
    }${privateVehicle ? ' with Private 4x4 SUV upgrade' : ''} on ${date}. Estimated Total: AED ${estimatedTotal.toLocaleString('en-US')}.`
  );

  useScrollReveal(pageRef, [rawPkg.id, language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] overflow-x-clip">
      {/* Package Hero */}
      <section className="relative bg-[#141210] pt-28 pb-16 sm:pb-20 text-white overflow-hidden">
        <div data-parallax="12" className="absolute inset-0">
          <OptimizedImage
            src={pkg.coverImage}
            alt={pkg.coverAlt}
            fetchPriority="high"
            className="h-full w-full object-cover opacity-35 scale-[1.06]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/60"
        />

        <div className="relative z-10 mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#D2C0A4]">
            <Link to="/" className="hover:text-white">
              {t.nav.home}
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <Link to="/packages" className="hover:text-white">
              {t.nav.packages}
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-white">{pkg.name}</span>
          </nav>

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E4B36C]">
            {pkg.eyebrow}
          </p>
          <h1 className="mt-2 max-w-2xl font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-white [text-wrap:balance]">
            {pkg.name}
          </h1>
          <p className="mt-4 max-w-xl text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#E7DED2]">
            {pkg.shortDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-sm text-[#E7DED2]">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
              <span>{pkg.duration}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
              <span>{pkg.pickupDetails}</span>
            </span>
            {pkg.tourType && (
              <span className="inline-flex items-center gap-2">
                <Car className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
                <span>{pkg.tourType}</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Booking Sidebar */}
      <section className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-12">
            {/* Image Gallery */}
            <div data-scroll-reveal className="reveal-img-left">
              <div className="img-reveal img-hover-zoom aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#221E1A] shadow-md">
                <OptimizedImage
                  src={pkg.galleryImages[activePhoto]?.src || pkg.coverImage}
                  alt={pkg.galleryImages[activePhoto]?.alt || pkg.coverAlt}
                  className="h-full w-full object-cover"
                />
              </div>
              {pkg.galleryImages.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {pkg.galleryImages.map((img, i) => (
                    <button
                      key={`${img.src}-${i}`}
                      type="button"
                      onClick={() => setActivePhoto(i)}
                      aria-label={`${t.common.photo} ${i + 1} ${t.common.of} ${pkg.galleryImages.length}`}
                      className={`overflow-hidden rounded-lg border-2 aspect-[4/3] cursor-pointer ${
                        activePhoto === i
                          ? 'border-[#B8531E]'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <OptimizedImage
                        src={img.src}
                        alt={img.alt}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Overview with H2/H3 Editorial Structure */}
            <div>
              <h2
                data-scroll-reveal
                className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]"
              >
                {pkg.name}
              </h2>
              <p
                data-scroll-reveal
                data-reveal-delay="60"
                className="reveal-3d mt-4 max-w-2xl text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
              >
                {pkg.fullDescription}
              </p>
              {pkg.seoSections && pkg.seoSections.length > 0 && (
                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {pkg.seoSections.map((sec, idx) => (
                    <div
                      key={sec.heading}
                      data-scroll-reveal
                      data-reveal-delay={idx * 70}
                      className="reveal-3d card-depth-lift rounded-xl border border-[#E5DAC8] bg-white p-5"
                    >
                      <h3 className="font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210]">
                        {sec.heading}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">{sec.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Included vs Excluded */}
            <div className="grid grid-cols-1 gap-8 border-t border-[#E5DAC8] pt-10 md:grid-cols-2">
              <div data-scroll-reveal className="reveal-left">
                <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                  {t.packageDetail.includedTitle}
                </h2>
                <ul className="mt-4 space-y-3">
                  {pkg.includedActivities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#221E1A]">
                      <Check className="h-4 w-4 shrink-0 mt-0.5 text-[#116B3C]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div data-scroll-reveal data-reveal-delay="80" className="reveal-right">
                <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                  {t.packageDetail.excludedTitle}
                </h2>
                <ul className="mt-4 space-y-3">
                  {pkg.excludedActivities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#5D554B]">
                      <Minus className="h-4 w-4 shrink-0 mt-0.5 text-[#943F13]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Food & Refreshments */}
            <div data-scroll-reveal className="reveal-3d border-t border-[#E5DAC8] pt-10">
              <h2 className="flex items-center gap-2.5 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                <Utensils className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
                <span>{t.packageDetail.diningTitle}</span>
              </h2>
              <ul className="mt-4 space-y-2.5">
                {pkg.foodAndRefreshments.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#221E1A]">
                    <Check className="h-4 w-4 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Itinerary Timeline */}
            {pkg.itinerary && pkg.itinerary.length > 0 && (
              <div data-scroll-reveal className="reveal-3d border-t border-[#E5DAC8] pt-10">
                <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                  {t.packageDetail.itineraryTitle}
                </h2>
                <ol className="mt-5 divide-y divide-[#E5DAC8] rounded-xl border border-[#E5DAC8] bg-white">
                  {pkg.itinerary.map((stop, idx) => (
                    <li
                      key={`${stop.time}-${stop.activity}`}
                      data-scroll-reveal
                      data-reveal-delay={idx * 45}
                      className="reveal-3d flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-6"
                    >
                      <span className="w-40 shrink-0 text-xs font-semibold text-[#B8531E] tabular-nums">
                        {stop.time}
                      </span>
                      <span className="text-sm font-medium text-[#141210]">{stop.activity}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Important Information */}
            {pkg.importantInfo && pkg.importantInfo.length > 0 && (
              <div data-scroll-reveal className="reveal-3d border-t border-[#E5DAC8] pt-10">
                <h2 className="flex items-center gap-2.5 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                  <AlertCircle className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
                  <span>{t.packageDetail.importantInfoTitle}</span>
                </h2>
                <ul className="mt-4 space-y-2.5 rounded-xl border border-[#E5DAC8] bg-[#F2ECE1] p-5">
                  {pkg.importantInfo.map((note) => (
                    <li key={note} className="flex items-start gap-2.5 text-sm text-[#221E1A]">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8531E]"
                        aria-hidden="true"
                      />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Optional Add-Ons */}
            {pkg.addOns.length > 0 && (
              <div className="border-t border-[#E5DAC8] pt-10">
                <h2
                  data-scroll-reveal
                  className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]"
                >
                  {t.packageDetail.addOnsTitle}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {pkg.addOns.map((rawAddon, idx) => {
                    const addon = getLocalizedAddOn(rawAddon, language);
                    return (
                      <div
                        key={addon.id}
                        data-scroll-reveal
                        data-reveal-delay={idx * 65}
                        className="reveal-zoom card-depth-lift rounded-xl border border-[#E5DAC8] bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-sans text-[15px] font-medium text-[#141210]">
                            {addon.name}
                          </h3>
                          <span className="text-xs font-semibold text-[#B8531E] tabular-nums whitespace-nowrap">
                            +AED {addon.priceAed}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#5D554B]">{addon.description}</p>
                        <p className="mt-1 text-[11px] font-medium text-[#5D554B]">
                          {addon.unitLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Package FAQs */}
            {pkg.faqs.length > 0 && (
              <div className="border-t border-[#E5DAC8] pt-10">
                <h2
                  data-scroll-reveal
                  className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210] mb-5"
                >
                  {t.packageDetail.faqTitle}
                </h2>
                <FaqAccordion items={pkg.faqs} />
              </div>
            )}

            {/* Category Navigation Link for Morning Safari */}
            {isMorningSafari && (
              <div className="border-t border-[#E5DAC8] pt-8">
                <p className="text-sm text-[#5D554B]">
                  <Link
                    to="/packages?category=morning"
                    className="font-semibold text-[#B8531E] underline-offset-2 hover:underline"
                  >
                    {t.packagesPage.filterMorning}
                  </Link>{' '}
                  ·{' '}
                  <Link
                    to={`/booking?package=${encodeURIComponent(pkg.slug)}`}
                    className="font-semibold text-[#B8531E] underline-offset-2 hover:underline"
                  >
                    {t.common.bookNow}
                  </Link>
                </p>
              </div>
            )}

            {/* Internal Links Across All Evening Desert Safari Packages & Related Activities */}
            {isEveningSafari && (
              <div data-scroll-reveal className="reveal-3d border-t border-[#E5DAC8] pt-10 space-y-8">
                <div>
                  <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
                    {t.packagesPage.filterEvening}
                  </h2>
                  <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {eveningPackages.map((rawEvPkg) => {
                      const evPkg = getLocalizedPackage(rawEvPkg, language);
                      const evPricing = calculatePackagePricing(rawEvPkg, siteSettings);
                      const isCurrent = evPkg.id === pkg.id;
                      return (
                        <li key={evPkg.id}>
                          <Link
                            to={evPkg.routePath}
                            aria-current={isCurrent ? 'page' : undefined}
                            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs transition-colors ${
                              isCurrent
                                ? 'border-[#B8531E] bg-[#F2ECE1] font-semibold text-[#141210]'
                                : 'border-[#E5DAC8] bg-white text-[#221E1A] hover:border-[#C68B3C]'
                            }`}
                          >
                            <span className="truncate">{evPkg.name}</span>
                            <span className="shrink-0 font-semibold text-[#B8531E] tabular-nums">
                              AED {evPricing.finalPrice.toLocaleString('en-US')}
                              {evPkg.unitDisplayLabel ? ` · ${evPkg.unitDisplayLabel}` : ''}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <h3 className="font-display text-[1.0625rem] sm:text-[1.125rem] font-medium text-[#141210]">
                    {t.sections.experiencesTitle}
                  </h3>
                  <ul className="mt-3 flex flex-wrap gap-2.5">
                    {relatedActivities.map((rawAct) => {
                      const act = getLocalizedPackage(rawAct, language);
                      return (
                        <li key={act.id}>
                          <Link
                            to={act.routePath}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] transition-colors hover:border-[#B8531E] hover:text-[#B8531E]"
                          >
                            <span>{act.name}</span>
                            <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Right Booking Card */}
          <aside className="lg:col-span-5 xl:col-span-4">
            <div
              data-scroll-reveal
              className="reveal-right sticky top-24 rounded-xl border border-[#D2C0A4] bg-white p-6 shadow-sm"
            >
              <div className="border-b border-[#E5DAC8] pb-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                  {t.packageDetail.bookingSidebarEyebrow}
                </span>
                <div className="mt-1 flex items-baseline gap-2.5 tabular-nums">
                  <span className="font-price text-2xl sm:text-[1.7rem] font-semibold text-[#141210]">
                    AED {pricing.finalPrice.toLocaleString('en-US')}
                  </span>
                  {pricing.hasDiscount && (
                    <>
                      <span className="font-price text-sm text-[#5D554B] line-through">
                        {pricing.originalPrice.toLocaleString('en-US')}
                      </span>
                      <span className="rounded-md bg-[#B8531E]/10 px-2 py-0.5 text-xs font-semibold text-[#B8531E]">
                        {pricing.discountPercentage}% {t.common.off}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-[#5D554B]">{rateLabel}</p>
                <p className="mt-1.5 text-xs text-[#5D554B] tabular-nums">
                  {isPrivateOnly
                    ? t.packageDetail.childrenFixedLine
                    : t.packageDetail.childAgeRuleBanner}
                </p>
              </div>

              <form onSubmit={handleReserveSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="pkg-date"
                    className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5D554B]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                    <span>{t.packageDetail.dateLabel}</span>
                  </label>
                  <input
                    id="pkg-date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] tabular-nums"
                  />
                </div>

                <div className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="pkg-adults"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#141210]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                      <span>{t.packageDetail.adultsLabel}</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={t.packageDetail.adultsLabel}
                        onClick={() => setAdults((a) => Math.max(1, a - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#D2C0A4] bg-white hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <input
                        id="pkg-adults"
                        type="number"
                        min={1}
                        max={24}
                        value={adults}
                        onChange={(e) => setAdults(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
                        className="w-12 rounded border border-[#D2C0A4] bg-white py-1 text-center text-sm font-semibold text-[#141210] tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label={t.packageDetail.adultsLabel}
                        onClick={() => setAdults((a) => Math.min(24, a + 1))}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#D2C0A4] bg-white hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Two-Category Guest Policy: Free Children (Ages 1-5) Counted Toward Vehicle Capacity */}
                <div className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#141210]">
                          {t.packageDetail.infantsFreeLabel}
                        </span>
                        <span className="rounded bg-[#116B3C]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#116B3C]">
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
                        aria-label={`${t.packageDetail.infantsFreeLabel} -`}
                        onClick={() => setSmallChildrenCount((c) => Math.max(0, c - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#D2C0A4] bg-white hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-[#141210] tabular-nums">
                        {smallChildrenCount}
                      </span>
                      <button
                        type="button"
                        aria-label={`${t.packageDetail.infantsFreeLabel} +`}
                        onClick={() => setSmallChildrenCount((c) => Math.min(15, c + 1))}
                        className="flex h-8 w-8 items-center justify-center rounded border border-[#D2C0A4] bg-white hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optional Private 4x4 Upgrade Toggle when supported */}
                {!isPrivateOnly && rawPkg.privateVehiclePrice && (
                  <label className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3 cursor-pointer hover:border-[#C68B3C]">
                    <span className="flex items-start gap-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={privateVehicle}
                        onChange={(e) => setPrivateVehicle(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#B8531E]"
                      />
                      <span className="font-semibold text-[#141210]">
                        {t.packageDetail.privateUpgradeToggle}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#B8531E] tabular-nums shrink-0">
                      AED {rawPkg.privateVehiclePrice.toLocaleString('en-US')}
                    </span>
                  </label>
                )}

                {activeOffers.length > 0 && (
                  <div className="rounded-lg border border-[#116B3C]/30 bg-[#116B3C]/10 px-3.5 py-2.5 text-xs text-[#116B3C]">
                    <p className="font-semibold">{activeOffers[0].title}</p>
                    {liveQuote.freeAdults > 0 && (
                      <p className="mt-0.5 tabular-nums">
                        +{liveQuote.freeAdults} {t.packageDetail.freeAdultsAdded}
                      </p>
                    )}
                  </div>
                )}

                {liveQuote.vehiclesCount > 1 && (
                  <div className="flex items-center justify-between rounded-lg border border-[#D2C0A4] bg-[#F2ECE1] px-3.5 py-2 text-xs font-medium text-[#141210] tabular-nums">
                    <span>{t.packageDetail.vehicleCountLabel}</span>
                    <span className="font-semibold">× {liveQuote.vehiclesCount}</span>
                  </div>
                )}

                <div className="flex items-center justify-between rounded-lg bg-[#F2ECE1] px-4 py-3 text-sm tabular-nums">
                  <span className="font-medium text-[#5D554B]">
                    {t.packageDetail.estimatedTotal}
                  </span>
                  <span className="font-price text-lg font-semibold text-[#141210]">
                    AED {estimatedTotal.toLocaleString('en-US')}
                  </span>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B8531E] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#943F13] cursor-pointer"
                >
                  <span>{t.packageDetail.continueBooking}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>

                <a
                  href={whatsappInquiry}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#116B3C] px-5 py-3 text-sm font-semibold text-[#116B3C] transition-colors hover:bg-[#116B3C] hover:text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t.packageDetail.askOnWhatsapp}</span>
                </a>
              </form>
            </div>
          </aside>
        </div>

        {/* Related Packages */}
        <div className="mt-20 border-t border-[#E5DAC8] pt-14 overflow-x-clip">
          <h2 data-scroll-reveal className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
            {t.common.exploreMorePackages}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((rel, idx) => (
              <div
                key={rel.id}
                data-scroll-reveal
                data-reveal-delay={idx * 75}
                className={`${idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'} h-full`}
              >
                <PackageCard pkg={rel} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
