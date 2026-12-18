import { useEffect, useState } from 'react';
import { Headset, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { WhatsAppIcon } from './WhatsAppIcon';
import { LiveSupportChat } from './LiveSupportChat';

interface WhatsAppFloatProps {
  customMessage?: string;
}

const POPUP_DISMISSED_KEY = 'ddst_wa_popup_dismissed_v1';

function readDismissedFlag(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.sessionStorage.getItem(POPUP_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissedFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(POPUP_DISMISSED_KEY, '1');
  } catch {
    // Ignore private-mode storage errors
  }
}

export function WhatsAppFloat({ customMessage }: WhatsAppFloatProps) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const { buildWhatsAppUrl, siteSettings } = useSiteData();

  const [popupOpen, setPopupOpen] = useState(false);
  const [supportChatOpen, setSupportChatOpen] = useState(false);

  const href = buildWhatsAppUrl(customMessage);
  const isSupportPage = pathname === '/support';
  const isBookingOrAdmin =
    pathname.startsWith('/booking') || pathname.startsWith('/admin');

  // Only show gentle auto-prompt on larger viewports where it occupies <= 10% of the screen
  useEffect(() => {
    if (typeof window === 'undefined' || isBookingOrAdmin || isSupportPage) return;
    if (window.innerWidth < 640 || readDismissedFlag()) return;
    const timer = window.setTimeout(() => {
      if (window.innerWidth >= 640 && !readDismissedFlag()) {
        setPopupOpen(true);
      }
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [isBookingOrAdmin, isSupportPage]);

  useEffect(() => {
    if (isSupportPage || isBookingOrAdmin) {
      setSupportChatOpen(false);
    }
  }, [isSupportPage, isBookingOrAdmin]);

  if (isBookingOrAdmin) {
    return null;
  }

  const handleDismiss = () => {
    writeDismissedFlag();
    setPopupOpen(false);
  };

  const handleToggleSupportChat = () => {
    setPopupOpen(false);
    writeDismissedFlag();
    setSupportChatOpen((prev) => !prev);
  };

  return (
    <div
      aria-label={t.floatingWhatsapp.buttonLabel}
      className="fixed bottom-4 end-4 sm:bottom-6 sm:end-6 z-40 flex flex-col items-end gap-2.5 max-w-[calc(100vw-2rem)]"
    >
      {/* Compact Live Support Chat Drawer */}
      {supportChatOpen && !isSupportPage && (
        <div role="dialog" aria-label={t.nav.support} className="mb-1">
          <LiveSupportChat variant="compact" onClose={() => setSupportChatOpen(false)} />
        </div>
      )}

      {/* Non-intrusive Welcome Prompt (Desktop/Tablet only unless opened) */}
      {popupOpen && !supportChatOpen && (
        <aside
          role="region"
          aria-label={t.floatingWhatsapp.badgeLabel}
          className="w-[min(17.5rem,calc(100vw-2rem))] rounded-2xl border border-[#D2C0A4] bg-[#FAF7F2] p-3.5 text-[#141210] shadow-[0_14px_34px_rgba(20,18,16,0.16)]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#116B3C] text-white">
                <WhatsAppIcon className="h-4 w-4" />
              </span>
              <p className="text-xs font-semibold tracking-tight text-[#141210] truncate">
                {t.floatingWhatsapp.greetingTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t.floatingWhatsapp.dismissLabel}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#5D554B] transition-colors hover:bg-[#E5DAC8]/60 hover:text-[#141210] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[#5D554B]">
            {t.floatingWhatsapp.greetingSubtitle}
          </p>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={writeDismissedFlag}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#116B3C] px-3 py-2 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#0C502C] whitespace-nowrap min-h-[38px]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span>{t.floatingWhatsapp.greetingCta}</span>
            </a>
          </div>
          <p className="mt-1.5 text-[10px] text-[#5D554B] tabular-nums">
            {siteSettings.whatsappDisplay}
          </p>
        </aside>
      )}

      {/* Upper Button: Floating Official WhatsApp Action */}
      {!supportChatOpen && (
        <div className="group relative flex items-center">
          {!popupOpen && (
            <span
              role="tooltip"
              className="pointer-events-none hidden md:block me-3 rounded-md bg-[#141210] px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 whitespace-nowrap"
            >
              {t.common.whatsappChat}
            </span>
          )}
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={writeDismissedFlag}
            aria-label={t.floatingWhatsapp.buttonLabel}
            className="wa-float-gentle relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#116B3C] text-white shadow-[0_8px_24px_rgba(17,107,60,0.38)] ring-2 ring-white/90 transition-colors duration-200 hover:bg-[#0C502C]"
          >
            <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
          </a>
        </div>
      )}

      {/* Lower Button: Live Support Chat Toggle */}
      {!isSupportPage && (
        <div className="group relative flex items-center">
          {!supportChatOpen && (
            <span
              role="tooltip"
              className="pointer-events-none hidden md:block me-3 rounded-md bg-[#141210] px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 whitespace-nowrap"
            >
              {t.nav.support}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleSupportChat}
            aria-expanded={supportChatOpen}
            aria-label={t.nav.support}
            className="flex h-10 sm:h-11 items-center gap-2 rounded-full border border-[#D2C0A4] bg-[#141210] px-3.5 sm:px-4 text-xs font-semibold text-white shadow-lg transition-transform duration-200 hover:scale-[1.03] hover:bg-[#221E1A] cursor-pointer"
          >
            <Headset className="h-4 w-4 text-[#E4B36C] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.support}</span>
          </button>
        </div>
      )}
    </div>
  );
}
