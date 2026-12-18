import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Headset,
  Mail,
  MapPin,
  Phone,
  Send,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedSupportPrompts } from '../i18n/package-translations';
import { localSiteService } from '../services/site-data';
import { SupportConversation, SupportMessage } from '../types/site';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { isValidEmail } from '../utils/pricing-engine';
import { CustomSelect } from '../components/CustomSelect';
import { useScrollReveal } from '../utils/scroll-reveal';

export function SupportPage() {
  const { t, language } = useLanguage();
  const { siteSettings, buildWhatsAppUrl } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [topic, setTopic] = useState('Package & Pricing Inquiry');
  const [messageInput, setMessageInput] = useState('');
  const [formError, setFormError] = useState('');

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const quickPrompts = getLocalizedSupportPrompts(language);

  useEffect(() => {
    const existing = localSiteService.loadSupportConversation();
    if (existing) {
      setConversation(existing);
      setName(existing.customerName);
      setEmail(existing.customerEmail);
      setWhatsapp(existing.customerWhatsapp || '');
      if (existing.topic) setTopic(existing.topic);
    }
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages.length]);

  const sendCustomerMessage = (textToSend: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2) {
      setFormError(t.booking.step4.validationName);
      return;
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      setFormError(t.booking.step4.validationEmail);
      return;
    }

    setFormError('');
    const convId = conversation?.id || `conv_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const userMsg: SupportMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      conversationId: convId,
      sender: 'customer',
      text: textToSend,
      timestamp: nowIso,
    };

    const existingMessages: SupportMessage[] = conversation?.messages || [];
    const updated: SupportConversation = {
      id: convId,
      customerName: cleanName,
      customerEmail: cleanEmail,
      customerWhatsapp: whatsapp.trim() || undefined,
      topic,
      updatedAt: nowIso,
      messages: [...existingMessages, userMsg],
    };

    setConversation(updated);
    localSiteService.saveSupportConversation(updated);
    setMessageInput('');

    void fetch('/api/support-inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'support',
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: whatsapp.trim(),
        topic,
        message: textToSend,
      }),
    }).catch(() => {
      // Keep local support thread smooth even offline
    });

    const waHref = buildWhatsAppUrl(
      [
        `Hello ${siteSettings.brandName} Support,`,
        `Name: ${cleanName}`,
        cleanEmail ? `Email: ${cleanEmail}` : null,
        whatsapp.trim() ? `Phone: ${whatsapp.trim()}` : null,
        `Topic: ${topic}`,
        `Question: ${textToSend}`,
      ]
        .filter(Boolean)
        .join('\n')
    );
    void waHref;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text) return;
    sendCustomerMessage(text);
  };

  const handleResetThread = () => {
    setConversation(null);
    setFormError('');
    localSiteService.clearSupportConversation();
  };

  const formatTime = (iso: string) => {
    try {
      const locale = language === 'ar' ? 'ar-AE' : language === 'hi' ? 'hi-IN' : 'en-US';
      return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const lastCustomerMsg = [...(conversation?.messages || [])]
    .reverse()
    .find((m) => m.sender === 'customer');

  const supportWhatsAppHref = buildWhatsAppUrl(
    conversation
      ? `Support Inquiry from ${conversation.customerName} (${conversation.topic || 'Safari Support'}): ${lastCustomerMsg?.text || ''}`
      : undefined
  );

  useScrollReveal(pageRef, [Boolean(conversation), language]);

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

        {/* Main Full-Page Two-Column Support Experience */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Support Composer & Local Note Thread */}
          <section
            aria-label={t.supportPage.title}
            data-scroll-reveal
            className="reveal-left lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-[#D2C0A4] bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#141210] px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B8531E]/20 text-[#E4B36C]">
                  <Headset className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-sans text-base font-semibold text-white">
                    {t.nav.support}
                  </h2>
                  <p className="text-xs text-[#D2C0A4]">
                    {siteSettings.brandName} · {siteSettings.operatingHours}
                  </p>
                </div>
              </div>

              {conversation && (
                <button
                  type="button"
                  onClick={handleResetThread}
                  className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-[#E7DED2] hover:bg-white/10 cursor-pointer"
                >
                  {t.supportPage.clearChat}
                </button>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 min-h-[300px] max-h-[440px] overflow-y-auto bg-[#FAF7F2]/60 p-6 space-y-4">
              {(!conversation || conversation.messages.length === 0) && (
                <div className="rounded-xl border border-[#E5DAC8] bg-white p-4 text-sm leading-relaxed text-[#221E1A] shadow-xs">
                  <p className="font-semibold text-[#141210] mb-1">{t.supportPage.directDeskBanner}</p>
                  <p>{t.supportPage.subtitle}</p>
                </div>
              )}

              {conversation?.messages.map((msg) => (
                <div key={msg.id} className="flex flex-col items-end">
                  <span className="mb-1 text-[11px] font-medium text-[#5D554B]">
                    {conversation.customerName}
                  </span>
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-be-sm bg-[#B8531E] px-4 py-3 text-sm leading-relaxed text-white">
                    {msg.text}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5D554B] tabular-nums">
                    <Clock className="h-3 w-3 text-[#5D554B]" aria-hidden="true" />
                    <span>{formatTime(msg.timestamp)}</span>
                    <span>· {t.supportPage.savedLocallyTag}</span>
                  </div>
                </div>
              ))}

              {conversation && conversation.messages.length > 0 && (
                <div className="rounded-xl border border-[#116B3C]/30 bg-[#116B3C]/10 p-4 text-xs text-[#141210] flex flex-wrap items-center justify-between gap-3">
                  <span>
                    {t.supportPage.directDeskBanner} (<strong>{siteSettings.whatsappDisplay}</strong>)
                  </span>
                  <a
                    href={supportWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#116B3C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0C502C]"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    <span>{t.supportPage.continueOnWhatsapp}</span>
                  </a>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer Form */}
            <form onSubmit={handleSubmit} className="border-t border-[#E5DAC8] bg-white p-6 space-y-4">
              {!conversation && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sup-name" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.nameLabel} *
                    </label>
                    <input
                      id="sup-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.booking.step4.fullNamePlaceholder}
                      required
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-email" className="block text-xs font-semibold text-[#5D554B]">
                      {t.booking.step4.emailLabel}
                    </label>
                    <input
                      id="sup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.booking.step4.emailPlaceholder}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sup-whatsapp"
                      className="block text-xs font-semibold text-[#5D554B]"
                    >
                      {t.contactPage.phoneFieldLabel}
                    </label>
                    <input
                      id="sup-whatsapp"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder={siteSettings.phoneDisplay}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sup-topic" className="block text-xs font-semibold text-[#5D554B] mb-1">
                      {t.contactPage.topicLabel}
                    </label>
                    <CustomSelect
                      id="sup-topic"
                      label={t.contactPage.topicLabel}
                      value={topic}
                      onChange={setTopic}
                      options={[
                        { value: 'Package & Pricing Inquiry', label: t.packagesPage.filterAll },
                        { value: 'Dubai Hotel Pickup', label: t.booking.step4.pickupLocationLabel },
                        { value: 'Private 4x4 & Group Booking', label: t.packagesPage.filterPrivate },
                        { value: 'Quad Bike & Dune Buggy', label: t.packagesPage.filterBuggy },
                        { value: 'Booking Modification / Cancellation', label: t.footer.cancellationPolicy },
                      ]}
                    />
                  </div>
                </div>
              )}

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#5D554B]">
                  <Sparkles className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                  <span>{t.supportPage.quickTopicsLabel}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setMessageInput(prompt)}
                      className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#221E1A] hover:border-[#B8531E] cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                  {formError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={t.supportPage.inputPlaceholder}
                  aria-label={t.supportPage.inputPlaceholder}
                  className="flex-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-4 py-3 text-sm text-[#141210] placeholder:text-[#5D554B]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#116B3C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0C502C] cursor-pointer"
                >
                  <span>{t.supportPage.sendToDesk}</span>
                  <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>

          {/* Right: Direct WhatsApp & Concierge Details */}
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
