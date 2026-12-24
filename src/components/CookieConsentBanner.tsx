import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode } from '../i18n/translations';
import {
  getCookieConsent,
  setCookieConsent,
  subscribeCookieConsent,
  subscribeCookiePreferencesOpen,
} from '../lib/cookie-consent';
import { isAdminPath } from '../lib/meta-pixel';

interface BannerCopy {
  title: string;
  description: string;
  privacyLinkLabel: string;
  acceptAll: string;
  essentialOnly: string;
  manage: string;
  savePreferences: string;
  necessaryTitle: string;
  necessaryDesc: string;
  necessaryBadge: string;
  marketingTitle: string;
  marketingDesc: string;
  closeLabel: string;
}

const BANNER_COPY: Record<LanguageCode, BannerCopy> = {
  en: {
    title: 'Cookie & Privacy Preferences',
    description:
      'We use essential storage to keep your booking flow working. With your permission, we also enable Meta Pixel to measure ad performance and package interest.',
    privacyLinkLabel: 'Privacy Policy',
    acceptAll: 'Accept All',
    essentialOnly: 'Essential Only',
    manage: 'Preferences',
    savePreferences: 'Save Preferences',
    necessaryTitle: 'Essential Storage',
    necessaryDesc: 'Required for booking selections, language, and session continuity.',
    necessaryBadge: 'Always On',
    marketingTitle: 'Marketing Cookies (Meta Pixel)',
    marketingDesc: 'Helps us understand safari inquiries and improve advertising relevance.',
    closeLabel: 'Close preferences',
  },
  ar: {
    title: 'تفضيلات ملفات تعريف الارتباط والخصوصية',
    description:
      'نستخدم التخزين الأساسي لضمان عمل الحجز بسلاسة. وبموافقتك، نفعّل Meta Pixel لقياس أداء الإعلانات واهتمام الضيوف بالباقات.',
    privacyLinkLabel: 'سياسة الخصوصية',
    acceptAll: 'قبول الكل',
    essentialOnly: 'الأساسية فقط',
    manage: 'التفضيلات',
    savePreferences: 'حفظ التفضيلات',
    necessaryTitle: 'التخزين الأساسي',
    necessaryDesc: 'ضروري لحفظ اختيارات الحجز واللغة واستمرارية الجلسة.',
    necessaryBadge: 'مفعّل دائماً',
    marketingTitle: 'ملفات التسويق (Meta Pixel)',
    marketingDesc: 'تساعدنا على قياس الاستفسارات وتحسين ملاءمة الإعلانات.',
    closeLabel: 'إغلاق التفضيلات',
  },
  hi: {
    title: 'कुकी और गोपनीयता प्राथमिकताएँ',
    description:
      'बुकिंग प्रक्रिया को सुचारू रखने के लिए हम आवश्यक स्टोरेज का उपयोग करते हैं। आपकी अनुमति से हम विज्ञापन प्रदर्शन मापने के लिए Meta Pixel सक्षम करते हैं।',
    privacyLinkLabel: 'गोपनीयता नीति',
    acceptAll: 'सभी स्वीकार करें',
    essentialOnly: 'केवल आवश्यक',
    manage: 'प्राथमिकताएँ',
    savePreferences: 'सहेजें',
    necessaryTitle: 'आवश्यक स्टोरेज',
    necessaryDesc: 'बुकिंग चयन, भाषा और सत्र के लिए आवश्यक।',
    necessaryBadge: 'हमेशा चालू',
    marketingTitle: 'मार्केटिंग कुकीज़ (Meta Pixel)',
    marketingDesc: 'सफारी पूछताछ और विज्ञापन प्रभावशीलता को समझने में मदद करती हैं।',
    closeLabel: 'प्राथमिकताएँ बंद करें',
  },
};

export function CookieConsentBanner() {
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const copy = BANNER_COPY[language] || BANNER_COPY.en;

  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const existing = getCookieConsent();
    if (!existing) {
      setVisible(true);
      setMarketingEnabled(false);
    } else {
      setVisible(false);
      setMarketingEnabled(existing.marketing);
    }

    const unsubscribeConsent = subscribeCookieConsent((state) => {
      if (state) {
        setMarketingEnabled(state.marketing);
        setVisible(false);
        setExpanded(false);
      }
    });

    const unsubscribeOpen = subscribeCookiePreferencesOpen(() => {
      const current = getCookieConsent();
      setMarketingEnabled(current?.marketing === true);
      setExpanded(true);
      setVisible(true);
    });

    return () => {
      unsubscribeConsent();
      unsubscribeOpen();
    };
  }, []);

  if (isAdminPath(pathname) || !visible) {
    return null;
  }

  const handleAcceptAll = () => {
    setCookieConsent(true);
    setVisible(false);
    setExpanded(false);
  };

  const handleEssentialOnly = () => {
    setCookieConsent(false);
    setVisible(false);
    setExpanded(false);
  };

  const handleSavePreferences = () => {
    setCookieConsent(marketingEnabled);
    setVisible(false);
    setExpanded(false);
  };

  const handleDismiss = () => {
    const existing = getCookieConsent();
    if (existing) {
      setVisible(false);
      setExpanded(false);
    } else {
      handleEssentialOnly();
    }
  };

  return (
    <aside
      role="dialog"
      aria-label={copy.title}
      aria-modal="false"
      className="fixed bottom-4 left-4 right-4 z-40 sm:right-auto sm:max-w-[420px] rtl:sm:left-auto rtl:sm:right-4"
    >
      <div className="rounded-xl border border-[#D2C0A4] bg-[#FAF7F2]/98 p-4 text-[#141210] shadow-lg backdrop-blur-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cookie className="h-4 w-4 shrink-0 text-[#B8531E]" aria-hidden="true" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141210]">
              {copy.title}
            </h2>
          </div>
          {getCookieConsent() && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={copy.closeLabel}
              className="rounded p-1 text-[#5D554B] hover:bg-[#EFE7DA] hover:text-[#141210] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#5D554B]">
          {copy.description}{' '}
          <Link to="/privacy-policy" className="font-semibold text-[#B8531E] hover:underline">
            {copy.privacyLinkLabel}
          </Link>
          .
        </p>

        {expanded && (
          <div className="mt-3 space-y-2.5 border-t border-[#E5DAC8] pt-3">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DAC8] bg-white px-3 py-2.5">
              <div>
                <p className="text-xs font-semibold text-[#141210]">{copy.necessaryTitle}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#5D554B]">
                  {copy.necessaryDesc}
                </p>
              </div>
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-[#116B3C]">
                {copy.necessaryBadge}
              </span>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#E5DAC8] bg-white px-3 py-2.5">
              <div>
                <span className="block text-xs font-semibold text-[#141210]">
                  {copy.marketingTitle}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-[#5D554B]">
                  {copy.marketingDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={marketingEnabled}
                onChange={(e) => setMarketingEnabled(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#B8531E] cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAcceptAll}
            className="rounded-lg bg-[#B8531E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#943F13] cursor-pointer"
          >
            {copy.acceptAll}
          </button>
          <button
            type="button"
            onClick={handleEssentialOnly}
            className="rounded-lg border border-[#D2C0A4] bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#F2ECE1] cursor-pointer"
          >
            {copy.essentialOnly}
          </button>
          {expanded ? (
            <button
              type="button"
              onClick={handleSavePreferences}
              className="rounded-lg border border-[#141210] bg-[#141210] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2B2621] cursor-pointer"
            >
              {copy.savePreferences}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="px-2 py-2 text-xs font-semibold text-[#5D554B] underline underline-offset-2 hover:text-[#141210] cursor-pointer"
            >
              {copy.manage}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
