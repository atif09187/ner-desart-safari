import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { useScrollReveal } from '../utils/scroll-reveal';

function StarRatingDisplay({ rating }: { rating: number }) {
  const stars = Math.min(5, Math.max(1, Math.round(rating)));
  return (
    <div className="flex items-center gap-1 text-[#E4B36C]" aria-label={`${stars} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          className={`h-3.5 w-3.5 ${idx < stars ? 'fill-current text-[#E4B36C]' : 'text-[#D2C0A4]'}`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function TestimonialCard({ item }: { item: import('../types/offers').AdminTestimonial }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = item.quote.length > 130;
  const displayQuote = isLong && !expanded ? `${item.quote.slice(0, 130)}…` : item.quote;

  return (
    <article className="card-depth-lift flex h-full flex-col justify-between rounded-xl border border-[#D2C0A4] bg-white p-6 shadow-xs relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute end-4 top-4 text-[#E5DAC8]/40 pointer-events-none"
      >
        <Quote className="h-12 w-12" />
      </div>

      <div className="relative z-10">
        <StarRatingDisplay rating={item.rating} />
        <blockquote className="mt-3 font-display text-base sm:text-lg font-medium leading-relaxed text-[#141210] italic">
          “{displayQuote}”
        </blockquote>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="mt-1.5 text-xs font-semibold text-[#B8531E] hover:underline cursor-pointer"
          >
            {expanded ? 'Show Less' : 'Read More'}
          </button>
        )}
      </div>

      <div className="relative z-10 mt-6 border-t border-[#E5DAC8] pt-4">
        <p className="font-display text-base font-semibold text-[#141210]">
          {item.customerName}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5D554B]">
          {item.customerLocation && <span>{item.customerLocation}</span>}
          {item.customerLocation && (item.packageName || item.travelDate) && (
            <span aria-hidden="true">·</span>
          )}
          {item.packageName && <span className="font-medium text-[#B8531E]">{item.packageName}</span>}
          {item.packageName && item.travelDate && <span aria-hidden="true">·</span>}
          {item.travelDate && <span>{item.travelDate}</span>}
        </div>
      </div>
    </article>
  );
}

export function TestimonialCarouselSection() {
  const { t, language } = useLanguage();
  const { testimonials } = useSiteData();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const activeTestimonials = testimonials.filter((tItem) => tItem.isPublished !== false);
  const maxIndex = Math.max(0, activeTestimonials.length - 1);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [maxIndex]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [maxIndex]);

  useEffect(() => {
    if (activeTestimonials.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeTestimonials.length, isPaused, maxIndex]);

  const sectionRef = useRef<HTMLElement>(null);
  useScrollReveal(sectionRef, [activeTestimonials.length, language]);

  if (activeTestimonials.length === 0) return null;

  const isRtl = language === 'ar';

  return (
    <section
      ref={sectionRef}
      aria-label={t.offersSystem.testimonialsTitle || 'Guest Reviews'}
      className="border-b border-[#E5DAC8] bg-[#FAF7F2] py-12 sm:py-16 overflow-x-clip"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.offersSystem.testimonialsEyebrow}
            </p>
            <h2
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-1.5 font-display text-[1.375rem] sm:text-[1.625rem] lg:text-[1.875rem] font-medium tracking-tight leading-[1.2] text-[#141210] [text-wrap:balance]"
            >
              {t.offersSystem.testimonialsTitle}
            </h2>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-3d mt-2 text-[14px] sm:text-[15px] leading-relaxed text-[#5D554B]"
            >
              {t.offersSystem.testimonialsSubtitle}
            </p>
          </div>

          {activeTestimonials.length > 1 && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={isRtl ? nextSlide : prevSlide}
                aria-label={t.offersSystem.prevTestimonial}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D2C0A4] bg-white text-[#141210] shadow-xs transition-colors hover:border-[#B8531E] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ChevronLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={isRtl ? prevSlide : nextSlide}
                aria-label={t.offersSystem.nextTestimonial}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D2C0A4] bg-white text-[#141210] shadow-xs transition-colors hover:border-[#B8531E] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ChevronRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Carousel Viewport */}
        <div className="relative mt-8 overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{
              transform: `translateX(${isRtl ? currentIndex * 100 : -currentIndex * 100}%)`,
            }}
          >
            {activeTestimonials.map((item, idx) => (
              <div
                key={item.id || idx}
                className="w-full shrink-0 basis-full md:basis-1/2 lg:basis-1/3 px-2.5 first:ps-0 last:pe-0"
              >
                <TestimonialCard item={item} />
              </div>
            ))}
          </div>
        </div>

        {/* Slide Indicators */}
        {activeTestimonials.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {activeTestimonials.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  currentIndex === idx ? 'w-6 bg-[#B8531E]' : 'w-2 bg-[#D2C0A4] hover:bg-[#B8531E]/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
