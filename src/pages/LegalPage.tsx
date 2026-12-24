import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { LanguageCode } from '../i18n/translations';
import { useScrollReveal } from '../utils/scroll-reveal';

interface LegalPageProps {
  type: 'privacy' | 'terms' | 'cancellation';
}

interface LegalDocContent {
  title: string;
  eyebrow: string;
  sections: { heading: string; body: string }[];
}

const LEGAL_COPY: Record<LanguageCode, Record<'privacy' | 'terms' | 'cancellation', LegalDocContent>> = {
  en: {
    privacy: {
      title: 'Privacy Policy',
      eyebrow: 'Data Protection & Guest Confidentiality',
      sections: [
        {
          heading: 'Information We Collect',
          body: 'When you submit a safari reservation or support inquiry, we collect only the contact and pickup details necessary to coordinate your excursion—such as your full name, email address, phone or WhatsApp number, hotel pickup location, and optional dietary or seating preferences.',
        },
        {
          heading: 'How Guest Details Are Used',
          body: 'Information provided is used solely to arrange desert safari pickups, allocate camp dining preferences, and respond to reservation questions. We do not sell or distribute guest contact records to unrelated third parties.',
        },
        {
          heading: 'Browser Preferences & WhatsApp Coordination',
          body: 'In-progress booking selections, language preferences, and inquiry notes may be stored locally on your device for convenience. Confirmed booking summaries are sent directly to our Reservations team via WhatsApp or our booking form.',
        },
        {
          heading: 'Cookies & Meta Pixel (Marketing Consent)',
          body: 'With your explicit marketing consent, we load Meta Pixel (ID 1163498373246722) to measure advertising performance and understand key actions such as viewing safari packages, starting a booking, submitting an inquiry, or clicking WhatsApp/phone contact links. Meta Pixel is not loaded if you choose Essential Only. You can update or withdraw your consent anytime via the Cookie Preferences link in the footer.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      eyebrow: 'Tour Participation & Safety Guidelines',
      sections: [
        {
          heading: 'Health & Dune Bashing Advisory',
          body: 'Off-road dune bashing involves steep inclines and lateral motion. For passenger safety, expectant mothers, guests with recent back, neck, or heart conditions, and infants under 3 years old are advised to bypass dune bashing and arrange direct camp transfer.',
        },
        {
          heading: 'Pickup Windows & Punctuality',
          body: 'Shared 4x4 hotel pickups operate within a 30-minute dispatch window depending on Dubai traffic. Guests are requested to wait in their hotel lobby 10 minutes prior to the confirmed pickup time.',
        },
        {
          heading: 'Self-Drive Quad Bike & Dune Buggy Terms',
          body: 'Riders must attend the pre-ride safety briefing, wear supplied helmets and goggles, and follow the lead trail marshal at all times. Minimum age requirements apply (16+ for solo quad bikes, 18+ to drive dune buggies).',
        },
      ],
    },
    cancellation: {
      title: 'Cancellation & Rescheduling Policy',
      eyebrow: 'Flexible Desert Tour Adjustments',
      sections: [
        {
          heading: 'Free 24-Hour Modification & Cancellation',
          body: 'Bookings may be rescheduled or cancelled free of charge up to 24 hours before the scheduled pickup window.',
        },
        {
          heading: 'Late Cancellations & No-Shows',
          body: 'Cancellations received less than 24 hours before pickup, or guests unavailable at the confirmed hotel pickup point after the driver waiting grace period, may incur full tour charges.',
        },
        {
          heading: 'Weather & Safety Adjustments',
          body: 'In the rare event of severe sandstorms or government safety advisories affecting desert access, guests are offered an immediate complimentary reschedule or full refund.',
        },
      ],
    },
  },
  ar: {
    privacy: {
      title: 'سياسة الخصوصية',
      eyebrow: 'حماية البيانات وسرية الضيوف',
      sections: [
        {
          heading: 'المعلومات التي نجمعها',
          body: 'عند إرسال طلب حجز أو استفسار، نجمع فقط بيانات التواصل والاستلام اللازمة لتنسيق رحلتك مثل الاسم الكامل، البريد الإلكتروني، رقم الهاتف أو واتساب، وموقع الفندق في دبي.',
        },
        {
          heading: 'كيفية استخدام بيانات الضيوف',
          body: 'تُستخدم المعلومات حصرياً لترتيب الاستلام الفندقي وتجهيز التفضيلات الغذائية والرد على الاستفسارات. لا نقوم ببيع أو مشاركة بيانات الضيوف مع أطراف خارجية غير مرتبطة بالرحلة.',
        },
        {
          heading: 'تفضيلات المتصفح والتنسيق عبر واتساب',
          body: 'قد يتم حفظ اختيارات الحجز الجارية وتفضيلات اللغة على جهازك لراحتك، بينما يتم إرسال ملخص الحجز مباشرة من قبلك إلى فريق الحجوزات عبر واتساب.',
        },
        {
          heading: 'ملفات تعريف الارتباط وMeta Pixel (موافقة التسويق)',
          body: 'بموافقتك الصريحة على ملفات التسويق فقط، نقوم بتحميل Meta Pixel (المعرّف 1163498373246722) لقياس أداء الإعلانات وفهم التفاعلات مثل عرض الباقات أو بدء الحجز أو إرسال الاستفسار أو النقر على واتساب والهاتف. لا يتم تحميل Meta Pixel إذا اخترت "الأساسية فقط"، ويمكنك تغيير موافقتك في أي وقت عبر رابط "تفضيلات ملفات الارتباط" أسفل الموقع.',
        },
      ],
    },
    terms: {
      title: 'الشروط والأحكام',
      eyebrow: 'إرشادات المشاركة والسلامة',
      sections: [
        {
          heading: 'إرشادات الصحة والسلامة أثناء التطعيس',
          body: 'تتضمن القيادة على الكثبان الرملية منحدرات وحركة جانبية. لسلامة الركاب، يُنصح الحوامل وذوو إصابات الظهر أو الرقبة أو أمراض القلب والرضع دون 3 سنوات بتجنب التطعيس والترتيب للنقل المباشر إلى المخيم.',
        },
        {
          heading: 'مواعيد الاستلام والالتزام بالوقت',
          body: 'تعمل سيارات الدفع الرباعي المشتركة ضمن نافذة استلام تمتد 30 دقيقة حسب حركة المرور في دبي. يُرجى الانتظار في بهو الفندق قبل الموعد بـ 10 دقائق.',
        },
        {
          heading: 'شروط القيادة الذاتية للدراجات وعربات البقي',
          body: 'يجب حضور شرح السلامة وارتداء الخوذة والنظارات واتباع مرشد المسار. يُشترط عمر 16+ للدراجات الرباعية الفردية و18+ لقيادة عربة البقي.',
        },
      ],
    },
    cancellation: {
      title: 'سياسة الإلغاء والتعديل',
      eyebrow: 'مرونة تعديل مواعيد الرحلات',
      sections: [
        {
          heading: 'تعديل أو إلغاء مجاني قبل 24 ساعة',
          body: 'يمكن تعديل الموعد أو إلغاء الحجز مجاناً بالكامل حتى 24 ساعة قبل نافذة الاستلام المحددة.',
        },
        {
          heading: 'الإلغاء المتأخر أو عدم الحضور',
          body: 'الإلغاءات التي تتم قبل أقل من 24 ساعة من موعد الاستلام أو عدم التواجد في نقطة الاستلام قد تخضع لرسوم الرحلة الكاملة.',
        },
        {
          heading: 'تغييرات الطقس والظروف الطارئة',
          body: 'في حال حدوث عواصف رملية شديدة أو توجيهات سلامة رسمية تؤثر على دخول الصحراء، نمنح الضيوف خيار إعادة الجدولة المجانية فوراً أو الاسترداد الكامل.',
        },
      ],
    },
  },
  hi: {
    privacy: {
      title: 'गोपनीयता नीति',
      eyebrow: 'डेटा सुरक्षा और अतिथि गोपनीयता',
      sections: [
        {
          heading: 'हम कौन सी जानकारी एकत्र करते हैं',
          body: 'सफारी बुकिंग या सहायता अनुरोध भेजते समय हम केवल आपकी यात्रा समन्वय के लिए आवश्यक विवरण लेते हैं—जैसे पूरा नाम, ईमेल, फ़ोन/व्हाट्सएप नंबर, दुबई होटल पिकअप स्थान और विशेष भोजन प्राथमिकता।',
        },
        {
          heading: 'अतिथि विवरण का उपयोग कैसे होता है',
          body: 'दी गई जानकारी का उपयोग केवल पिकअप व्यवस्थित करने, कैंप भोजन तैयारी और आपके प्रश्नों का उत्तर देने के लिए किया जाता है। हम किसी भी अनावश्यक तीसरे पक्ष को संपर्क विवरण नहीं बेचते।',
        },
        {
          heading: 'ब्राउज़र प्राथमिकताएँ और व्हाट्सएप समन्वय',
          body: 'आपकी सुविधा के लिए बुकिंग चयन और भाषा प्राथमिकता आपके डिवाइस पर सहेजे जा सकते हैं। बुकिंग सारांश आपके द्वारा सीधे व्हाट्सएप पर हमारी आरक्षण टीम को भेजा जाता है।',
        },
        {
          heading: 'कुकीज़ और Meta Pixel (मार्केटिंग सहमति)',
          body: 'केवल आपकी स्पष्ट मार्केटिंग सहमति मिलने पर हम विज्ञापन प्रदर्शन मापने के लिए Meta Pixel (ID 1163498373246722) लोड करते हैं—जैसे पैकेज देखना, बुकिंग शुरू करना, पूछताछ भेजना या व्हाट्सएप/फ़ोन पर क्लिक करना। यदि आप "केवल आवश्यक" चुनते हैं तो Meta Pixel लोड नहीं होता। आप फ़ूटर में "कुकी प्राथमिकताएँ" लिंक से कभी भी अपनी सहमति बदल सकते हैं।',
        },
      ],
    },
    terms: {
      title: 'नियम एवं शर्तें',
      eyebrow: 'यात्रा भागीदारी एवं सुरक्षा दिशानिर्देश',
      sections: [
        {
          heading: 'स्वास्थ्य एवं ड्यून बैशिंग सुरक्षा सलाह',
          body: 'रेगिस्तानी टीलों पर ऑफ-रोड ड्राइव में तीव्र मोड़ और ढलान शामिल होते हैं। यात्री सुरक्षा के लिए गर्भवती महिलाओं, पीठ/गर्दन/हृदय संबंधी समस्याओं वाले अतिथियों और 3 वर्ष से कम आयु के शिशुओं को ड्यून बैशिंग छोड़ने व सीधे कैंप ट्रांसफर की सलाह दी जाती है।',
        },
        {
          heading: 'पिकअप समय एवं समयबद्धता',
          body: 'दुबई ट्रैफिक के अनुसार शेयर 4x4 होटल पिकअप 30 मिनट के भीतर होता है। कृपया निर्धारित पिकअप समय से 10 मिनट पहले होटल लॉबी में प्रतीक्षा करें।',
        },
        {
          heading: 'सेल्फ-ड्राइव क्वाड बाइक व ड्यून बग्गी नियम',
          body: 'राइड से पहले सुरक्षा ब्रीफिंग में शामिल होना, हेलमेट व गॉगल्स पहनना और लीड मार्शल का पालन करना अनिवार्य है। सोलो क्वाड बाइक के लिए 16+ और ड्यून बग्गी चलाने के लिए 18+ आयु आवश्यक है।',
        },
      ],
    },
    cancellation: {
      title: 'रद्दीकरण एवं पुनर्निर्धारण नीति',
      eyebrow: 'लचीली डेजर्ट टूर बदलाव नीति',
      sections: [
        {
          heading: '24 घंटे पहले तक निःशुल्क बदलाव व रद्दीकरण',
          body: 'निर्धारित पिकअप समय से 24 घंटे पहले तक बुकिंग को निःशुल्क बदला या रद्द किया जा सकता है।',
        },
        {
          heading: 'देर से रद्दीकरण एवं नो-शो',
          body: 'पिकअप से 24 घंटे से कम समय पहले रद्द करने या तय स्थान पर ड्राइवर के इंतजार के बाद उपस्थित न होने पर पूरा शुल्क लागू हो सकता है।',
        },
        {
          heading: 'मौसम एवं सुरक्षा बदलाव',
          body: 'तेज़ रेतीले तूफ़ान या सरकारी सुरक्षा निर्देशों की दुर्लभ स्थिति में मेहमानों को तुरंत निःशुल्क नई तिथि या पूर्ण रिफंड का विकल्प दिया जाता है।',
        },
      ],
    },
  },
};

export function LegalPage({ type }: LegalPageProps) {
  const { t, language } = useLanguage();
  const { siteSettings } = useSiteData();
  const pageRef = useRef<HTMLDivElement>(null);
  const doc = LEGAL_COPY[language]?.[type] || LEGAL_COPY.en[type];

  useScrollReveal(pageRef, [type, language]);

  return (
    <div ref={pageRef} className="bg-[#FAF7F2] pt-28 pb-24 overflow-x-clip">
      <div className="mx-auto max-w-[780px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-[#5D554B]">
          <Link to="/" className="hover:text-[#141210]">
            {t.nav.home}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-[#141210]">{doc.title}</span>
        </nav>

        <p
          data-scroll-reveal
          className="reveal-3d mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
        >
          {doc.eyebrow}
        </p>
        <h1
          data-scroll-reveal
          data-reveal-delay="60"
          className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]"
        >
          {doc.title}
        </h1>
        <p
          data-scroll-reveal
          data-reveal-delay="120"
          className="reveal-3d mt-2 text-xs font-medium text-[#5D554B]"
        >
          {t.legalPage.lastUpdated}
        </p>

        <div className="mt-10 space-y-8 border-t border-[#E5DAC8] pt-8">
          {doc.sections.map((sec, idx) => (
            <section
              key={sec.heading}
              data-scroll-reveal
              data-reveal-delay={idx * 70}
              className="reveal-3d"
            >
              <h2 className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium leading-snug text-[#141210]">
                {sec.heading}
              </h2>
              <p className="mt-2.5 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]">
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-12 border-t border-[#E5DAC8] pt-6 text-xs text-[#5D554B]">
          {t.legalPage.contactPrompt}{' '}
          <a
            href={`mailto:${siteSettings.businessEmail}`}
            className="font-semibold text-[#B8531E] hover:underline"
          >
            {siteSettings.businessEmail}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
