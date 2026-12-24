import { FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock, CheckCircle2, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useScrollReveal } from '../utils/scroll-reveal';
import { SupportInquiryRecord } from '../types/offers';
import { extractApiErrorMessage, readJsonSafe } from '../lib/safe-json';
import { trackMetaLead } from '../lib/meta-pixel';

function generateClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function formatInquiryTimestamp(isoString: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dubai',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(isoString)) + ' GST'
    );
  } catch {
    return isoString;
  }
}

export function ContactPage() {
  const { language, t } = useLanguage();
  const { siteSettings, buildWhatsAppUrl } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);
  const formLoadedAtRef = useRef<number>(Date.now());

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [clientRequestId, setClientRequestId] = useState<string>(() => generateClientRequestId());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedInquiry, setSubmittedInquiry] = useState<SupportInquiryRecord | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (websiteHoneypot.trim().length > 0) {
      setError('Submission rejected.');
      return;
    }
    if (cleanName.length < 2 || /<[^>]+>/.test(cleanName)) {
      setError(t.booking.step4.validationName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError(t.booking.step4.validationEmail);
      return;
    }
    if (cleanMessage.length < 10) {
      setError('Please write a message of at least 10 characters.');
      return;
    }
    if (/<[^>]+>|https?:\/\/|www\./i.test(cleanMessage)) {
      setError('Links and HTML markup are not permitted inside the inquiry message.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const resp = await fetch('/api/support-inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'contact',
          customerName: cleanName,
          customerEmail: cleanEmail,
          message: cleanMessage,
          website: websiteHoneypot,
          formLoadedAt: formLoadedAtRef.current,
          clientRequestId,
        }),
      });

      const parsed = await readJsonSafe<{
        inquiry?: SupportInquiryRecord;
        error?: string;
      }>(resp);
      const data = parsed.data || {};

      if (!resp.ok || !data.inquiry) {
        setError(extractApiErrorMessage(data, 'Unable to submit your inquiry right now. Please try again.'));
        return;
      }

      setSubmittedInquiry(data.inquiry);
      trackMetaLead({
        referenceId: data.inquiry.inquiryReference,
        contentName: 'Contact Inquiry',
        contentCategory: 'contact',
        leadType: 'contact_inquiry',
      });
    } catch {
      setError('Network error while submitting your inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartNewInquiry = () => {
    setSubmittedInquiry(null);
    setFullName('');
    setEmail('');
    setMessage('');
    setWebsiteHoneypot('');
    setError('');
    setClientRequestId(generateClientRequestId());
    formLoadedAtRef.current = Date.now();
  };

  useScrollReveal(pageRef, [Boolean(submittedInquiry), language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{t.nav.contact}</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div data-scroll-reveal className="reveal-left lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]">
              {t.contactPage.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]">
              {t.contactPage.title}
            </h1>
            <p className="mt-4 max-w-md text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]">
              {t.contactPage.subtitle}{' '}
              <Link to="/support" className="font-semibold text-[#B8531E] hover:underline">
                {t.nav.support}
              </Link>
              .
            </p>

            <div className="mt-8 space-y-5 border-t border-[#E5DAC8] pt-6 text-sm">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 text-[#141210] hover:text-[#B8531E]"
              >
                <WhatsAppIcon className="h-5 w-5 shrink-0 mt-0.5 text-[#116B3C]" />
                <div>
                  <span className="block font-semibold">{t.contactPage.whatsappDeskLabel}</span>
                  <span className="text-[#5D554B] tabular-nums">{siteSettings.whatsappDisplay}</span>
                </div>
              </a>

              <a
                href={`tel:${siteSettings.phoneNumber}`}
                className="flex items-start gap-3 text-[#141210] hover:text-[#B8531E]"
              >
                <Phone className="h-5 w-5 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                <div>
                  <span className="block font-semibold">{t.contactPage.phoneLabel}</span>
                  <span className="text-[#5D554B] tabular-nums">{siteSettings.phoneDisplay}</span>
                </div>
              </a>

              <a
                href={`mailto:${siteSettings.businessEmail}`}
                className="flex items-start gap-3 text-[#141210] hover:text-[#B8531E]"
              >
                <Mail className="h-5 w-5 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                <div>
                  <span className="block font-semibold">{t.contactPage.emailLabel}</span>
                  <span className="text-[#5D554B] break-all">{siteSettings.businessEmail}</span>
                </div>
              </a>

              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                <div>
                  <span className="block font-semibold text-[#141210]">{t.contactPage.hoursLabel}</span>
                  <span className="text-[#5D554B]">{siteSettings.operatingHours}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                <div>
                  <span className="block font-semibold text-[#141210]">
                    {t.contactPage.locationLabel}
                  </span>
                  <span className="text-[#5D554B]">{siteSettings.locationLabel}</span>
                </div>
              </div>
            </div>
          </div>

          <div data-scroll-reveal data-reveal-delay="80" className="reveal-right lg:col-span-7">
            <div className="rounded-xl border border-[#D2C0A4] bg-white p-6 sm:p-8 shadow-sm">
              {!submittedInquiry ? (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]">
                    {t.contactPage.formEyebrow}
                  </p>
                  <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium leading-snug text-[#141210]">
                    {t.contactPage.formTitle}
                  </h2>
                  <p className="text-xs text-[#5D554B]">{t.contactPage.formSubtitle}</p>

                  {/* Honeypot field for automated spam protection */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="ct-website">Website</label>
                    <input
                      id="ct-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteHoneypot}
                      onChange={(e) => setWebsiteHoneypot(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="ct-name" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.nameLabel} *
                    </label>
                    <input
                      id="ct-name"
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={t.booking.step4.fullNamePlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ct-email" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.emailFieldLabel} *
                    </label>
                    <input
                      id="ct-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={t.booking.step4.emailPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.messageLabel} *
                    </label>
                    <textarea
                      id="ct-msg"
                      name="message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={t.booking.step4.specialRequestsPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210]"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                      {error}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-tactile inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8531E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#943F13] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {submitting
                          ? t.contactPage.submittingInquiryButton
                          : t.contactPage.submitInquiryButton}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="py-4 space-y-5" role="status" aria-live="polite">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#116B3C]/12 text-[#116B3C]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#116B3C]">
                        {t.contactPage.referenceLabel}
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold text-[#141210] tabular-nums">
                        {submittedInquiry.inquiryReference}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#5D554B]">
                    {t.contactPage.sentNotice}
                  </p>

                  <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                        {t.contactPage.nameLabel}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#141210]">
                        {submittedInquiry.customerName}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                        {t.contactPage.emailFieldLabel}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#141210] break-all">
                        {submittedInquiry.customerEmail}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                        Submitted At
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#141210] tabular-nums">
                        {formatInquiryTimestamp(submittedInquiry.createdAt)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={handleStartNewInquiry}
                    className="rounded-lg border border-[#D2C0A4] px-4 py-2.5 text-xs font-semibold text-[#141210] cursor-pointer hover:bg-[#F2ECE1] min-h-[40px]"
                  >
                    {t.supportPage.clearChat}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
