import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { WhatsAppIcon } from '../components/WhatsAppIcon';

export function ContactPage() {
  const { t } = useLanguage();
  const { siteSettings, buildWhatsAppUrl } = useSiteData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const inquiryWhatsAppUrl = buildWhatsAppUrl(
    [
      `Hello ${siteSettings.brandName},`,
      '',
      '*New Contact Inquiry*',
      `• Name: ${name.trim()}`,
      `• Email: ${email.trim()}`,
      phone.trim() ? `• Phone / WhatsApp: ${phone.trim()}` : null,
      `• Message: ${message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n')
  );

  const mailtoUrl = `mailto:${siteSettings.businessEmail}?subject=${encodeURIComponent(
    `Safari Inquiry - ${name.trim()}`
  )}&body=${encodeURIComponent(
    `Name: ${name.trim()}\nEmail: ${email.trim()}\nPhone: ${phone.trim()}\n\n${message.trim()}`
  )}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError(t.booking.step4.validationName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t.booking.step4.validationEmail);
      return;
    }
    if (message.trim().length < 8) {
      setError(t.contactPage.formSubtitle);
      return;
    }
    setError('');
    setSubmitted(true);
    void fetch('/api/support-inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'contact',
        customerName: name.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        topic: 'Contact Page Inquiry',
        message: message.trim(),
      }),
    }).catch(() => {
      // Keep UI responsive even offline
    });
  };

  return (
    <div className="bg-[#FAF7F2] pt-28 pb-24">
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
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B8531E]">
              {t.contactPage.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-[2.45rem] font-semibold tracking-tight text-[#141210]">
              {t.contactPage.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#5D554B]">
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

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#D2C0A4] bg-white p-6 sm:p-8 shadow-sm">
              {!submitted ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8531E]">
                    {t.contactPage.formEyebrow}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#141210]">
                    {t.contactPage.formTitle}
                  </h2>
                  <p className="text-xs text-[#5D554B]">{t.contactPage.formSubtitle}</p>

                  <div>
                    <label htmlFor="ct-name" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.nameLabel} *
                    </label>
                    <input
                      id="ct-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.booking.step4.fullNamePlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ct-email" className="block text-xs font-semibold text-[#5D554B]">
                        {t.contactPage.emailFieldLabel} *
                      </label>
                      <input
                        id="ct-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.booking.step4.emailPlaceholder}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ct-phone" className="block text-xs font-semibold text-[#5D554B]">
                        {t.contactPage.phoneFieldLabel}
                      </label>
                      <input
                        id="ct-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={siteSettings.phoneDisplay}
                        className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#5D554B]">
                      {t.contactPage.messageLabel} *
                    </label>
                    <textarea
                      id="ct-msg"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.booking.step4.specialRequestsPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#116B3C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0C502C] cursor-pointer min-h-[44px]"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>{t.contactPage.sendWhatsappButton}</span>
                    </button>
                    <a
                      href={mailtoUrl}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#D2C0A4] bg-white px-5 py-3 text-sm font-semibold text-[#141210] hover:bg-[#F2ECE1] min-h-[44px]"
                    >
                      <Mail className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                      <span>{t.contactPage.emailDirectButton}</span>
                    </a>
                  </div>
                </form>
              ) : (
                <div className="py-6 space-y-4">
                  <div className="flex items-center gap-2.5 text-[#116B3C]">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                    <h2 className="font-display text-2xl font-semibold text-[#141210]">
                      {t.contactPage.sentNotice}
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-[#5D554B]">
                    {name} · {siteSettings.whatsappDisplay}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <a
                      href={inquiryWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#116B3C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0C502C]"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>{t.contactPage.sendWhatsappButton}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                      className="rounded-lg border border-[#D2C0A4] px-4 py-2.5 text-xs font-semibold text-[#141210] cursor-pointer hover:bg-[#F2ECE1]"
                    >
                      {t.supportPage.clearChat}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
