import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Home, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="bg-[#FAF7F2] pt-32 pb-28">
      <div className="mx-auto max-w-[760px] px-5 sm:px-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#D2C0A4] bg-white text-[#B8531E]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#B8531E]">
          {t.notFound.eyebrow}
        </p>
        <h1 className="mt-3 font-display text-3xl sm:text-[2.45rem] font-semibold tracking-tight text-[#141210]">
          {t.notFound.title}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#5D554B]">
          {t.notFound.body}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#B8531E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#943F13]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t.notFound.homeButton}</span>
          </Link>
          <Link
            to="/packages"
            className="inline-flex items-center gap-2 rounded-lg border border-[#D2C0A4] bg-white px-5 py-3 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#F2ECE1]"
          >
            <Search className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
            <span>{t.notFound.packagesButton}</span>
          </Link>
          <Link
            to="/booking"
            className="inline-flex items-center gap-2 rounded-lg border border-[#116B3C] px-5 py-3 text-sm font-semibold text-[#116B3C] transition-colors hover:bg-[#116B3C] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.faqPage.openBookingButton}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
