import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Home, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollReveal } from '../utils/scroll-reveal';

export function NotFoundPage() {
  const { language, t } = useLanguage();
  const pageRef = useRef<HTMLDivElement>(null);
  useScrollReveal(pageRef, [language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-32 pb-28 overflow-x-clip">
      <div className="mx-auto max-w-[680px] px-5 sm:px-8 text-center">
        <div className="float-gentle mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#D2C0A4] bg-white text-[#B8531E]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p
          data-scroll-reveal
          className="reveal-3d mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
        >
          {t.notFound.eyebrow}
        </p>
        <h1
          data-scroll-reveal
          data-reveal-delay="60"
          className="reveal-3d mt-3 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]"
        >
          {t.notFound.title}
        </h1>
        <p
          data-scroll-reveal
          data-reveal-delay="120"
          className="reveal-3d mx-auto mt-4 max-w-md text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
        >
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
