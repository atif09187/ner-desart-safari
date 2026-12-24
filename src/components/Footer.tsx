import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedPackage } from '../i18n/package-translations';
import { WhatsAppIcon } from './WhatsAppIcon';
import { BrandLogo } from './BrandLogo';
import { useScrollReveal } from '../utils/scroll-reveal';
import { openCookiePreferences } from '../lib/cookie-consent';

export function Footer() {
  const { language, t } = useLanguage();
  const { siteSettings, packages, buildWhatsAppUrl } = useSiteData();
  const footerRef = useRef<HTMLElement>(null);
  useScrollReveal(footerRef, [language]);
  const currentYear = new Date().getFullYear();

  const safariPackages = packages
    .filter((p) => p.category === 'safari')
    .map((p) => getLocalizedPackage(p, language));
  const experiencePackages = packages
    .filter((p) => p.category === 'experience')
    .map((p) => getLocalizedPackage(p, language));

  return (
    <footer ref={footerRef} className="bg-[#141210] text-[#E7DED2] border-t border-white/10">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12 py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div data-scroll-reveal className="reveal-3d lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5 tracking-tight">
              {siteSettings.logoUrl ? (
                <>
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.brandName}
                    className="h-8 w-8 sm:h-9 sm:w-9 rounded-md object-cover"
                  />
                  <span className="font-display text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-white">
                    {siteSettings.brandName}
                  </span>
                </>
              ) : (
                <BrandLogo tone="light" size="md" label={siteSettings.brandName} showFullTitle />
              )}
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#B9AEA0]">
              {t.hero.supporting}
            </p>
            <p className="mt-2.5 text-xs font-medium tracking-wide text-[#E4B36C]">
              {t.footer.heritageNote}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-medium text-[#D2C0A4]">
              {siteSettings.socialLinks.instagram && (
                <a
                  href={siteSettings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              )}
              {siteSettings.socialLinks.facebook && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={siteSettings.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Facebook
                  </a>
                </>
              )}
              {siteSettings.socialLinks.youtube && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={siteSettings.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    YouTube
                  </a>
                </>
              )}
              {siteSettings.socialLinks.tiktok && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={siteSettings.socialLinks.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    TikTok
                  </a>
                </>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div data-scroll-reveal data-reveal-delay="70" className="reveal-3d lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#E4B36C]">
              {t.footer.navigationTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-white transition-colors">
                  {t.nav.packages}
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors">
                  {t.nav.gallery}
                </Link>
              </li>
              <li>
                <Link to="/reviews" className="hover:text-white transition-colors">
                  {t.nav.reviews}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  {t.nav.faq}
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-white transition-colors">
                  {t.nav.support}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          {/* Safari Packages */}
          <div data-scroll-reveal data-reveal-delay="140" className="reveal-3d lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#E4B36C]">
              {t.footer.packagesTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {safariPackages.map((pkg) => (
                <li key={pkg.id}>
                  <Link to={pkg.routePath} className="hover:text-white transition-colors">
                    {pkg.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Activities & Contact */}
          <div data-scroll-reveal data-reveal-delay="210" className="reveal-3d lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#E4B36C]">
              {t.footer.activitiesTitle} &amp; {t.footer.contactTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {experiencePackages.map((exp) => (
                <li key={exp.id}>
                  <Link to={exp.routePath} className="hover:text-white transition-colors">
                    {exp.name}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm text-[#D2C0A4]">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-white transition-colors"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#4AE084]" />
                <span dir="ltr">
                  {t.common.whatsappChat}: {siteSettings.whatsappDisplay}
                </span>
              </a>
              <a
                href={`tel:${siteSettings.phoneNumber}`}
                className="flex items-center gap-2 hover:text-white transition-colors"
              >
                <Phone className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
                <span dir="ltr">{siteSettings.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${siteSettings.businessEmail}`}
                className="flex items-center gap-2 hover:text-white transition-colors break-all"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#E4B36C]" aria-hidden="true" />
                <span>{siteSettings.businessEmail}</span>
              </a>
              <p className="flex items-start gap-2 text-xs text-[#B9AEA0]">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#E4B36C]" aria-hidden="true" />
                <span>{siteSettings.locationLabel}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between text-xs text-[#B9AEA0]">
          <p>
            &copy; {currentYear} {siteSettings.brandName}. {t.footer.rightsReserved}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              {t.footer.privacyPolicy}
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              {t.footer.terms}
            </Link>
            <Link to="/cancellation-policy" className="hover:text-white transition-colors">
              {t.footer.cancellationPolicy}
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {language === 'ar'
                ? 'تفضيلات ملفات الارتباط'
                : language === 'hi'
                ? 'कुकी प्राथमिकताएँ'
                : 'Cookie Preferences'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
