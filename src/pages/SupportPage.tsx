import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Headset,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { LiveSupportChat } from '../components/LiveSupportChat';
import { useScrollReveal } from '../utils/scroll-reveal';

export function SupportPage() {
  const { t, language } = useLanguage();
  const { siteSettings, buildWhatsAppUrl } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);

  const supportWhatsAppHref = buildWhatsAppUrl();

  useScrollReveal(pageRef, [language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 min-h-screen overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
            <Link to="/" className="hover:text-[#141210]">
              {t.nav.home}
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-[#141210]">{t.nav.support}</span>
          </nav>

          <Link
            to="/packages"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8531E] hover:text-[#943F13]"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.packageDetail.backToPackages}</span>
          </Link>
        </div>

        {/* Page Title */}
        <div className="mt-6 max-w-xl">
          <p
            data-scroll-reveal
            className="reveal-3d inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
          >
            <Headset className="h-4 w-4" aria-hidden="true" />
            <span>{t.supportPage.eyebrow}</span>
          </p>
          <h1
            data-scroll-reveal
            data-reveal-delay="60"
            className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210] [text-wrap:balance]"
          >
            {t.supportPage.title}
          </h1>
          <p
            data-scroll-reveal
            data-reveal-delay="120"
            className="reveal-3d mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
          >
            {t.supportPage.subtitle}
          </p>
        </div>

        {/* Main Support Layout */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Real-Time Live Support Chat */}
          <section
            aria-label={t.nav.support}
            data-scroll-reveal
            className="reveal-left lg:col-span-8"
          >
            <LiveSupportChat variant="page" />
          </section>

          {/* Right: Direct WhatsApp & Support Contact Details */}
          <aside data-scroll-reveal data-reveal-delay="80" className="reveal-right lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-[#116B3C]/25 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#116B3C] text-white shadow-sm">
                  <WhatsAppIcon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-[1.125rem] sm:text-[1.25rem] font-medium text-[#141210]">
                    {t.contactPage.whatsappDeskLabel}
                  </h2>
                  <p className="text-xs text-[#5D554B] tabular-nums">{siteSettings.whatsappDisplay}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#5D554B]">
                {t.supportPage.directDeskBanner}
              </p>
              <a
                href={supportWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#116B3C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0C502C]"
              >
                <WhatsAppIcon className="h-5 w-5" />
                <span>{t.floatingWhatsapp.greetingCta}</span>
              </a>
            </div>

            <div className="rounded-2xl border border-[#E5DAC8] bg-white p-6 space-y-4">
              <h3 className="font-display text-[1.0625rem] sm:text-[1.125rem] font-medium text-[#141210]">
                {t.contactPage.directChannelsTitle}
              </h3>
              <div className="space-y-3 text-sm">
                <a
                  href={`tel:${siteSettings.phoneNumber}`}
                  className="flex items-center gap-3 text-[#221E1A] hover:text-[#B8531E] tabular-nums"
                >
                  <Phone className="h-4 w-4 text-[#B8531E] shrink-0" aria-hidden="true" />
                  <span>{siteSettings.phoneDisplay}</span>
                </a>
                <a
                  href={`mailto:${siteSettings.businessEmail}`}
                  className="flex items-center gap-3 text-[#221E1A] hover:text-[#B8531E] break-all"
                >
                  <Mail className="h-4 w-4 text-[#B8531E] shrink-0" aria-hidden="true" />
                  <span>{siteSettings.businessEmail}</span>
                </a>
                <div className="flex items-start gap-3 text-[#5D554B]">
                  <Clock className="h-4 w-4 text-[#B8531E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{siteSettings.operatingHours}</span>
                </div>
                <div className="flex items-start gap-3 text-[#5D554B]">
                  <MapPin className="h-4 w-4 text-[#B8531E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{siteSettings.locationLabel}</span>
                </div>
              </div>

              <div className="border-t border-[#E5DAC8] pt-4 flex flex-wrap gap-2">
                <Link
                  to="/faq"
                  className="rounded-lg border border-[#D2C0A4] px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1]"
                >
                  {t.nav.faq}
                </Link>
                <Link
                  to="/cancellation-policy"
                  className="rounded-lg border border-[#D2C0A4] px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1]"
                >
                  {t.footer.cancellationPolicy}
                </Link>
                <Link
                  to="/booking"
                  className="rounded-lg bg-[#141210] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B8531E]"
                >
                  {t.nav.bookNow}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
