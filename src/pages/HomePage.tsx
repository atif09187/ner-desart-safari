import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { DesertHero3D } from '../components/DesertHero3D';
import { FeaturedOfferBanner } from '../components/FeaturedOfferBanner';
import { TestimonialCarouselSection } from '../components/TestimonialCarouselSection';
import { SpecialOfferCardsSection } from '../components/SpecialOfferCardsSection';
import { LightboxGallery } from '../components/LightboxGallery';
import { FaqAccordion } from '../components/FaqAccordion';
import { OptimizedImage } from '../components/OptimizedImage';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { calculatePackagePricing } from '../config/package-data';
import {
  EXPERIENCE_HIGHLIGHTS,
  HOMEPAGE_CATEGORY_CARDS,
  WHY_CHOOSE_US,
} from '../config/website-config';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import {
  getLocalizedCategoryCard,
  getLocalizedExperienceHighlight,
  getLocalizedGeneralFaqs,
  getLocalizedWhyChooseItem,
} from '../i18n/package-translations';
import { getInteractiveTiltHandlers } from '../utils/tilt3d';
import { useScrollReveal } from '../utils/scroll-reveal';

export function HomePage() {
  const { language, t } = useLanguage();
  const { packages, gallery, faqs, featuredReviews, reviewStats, siteSettings } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);
  const tiltHandlers = getInteractiveTiltHandlers(3.5);
  useScrollReveal(pageRef, [language]);

  const homepageGallery = gallery.slice(0, 7);

  const dynamicCategoryCards = HOMEPAGE_CATEGORY_CARDS.map((rawCat) => {
    const cat = getLocalizedCategoryCard(rawCat, language);
    const matching = packages.filter((pkg) => {
      if (cat.categoryParam === 'morning') return pkg.subCategory === 'Morning Desert Safari';
      if (cat.categoryParam === 'evening') return pkg.subCategory === 'Evening Desert Safari';
      if (cat.categoryParam === 'private') return pkg.subCategory === 'Private Desert Safari';
      return pkg.subCategory === 'Dune Buggy' || pkg.id === 'pkg-evening-buggy-2seater';
    });
    if (matching.length === 0) return cat;
    const priced = matching
      .map((m) => ({ pkg: m, p: calculatePackagePricing(m, siteSettings) }))
      .sort((a, b) => a.p.finalPrice - b.p.finalPrice);
    const lowest = priced[0];
    return {
      ...cat,
      startingPriceAed: lowest.p.finalPrice,
      originalPriceAed: lowest.p.hasDiscount ? lowest.p.originalPrice : undefined,
      packageCountLabel: `${matching.length} ${t.common.packagesCount}`,
    };
  });

  const localizedFaqs = getLocalizedGeneralFaqs(faqs, language);

  return (
    <div ref={pageRef} className="overflow-x-clip">
      {/* A. Hero Backdrop */}
      <DesertHero3D />

      {/* A2. Featured Offer Banner directly below hero (only when active in Dubai time) */}
      <FeaturedOfferBanner />

      {/* A3. Admin-managed Testimonial Carousel */}
      <TestimonialCarouselSection />

      {/* C. Safari Categories Showcase (4 Representative Categories) */}
      <section className="py-18 sm:py-22 bg-[#FAF7F2]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p
                data-scroll-reveal
                className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
              >
                {t.sections.featuredPackagesEyebrow}
              </p>
              <h2
                data-scroll-reveal
                data-reveal-delay="60"
                className="reveal-3d mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
              >
                {t.sections.featuredPackagesTitle}
              </h2>
              <p
                data-scroll-reveal
                data-reveal-delay="120"
                className="reveal-3d mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
              >
                {t.packagesPage.subtitle}
              </p>
            </div>

            <Link
              to="/packages"
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-right inline-flex items-center gap-2 text-sm font-semibold text-[#B8531E] hover:text-[#943F13] whitespace-nowrap shrink-0"
            >
              <span>{t.sections.viewAllPackages}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {dynamicCategoryCards.map((cat, idx) => (
              <div
                key={cat.id}
                data-scroll-reveal
                data-reveal-delay={(idx % 4) * 70}
                className={`${idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'} h-full`}
              >
                <article
                  {...tiltHandlers}
                  className="card-3d-interactive group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5DAC8] bg-white shadow-xs hover:border-[#C68B3C]"
                >
                  <Link
                    to={cat.routePath}
                    className="img-reveal relative block aspect-[16/9] sm:aspect-[4/3] w-full overflow-hidden bg-[#221E1A]"
                  >
                    <OptimizedImage
                      src={cat.image}
                      alt={cat.alt}
                      loading="lazy"
                      decoding="async"
                      data-parallax="10"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/55 via-transparent to-transparent"
                    />
                    <span className="absolute top-3 end-3 rounded-md bg-[#141210]/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#E4B36C] tabular-nums">
                      {cat.packageCountLabel}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#5D554B]">
                      <Clock className="h-3.5 w-3.5 text-[#B8531E] shrink-0" aria-hidden="true" />
                      <span>{cat.timingSummary}</span>
                    </div>

                    <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8531E]">
                      {cat.eyebrow}
                    </p>

                    <h3 className="mt-1 font-display text-[1.0625rem] sm:text-[1.125rem] font-medium tracking-tight leading-snug text-[#141210]">
                      <Link to={cat.routePath} className="hover:text-[#B8531E] transition-colors">
                        {cat.title}
                      </Link>
                    </h3>

                    <p className="mt-2 text-[14px] leading-relaxed text-[#5D554B]">{cat.description}</p>

                    <ul className="mt-4 flex-1 space-y-1.5 border-t border-[#E5DAC8]/70 pt-3.5">
                      {cat.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs text-[#221E1A]">
                          <Check className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#116B3C]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 border-t border-[#E5DAC8] pt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="block text-[11px] font-medium uppercase tracking-wider text-[#5D554B]">
                            {t.common.startingFrom}
                          </span>
                          <div className="mt-0.5 flex items-baseline gap-2 font-price">
                            <span className="text-xl font-semibold text-[#141210]">
                              AED {cat.startingPriceAed.toLocaleString('en-US')}
                            </span>
                          {cat.originalPriceAed && (
                            <span className="text-sm text-[#5D554B] line-through">
                              {cat.originalPriceAed.toLocaleString('en-US')}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#5D554B]">{cat.unitLabel}</span>
                    </div>

                      <Link
                        to={cat.routePath}
                        className="btn-tactile mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#B8531E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] min-h-[42px]"
                      >
                        <span>{cat.exploreLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Link
              to="/packages"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#141210] bg-white px-6 py-3.5 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#141210] hover:text-white min-h-[46px]"
            >
              <span>{t.common.exploreMorePackages}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* D. Desert Experiences (8 Dedicated Activities) */}
      <section className="border-y border-[#E5DAC8] bg-[#F2ECE1] py-18 sm:py-22">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-left text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.sections.experiencesEyebrow}
            </p>
            <h2
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-left mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
            >
              {t.sections.experiencesTitle}
            </h2>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-left mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
            >
              {t.hero.supporting}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EXPERIENCE_HIGHLIGHTS.map((rawExp, idx) => {
              const exp = getLocalizedExperienceHighlight(rawExp, language);
              return (
                <div
                  key={exp.id}
                  data-scroll-reveal
                  data-reveal-delay={(idx % 4) * 65}
                  className={`${idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'} h-full`}
                >
                  <Link
                    to={exp.routePath}
                    {...tiltHandlers}
                    className="card-3d-interactive group flex h-full flex-col overflow-hidden rounded-xl border border-[#D2C0A4] bg-white shadow-xs hover:border-[#B8531E]"
                  >
                    <div className="img-reveal aspect-[4/3] w-full overflow-hidden bg-[#221E1A]">
                      <OptimizedImage
                        src={exp.image}
                        alt={exp.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <span className="text-xs font-semibold text-[#B8531E] tabular-nums">
                        {exp.indexLabel}.
                      </span>
                      <h3 className="mt-1 font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210] group-hover:text-[#B8531E] transition-colors">
                        {exp.title}
                      </h3>
                      <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[#5D554B]">
                        {exp.description}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#141210] group-hover:text-[#B8531E]">
                        <span>{t.common.readMore}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Why Choose Us */}
      <section className="py-18 sm:py-22 bg-[#FAF7F2]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4 max-w-md">
              <p
                data-scroll-reveal
                className="reveal-left text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
              >
                {t.sections.whyChooseEyebrow}
              </p>
              <h2
                data-scroll-reveal
                data-reveal-delay="60"
                className="reveal-left mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
              >
                {t.sections.whyChooseTitle}
              </h2>
              <p
                data-scroll-reveal
                data-reveal-delay="120"
                className="reveal-left mt-3 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
              >
                {t.about.subtitle}
              </p>
              <Link
                to="/about"
                data-scroll-reveal
                data-reveal-delay="160"
                className="reveal-left mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8531E] hover:text-[#943F13]"
              >
                <span>{t.sections.whyChooseCta}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2">
              {WHY_CHOOSE_US.map((rawItem, idx) => {
                const item = getLocalizedWhyChooseItem(rawItem, language);
                return (
                  <div
                    key={item.number}
                    data-scroll-reveal
                    data-reveal-delay={idx * 70}
                    className="reveal-3d border-t border-[#D2C0A4] pt-5"
                  >
                    <span className="text-xs font-semibold text-[#B8531E] tabular-nums">
                      {item.number}
                    </span>
                    <h3 className="mt-1.5 font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#5D554B]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* F. Desert Gallery */}
      <section className="border-t border-[#E5DAC8] bg-[#FAF7F2] py-18 sm:py-22">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p
                data-scroll-reveal
                className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
              >
                {t.sections.galleryEyebrow}
              </p>
              <h2
                data-scroll-reveal
                data-reveal-delay="60"
                className="reveal-3d mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210]"
              >
                {t.sections.galleryTitle}
              </h2>
              <p
                data-scroll-reveal
                data-reveal-delay="120"
                className="reveal-3d mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
              >
                {t.galleryPage.subtitle}
              </p>
            </div>
            <Link
              to="/gallery"
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-right inline-flex items-center gap-2 text-sm font-semibold text-[#B8531E] hover:text-[#943F13] whitespace-nowrap shrink-0"
            >
              <span>{t.sections.viewFullGallery}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <LightboxGallery items={homepageGallery} editorialLayout mobileLimit={4} />

          <div className="mt-8 flex justify-center">
            <Link
              to="/gallery"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#141210] bg-white px-6 py-3 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#141210] hover:text-white min-h-[44px]"
            >
              <span>
                {t.sections.viewAllPhotos} ({gallery.length})
              </span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* G. Customer Reviews & Ratings (Google Reviews Style) */}
      <section className="border-t border-[#E5DAC8] py-14 sm:py-16 bg-[#FAF7F2]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <CustomerReviewsSection
            reviews={featuredReviews}
            stats={reviewStats}
            eyebrow={t.sections.reviewsEyebrow}
            title={t.sections.reviewsTitle}
            previewLimit={5}
            compactFeatured
            showViewAllLink
            showWriteReviewCta
          />
        </div>
      </section>

      {/* I. Dynamic Special Offers Grid (Real-time synced, auto-hides expired/inactive) */}
      <SpecialOfferCardsSection />

      {/* J. FAQ */}
      <section className="border-t border-[#E5DAC8] py-18 sm:py-22 bg-[#FAF7F2]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 max-w-md">
              <p
                data-scroll-reveal
                className="reveal-left text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
              >
                {t.sections.faqEyebrow}
              </p>
              <h2
                data-scroll-reveal
                data-reveal-delay="60"
                className="reveal-left mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
              >
                {t.sections.faqTitle}
              </h2>
              <p
                data-scroll-reveal
                data-reveal-delay="120"
                className="reveal-left mt-3 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
              >
                {t.faqPage.subtitle}
              </p>
              <Link
                to="/faq"
                data-scroll-reveal
                data-reveal-delay="160"
                className="reveal-left mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8531E] hover:text-[#943F13]"
              >
                <span>{t.sections.viewAllFaq}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <FaqAccordion items={localizedFaqs} />
            </div>
          </div>
        </div>
      </section>

      {/* K. Final Booking CTA */}
      <section className="bg-[#1D1916] py-18 text-white border-t border-white/10">
        <div
          data-scroll-reveal
          className="reveal-zoom mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"
        >
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E4B36C]">
              {t.sections.finalCtaEyebrow}
            </p>
            <h2 className="mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-white [text-wrap:balance]">
              {t.sections.finalCtaTitle}
            </h2>
            <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#D2C0A4]">
              {t.sections.finalCtaBody}
            </p>
          </div>
          <Link
            to="/booking"
            className="btn-tactile inline-flex items-center gap-2.5 rounded-lg bg-[#B8531E] px-7 py-4 text-sm font-semibold text-white hover:-translate-y-0.5 hover:bg-[#943F13] whitespace-nowrap shrink-0"
          >
            <span>{t.sections.finalCtaButton}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
