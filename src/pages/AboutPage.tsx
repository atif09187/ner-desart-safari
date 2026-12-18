import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Compass, Users } from 'lucide-react';
import { WHY_CHOOSE_US } from '../config/website-config';
import { IMAGE_ASSETS } from '../config/image-config';
import { useLanguage } from '../context/LanguageContext';
import { getLocalizedWhyChooseItem } from '../i18n/package-translations';
import { OptimizedImage } from '../components/OptimizedImage';
import { useScrollReveal } from '../utils/scroll-reveal';

export function AboutPage() {
  const { t, language } = useLanguage();
  const pageRef = useRef<HTMLDivElement>(null);
  useScrollReveal(pageRef, [language]);

  const localizedPillars = [0, 1, 2].map((idx) =>
    getLocalizedWhyChooseItem(WHY_CHOOSE_US[idx], language)
  );
  const localizedStandards = WHY_CHOOSE_US.map((item) =>
    getLocalizedWhyChooseItem(item, language)
  );

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.about}</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div data-scroll-reveal className="reveal-left lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]">
              {t.about.eyebrow}
            </p>
            <h1 className="mt-2 max-w-xl font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210] [text-wrap:balance]">
              {t.about.title}
            </h1>
            <p className="mt-4 max-w-xl text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]">
              {t.about.subtitle}
            </p>

            <div className="mt-6 max-w-xl space-y-3 border-s-2 border-[#C68B3C] ps-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B8531E]">
                {t.about.storyEyebrow}
              </p>
              <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium leading-snug text-[#141210]">
                {t.about.storyTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#5D554B]">{t.about.storyP1}</p>
              <p className="text-sm leading-relaxed text-[#5D554B]">{t.about.storyP2}</p>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/packages"
                className="inline-flex items-center gap-2 rounded-lg bg-[#B8531E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#943F13]"
              >
                <span>{t.sections.viewAllPackages}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D2C0A4] px-6 py-3 text-sm font-semibold text-[#141210] hover:bg-[#F2ECE1]"
              >
                <span>{t.faqPage.contactDeskButton}</span>
              </Link>
            </div>
          </div>

          <div data-scroll-reveal className="reveal-img-right img-reveal lg:col-span-6">
            <div className="img-hover-zoom aspect-[4/3] overflow-hidden rounded-xl bg-[#221E1A] shadow-lg">
              <div data-parallax="12" className="h-full w-full">
                <OptimizedImage
                  src={IMAGE_ASSETS.heroDunes.src}
                  alt={IMAGE_ASSETS.heroDunes.alt}
                  className="h-full w-full object-cover scale-[1.06]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Core Pillars */}
        <div className="mt-20 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 border-y border-[#E5DAC8] py-12">
          <div data-scroll-reveal className="reveal-3d">
            <ShieldCheck className="h-6 w-6 text-[#B8531E]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-[1.125rem] sm:text-[1.25rem] font-medium leading-snug text-[#141210]">
              {localizedPillars[1].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">
              {localizedPillars[1].description}
            </p>
          </div>
          <div data-scroll-reveal data-reveal-delay="80" className="reveal-3d">
            <Compass className="h-6 w-6 text-[#B8531E]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-[1.125rem] sm:text-[1.25rem] font-medium leading-snug text-[#141210]">
              {localizedPillars[0].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">
              {localizedPillars[0].description}
            </p>
          </div>
          <div data-scroll-reveal data-reveal-delay="160" className="reveal-3d md:col-span-2 lg:col-span-1">
            <Users className="h-6 w-6 text-[#B8531E]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-[1.125rem] sm:text-[1.25rem] font-medium leading-snug text-[#141210]">
              {localizedPillars[4]?.title || localizedPillars[2].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">
              {localizedPillars[4]?.description || localizedPillars[2].description}
            </p>
          </div>
        </div>

        {/* Detailed Standards */}
        <div className="mt-16">
          <div className="mb-8 max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.about.fleetEyebrow}
            </p>
            <h2
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-2 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]"
            >
              {t.about.standardsTitle}
            </h2>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-3d mt-2.5 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
            >
              {t.about.fleetSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {localizedStandards.map((item, idx) => (
              <div
                key={item.number}
                data-scroll-reveal
                data-reveal-delay={idx * 70}
                className="reveal-zoom card-depth-lift rounded-xl border border-[#E5DAC8] bg-white p-6"
              >
                <span className="text-xs font-semibold text-[#B8531E] tabular-nums">
                  {item.number}
                </span>
                <h3 className="mt-2 font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Charter CTA */}
        <div
          data-scroll-reveal
          className="reveal-flip mt-16 rounded-2xl border border-[#D2C0A4] bg-[#F2ECE1] p-7 sm:p-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between"
        >
          <div className="max-w-xl">
            <h2 className="font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210]">
              {t.about.ctaTitle}
            </h2>
            <p className="mt-2 text-sm text-[#5D554B]">{t.about.ctaBody}</p>
          </div>
          <Link
            to="/booking"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#141210] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#B8531E] transition-colors"
          >
            <span>{t.nav.bookNow}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
