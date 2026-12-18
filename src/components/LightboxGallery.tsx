import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { GalleryCategory, MediaAsset } from '../config/image-config';
import { useLanguage } from '../context/LanguageContext';
import { OptimizedImage } from './OptimizedImage';
import { useScrollReveal } from '../utils/scroll-reveal';

interface LightboxGalleryProps {
  items: MediaAsset[];
  /** Optional full filtered set so lightbox can browse beyond currently paginated grid items */
  lightboxItems?: MediaAsset[];
  editorialLayout?: boolean;
  /** Hide cards at index >= mobileLimit on mobile viewports (<640px) */
  mobileLimit?: number;
}

export function LightboxGallery({
  items,
  lightboxItems,
  editorialLayout = false,
  mobileLimit,
}: LightboxGalleryProps) {
  const { t } = useLanguage();
  const modalList = lightboxItems && lightboxItems.length >= items.length ? lightboxItems : items;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useScrollReveal(gridRef, [items.length, editorialLayout]);

  const openAt = (item: MediaAsset, fallbackIdx: number, triggerEl: HTMLElement) => {
    lastTriggerRef.current = triggerEl;
    const resolvedIdx = modalList.findIndex((m) => m.id === item.id);
    setActiveIndex(resolvedIdx >= 0 ? resolvedIdx : fallbackIdx);
  };

  const close = useCallback(() => {
    setActiveIndex(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null || modalList.length === 0 ? null : (prev - 1 + modalList.length) % modalList.length
    );
  }, [modalList.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null || modalList.length === 0 ? null : (prev + 1) % modalList.length
    );
  }, [modalList.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowLeft') {
        showPrev();
      } else if (e.key === 'ArrowRight') {
        showNext();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, close, showPrev, showNext]);

  const getCategoryLabel = (cat: GalleryCategory | string): string => {
    const map = t.galleryPage.categories as Record<string, string>;
    return map[cat] || cat;
  };

  const spanClasses = (idx: number) => {
    if (!editorialLayout) return 'aspect-[4/3] w-full';
    const mod = idx % 7;
    if (mod === 0) return 'md:col-span-7 aspect-[16/10] w-full';
    if (mod === 1) return 'md:col-span-5 aspect-[4/3] md:aspect-auto md:h-full w-full';
    if (mod === 2 || mod === 3 || mod === 4) return 'md:col-span-4 aspect-[4/3] w-full';
    if (mod === 5) return 'md:col-span-5 aspect-[4/3] w-full';
    return 'sm:col-span-2 md:col-span-7 aspect-[16/9] w-full';
  };

  const responsiveVisibility = (idx: number) => {
    if (mobileLimit === undefined) return '';
    return idx >= mobileLimit ? 'hidden sm:block' : '';
  };

  const activeItem = activeIndex !== null ? modalList[activeIndex] : null;

  return (
    <>
      <div
        ref={gridRef}
        className={
          editorialLayout
            ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4 sm:gap-5 overflow-x-clip'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 overflow-x-clip'
        }
      >
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            data-scroll-reveal
            data-reveal-delay={(idx % 3) * 65}
            onClick={(e) => openAt(item, idx, e.currentTarget)}
            aria-label={`${t.galleryPage.openLightboxHint}: ${item.title}`}
            className={`${
              idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'
            } img-reveal group relative overflow-hidden rounded-xl bg-[#221E1A] text-start cursor-pointer ${spanClasses(
              idx
            )} ${responsiveVisibility(idx)}`}
          >
            <OptimizedImage
              src={item.src}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/85 via-[#141210]/15 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5 text-white">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#E4B36C]">
                  {getCategoryLabel(item.category)}
                </p>
                <p className="mt-0.5 truncate font-display text-lg sm:text-xl font-semibold leading-tight">
                  {item.title}
                </p>
              </div>
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white opacity-85 transition-opacity group-hover:opacity-100">
                <Expand className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Focus-Trapped Lightbox */}
      {activeItem && activeIndex !== null && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            if (delta > 45) showPrev();
            else if (delta < -45) showNext();
            touchStartX.current = null;
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#141210]/95 p-4 sm:p-8 text-white"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium tracking-wider uppercase text-[#D2C0A4] tabular-nums">
              {activeIndex + 1} / {modalList.length} · {getCategoryLabel(activeItem.category)}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={close}
              aria-label={t.common.close}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative my-auto flex items-center justify-center">
            <button
              type="button"
              onClick={showPrev}
              aria-label={t.common.previous}
              className="absolute start-0 sm:start-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141210]/80 border border-white/20 text-white hover:bg-[#B8531E] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>

            <figure className="max-h-[75vh] max-w-5xl px-12 sm:px-14 text-center">
              <OptimizedImage
                src={activeItem.src}
                alt={activeItem.alt}
                className="mx-auto max-h-[64vh] sm:max-h-[68vh] w-auto max-w-full rounded-lg object-contain"
              />
              <figcaption className="mt-4">
                <p className="font-display text-xl sm:text-2xl font-semibold text-white">
                  {activeItem.title}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#D2C0A4]">{activeItem.caption}</p>
              </figcaption>
            </figure>

            <button
              type="button"
              onClick={showNext}
              aria-label={t.common.next}
              className="absolute end-0 sm:end-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141210]/80 border border-white/20 text-white hover:bg-[#B8531E] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
