import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedGeneralFaqs, getLocalizedPackage } from '../i18n/package-translations';
import { FaqAccordion } from '../components/FaqAccordion';
import { useScrollReveal } from '../utils/scroll-reveal';

export function FaqPage() {
  const { t, language } = useLanguage();
  const { faqs, packages } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);

  const localizedGeneralFaqs = getLocalizedGeneralFaqs(faqs, language);

  const packageFaqs = packages.flatMap((pkg) => {
    const localizedPkg = getLocalizedPackage(pkg, language);
    return pkg.faqs.map((f) => ({
      question: `${localizedPkg.name}: ${f.question}`,
      answer: f.answer,
    }));
  });

  useScrollReveal(pageRef, [localizedGeneralFaqs.length, packageFaqs.length, language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 overflow-x-clip">
      <div className="mx-auto max-w-[880px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.faq}</span>
        </nav>

        <div className="mt-6 max-w-xl">
          <p
            data-scroll-reveal
            className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
          >
            {t.faqPage.eyebrow}
          </p>
          <h1
            data-scroll-reveal
            data-reveal-delay="60"
            className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]"
          >
            {t.faqPage.title}
          </h1>
          <p
            data-scroll-reveal
            data-reveal-delay="120"
            className="reveal-3d mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
          >
            {t.faqPage.subtitle}
          </p>
        </div>

        <section className="mt-12 max-w-[760px]">
          <h2
            data-scroll-reveal
            className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210] mb-5"
          >
            {t.sections.faqTitle}
          </h2>
          <FaqAccordion items={localizedGeneralFaqs} />
        </section>

        <section className="mt-14 max-w-[760px]">
          <h2
            data-scroll-reveal
            className="reveal-3d font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium leading-[1.2] text-[#141210] mb-5"
          >
            {t.packageDetail.faqTitle}
          </h2>
          <FaqAccordion items={packageFaqs} />
        </section>

        <section
          data-scroll-reveal
          className="reveal-flip mt-16 max-w-[760px] rounded-2xl border border-[#D2C0A4] bg-[#F2ECE1] p-7 sm:p-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="max-w-lg">
            <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium leading-snug text-[#141210]">
              {t.faqPage.stillHaveQuestionsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#5D554B]">{t.faqPage.stillHaveQuestionsBody}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg border border-[#141210] bg-white px-5 py-3 text-xs font-semibold text-[#141210] hover:bg-[#141210] hover:text-white"
            >
              <span>{t.faqPage.contactDeskButton}</span>
            </Link>
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B8531E] px-5 py-3 text-xs font-semibold text-white hover:bg-[#943F13]"
            >
              <span>{t.faqPage.openBookingButton}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
