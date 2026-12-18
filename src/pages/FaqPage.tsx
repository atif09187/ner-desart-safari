import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedGeneralFaqs, getLocalizedPackage } from '../i18n/package-translations';
import { FaqAccordion } from '../components/FaqAccordion';

export function FaqPage() {
  const { t, language } = useLanguage();
  const { faqs, packages } = useSiteData();

  const localizedGeneralFaqs = getLocalizedGeneralFaqs(faqs, language);

  const packageFaqs = packages.flatMap((pkg) => {
    const localizedPkg = getLocalizedPackage(pkg, language);
    return pkg.faqs.map((f) => ({
      question: `${localizedPkg.name}: ${f.question}`,
      answer: f.answer,
    }));
  });

  return (
    <div className="bg-[#FAF7F2] pt-28 pb-24">
      <div className="mx-auto max-w-[1000px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.faq}</span>
        </nav>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B8531E]">
            {t.faqPage.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-[2.45rem] font-semibold tracking-tight text-[#141210]">
            {t.faqPage.title}
          </h1>
          <p className="mt-3 text-base text-[#5D554B]">{t.faqPage.subtitle}</p>
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-[#141210] mb-4">
            {t.sections.faqTitle}
          </h2>
          <FaqAccordion items={localizedGeneralFaqs} />
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#141210] mb-4">
            {t.packageDetail.faqTitle}
          </h2>
          <FaqAccordion items={packageFaqs} />
        </section>

        <section className="mt-16 rounded-2xl border border-[#D2C0A4] bg-[#F2ECE1] p-7 sm:p-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-lg">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#141210]">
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
