import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Clock, Copy, Globe, Menu, Sparkles, Tag, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { LanguageCode, SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useDubaiCountdown } from '../hooks/useDubaiCountdown';
import { isOfferCurrentlyLiveInDubai } from '../utils/pricing-engine';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const { pathname, search } = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const { siteSettings, dynamicOffers, visitorExpiries, getOfferExpiryIso, trackOfferEvent } =
    useSiteData();
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.sessionStorage.getItem('ddst_dismissed_announcements');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const langContainerRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === '/';
  const isAdminRoute = pathname.startsWith('/admin');

  const activeAnnouncementOffer = useMemo(() => {
    if (isAdminRoute) return null;
    const candidates = dynamicOffers
      .filter(
        (o) =>
          o.displayPositions.includes('announcement_bar') &&
          !dismissedIds.includes(o.id) &&
          isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
      )
      .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
    return candidates[0] || null;
  }, [dynamicOffers, dismissedIds, isAdminRoute, visitorExpiries]);

  const announcementTargetIso = getOfferExpiryIso(activeAnnouncementOffer);
  const countdown = useDubaiCountdown(announcementTargetIso);
  const showAnnouncement = Boolean(
    activeAnnouncementOffer && (!announcementTargetIso || countdown !== null)
  );

  const dismissAnnouncement = (offerId: string) => {
    setDismissedIds((prev) => {
      const next = Array.from(new Set([...prev, offerId]));
      try {
        window.sessionStorage.setItem('ddst_dismissed_announcements', JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  useEffect(() => {
    setMobileOpen(false);
    setLangMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, y / docHeight) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Outside click and Escape key handling for language dropdown & mobile drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        langMenuOpen &&
        langContainerRef.current &&
        !langContainerRef.current.contains(e.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [langMenuOpen]);

  // Body scroll-lock while mobile drawer is expanded
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/packages', label: t.nav.packages },
    { to: '/packages?category=experience', label: t.nav.experiences },
    { to: '/gallery', label: t.nav.gallery },
    { to: '/reviews', label: t.nav.reviews },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ];

  const solidHeader = scrolled || !isHome || mobileOpen || isAdminRoute;

  const announcementDiscountTag = activeAnnouncementOffer
    ? activeAnnouncementOffer.discountType === 'percentage'
      ? `${activeAnnouncementOffer.discountValue}% ${t.common.off}`
      : activeAnnouncementOffer.discountType === 'fixed_amount'
      ? `AED ${activeAnnouncementOffer.discountValue} ${t.common.off}`
      : activeAnnouncementOffer.badge
    : '';

  const announcementBookingUrl = activeAnnouncementOffer
    ? activeAnnouncementOffer.ctaUrl ||
      `/booking?package=${encodeURIComponent(
        activeAnnouncementOffer.packageSlug.replace(/^\//, '') || 'evening-safari'
      )}&offer=${encodeURIComponent(activeAnnouncementOffer.id)}${
        activeAnnouncementOffer.couponCode
          ? `&coupon=${encodeURIComponent(activeAnnouncementOffer.couponCode)}`
          : ''
      }`
    : '/packages';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
        solidHeader
          ? 'bg-[#FAF7F2]/95 text-[#141210] border-b border-[#E5DAC8] backdrop-blur-xs'
          : 'bg-[#141210]/45 text-white border-b border-white/10 backdrop-blur-[2px]'
      }`}
    >
      {activeAnnouncementOffer ? (
        <div
          role="region"
          aria-label={activeAnnouncementOffer.title}
          className="relative overflow-hidden bg-gradient-to-r from-[#1D1916] via-[#2B2018] to-[#1D1916] border-b border-[#C68B3C]/35 px-3 py-2 text-xs text-white"
        >
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pe-8">
            <span className="inline-flex items-center gap-1 rounded bg-[#B8531E] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{announcementDiscountTag || activeAnnouncementOffer.badge}</span>
            </span>

            <span className="font-medium text-[#FAF7F2] text-center">
              {activeAnnouncementOffer.title}
            </span>

            {countdown && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-[#E4B36C] tabular-nums">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  {countdown.days > 0 ? `${countdown.days}${t.offersSystem.daysShort} ` : ''}
                  {String(countdown.hours).padStart(2, '0')}{t.offersSystem.hoursShort}:
                  {String(countdown.minutes).padStart(2, '0')}{t.offersSystem.minsShort}:
                  {String(countdown.seconds).padStart(2, '0')}{t.offersSystem.secsShort}
                </span>
              </span>
            )}

            {activeAnnouncementOffer.couponCode && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(activeAnnouncementOffer.couponCode || '');
                    setCopiedCode(true);
                    window.setTimeout(() => setCopiedCode(false), 2000);
                  } catch {
                    // ignore clipboard fallback
                  }
                }}
                className="inline-flex items-center gap-1 rounded border border-[#C68B3C]/60 bg-[#FAF7F2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#E4B36C] hover:bg-[#FAF7F2]/20 cursor-pointer"
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span>
                  {copiedCode
                    ? t.offersSystem.announcementCopied
                    : `${t.offersSystem.announcementCopyCode}: ${activeAnnouncementOffer.couponCode}`}
                </span>
                {copiedCode ? (
                  <Check className="h-3 w-3 text-[#4AE084]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3 opacity-80" aria-hidden="true" />
                )}
              </button>
            )}

            <Link
              to={announcementBookingUrl}
              onClick={() =>
                trackOfferEvent(
                  activeAnnouncementOffer.id,
                  'click',
                  'announcement_bar',
                  activeAnnouncementOffer.packageId
                )
              }
              className="inline-flex items-center gap-1 font-semibold text-[#E4B36C] hover:text-white underline-offset-4 hover:underline"
            >
              <span>{activeAnnouncementOffer.ctaLabel || t.offersSystem.announcementCta}</span>
              <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => dismissAnnouncement(activeAnnouncementOffer.id)}
            aria-label={t.offersSystem.dismissAnnouncement}
            className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        siteSettings.announcementEnabled &&
        siteSettings.announcementText && (
          <div className="bg-[#B8531E] px-4 py-1.5 text-center text-xs font-medium text-white">
            <Link to={siteSettings.announcementLink || '/packages'} className="hover:underline">
              {siteSettings.announcementText}
            </Link>
          </div>
        )
      )}

      <div className="mx-auto flex h-16 md:h-[72px] max-w-[1320px] items-center justify-between gap-4 sm:gap-6 px-4 sm:px-8 lg:px-12">
        {/* Zone 1: Brand logo/wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          {siteSettings.logoUrl ? (
            <>
              <img
                src={siteSettings.logoUrl}
                alt={siteSettings.brandName}
                className="h-7 w-7 sm:h-8 sm:w-8 rounded-md object-cover"
              />
              <span className="font-display text-[15px] sm:text-[17px] font-semibold tracking-[-0.02em] leading-none">
                {siteSettings.brandName === 'Dubai Desert Safari Tours'
                  ? 'Dubai Desert Safari'
                  : siteSettings.brandName}
              </span>
            </>
          ) : (
            <BrandLogo
              tone={solidHeader ? 'dark' : 'light'}
              size="sm"
              label={
                siteSettings.brandName === 'Dubai Desert Safari Tours'
                  ? 'Dubai Desert Safari'
                  : siteSettings.brandName
              }
            />
          )}
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isExperienceRoute = ['/quad-biking', '/dune-buggy', '/camel-riding', '/sandboarding'].includes(
              pathname
            );
            const active =
              item.to === '/'
                ? pathname === '/'
                : item.to === '/packages?category=experience'
                ? (pathname === '/packages' && search === '?category=experience') || isExperienceRoute
                : item.to === '/packages'
                ? pathname === '/packages' && search !== '?category=experience'
                : pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`nav-link-underline whitespace-nowrap shrink-0 transition-opacity ${
                  active ? 'opacity-100 font-semibold' : 'opacity-85 hover:opacity-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Language Selector + Primary Book Now CTA + Mobile Drawer Trigger */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="relative" ref={langContainerRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-haspopup="menu"
              aria-label={t.nav.chooseLanguage}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                solidHeader
                  ? 'border border-[#D2C0A4] text-[#141210] hover:bg-[#F2ECE1]'
                  : 'border border-white/25 text-white hover:bg-white/10'
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{SUPPORTED_LANGUAGES.find((l) => l.code === language)?.nativeLabel}</span>
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label={t.nav.chooseLanguage}
                className="absolute end-0 mt-2 w-40 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-1 text-[#141210] shadow-lg z-50"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setLanguage(lang.code as LanguageCode);
                      setLangMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      language === lang.code
                        ? 'bg-[#B8531E] text-white'
                        : 'text-[#141210] hover:bg-[#F2ECE1]'
                    }`}
                  >
                    <span>{lang.label}</span>
                    <span>{lang.nativeLabel}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/booking"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#943F13] whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {t.nav.bookNow}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.menuClose : t.nav.menuOpen}
            className={`inline-flex lg:hidden items-center justify-center rounded-lg p-2 min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              solidHeader ? 'text-[#141210] hover:bg-[#F2ECE1]' : 'text-white hover:bg-white/15'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Subtle Scroll Progress Indicator */}
      <div aria-hidden="true" className="h-[2px] w-full bg-transparent overflow-hidden">
        <div
          className="scroll-progress-bar h-full bg-[#B8531E]"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[#E5DAC8] bg-[#FAF7F2] text-[#141210] px-5 py-6 shadow-xl">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isExperienceRoute = ['/quad-biking', '/dune-buggy', '/camel-riding', '/sandboarding'].includes(
                pathname
              );
              const mobileActive =
                item.to === '/'
                  ? pathname === '/'
                  : item.to === '/packages?category=experience'
                  ? (pathname === '/packages' && search === '?category=experience') || isExperienceRoute
                  : item.to === '/packages'
                  ? pathname === '/packages' && search !== '?category=experience'
                  : pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-3 text-base font-medium transition-colors ${
                    mobileActive
                      ? 'bg-[#F2ECE1] text-[#B8531E] font-semibold'
                      : 'text-[#141210] hover:bg-[#F2ECE1]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/faq"
              onClick={() => setMobileOpen(false)}
              className={`rounded-lg px-3 py-3 text-base font-medium transition-colors ${
                pathname === '/faq'
                  ? 'bg-[#F2ECE1] text-[#B8531E] font-semibold'
                  : 'text-[#141210] hover:bg-[#F2ECE1]'
              }`}
            >
              {t.nav.faq}
            </Link>
            <Link
              to="/support"
              onClick={() => setMobileOpen(false)}
              className={`rounded-lg px-3 py-3 text-base font-medium transition-colors ${
                pathname === '/support'
                  ? 'bg-[#F2ECE1] text-[#B8531E] font-semibold'
                  : 'text-[#141210] hover:bg-[#F2ECE1]'
              }`}
            >
              {t.nav.support}
            </Link>
          </nav>

          <div className="mt-5 pt-5 border-t border-[#E5DAC8] flex flex-col gap-3 safe-bottom">
            <Link
              to="/booking"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center rounded-lg bg-[#B8531E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#943F13]"
            >
              {t.nav.bookNow}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
