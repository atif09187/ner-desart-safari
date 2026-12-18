import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GalleryCategory } from '../config/image-config';
import { LightboxGallery } from '../components/LightboxGallery';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { useScrollReveal } from '../utils/scroll-reveal';

const PAGE_SIZE = 12;

export function GalleryPage() {
  const { language, t } = useLanguage();
  const { gallery } = useSiteData();
  const [category, setCategory] = useState<GalleryCategory>('all');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const pageRef = useRef<HTMLDivElement>(null);

  const categories: { id: GalleryCategory; label: string }[] = [
    { id: 'all', label: t.galleryPage.categories.all },
    { id: 'landscapes', label: t.galleryPage.categories.landscapes },
    { id: 'vehicles', label: t.galleryPage.categories.vehicles },
    { id: 'activities', label: t.galleryPage.categories.activities },
    { id: 'sunset', label: t.galleryPage.categories.sunset },
    { id: 'camps', label: t.galleryPage.categories.camps },
    { id: 'food', label: t.galleryPage.categories.food },
  ];

  const filteredItems = gallery.filter((item) =>
    category === 'all' ? true : item.category === category
  );
  const visibleItems = filteredItems.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);

  const handleSelectCategory = (nextCat: GalleryCategory) => {
    setCategory(nextCat);
    setVisibleCount(PAGE_SIZE);
  };

  useScrollReveal(pageRef, [category, visibleCount, language]);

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
          <span className="text-[#141210]">{t.nav.gallery}</span>
        </nav>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.galleryPage.eyebrow}
            </p>
            <h1
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210]"
            >
              {t.galleryPage.title}
            </h1>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-3d mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
            >
              {t.galleryPage.subtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label={t.galleryPage.title}
            className="flex flex-wrap gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#F2ECE1] p-1 self-start max-w-full"
          >
            {categories.map((cat) => {
              const count =
                cat.id === 'all'
                  ? gallery.length
                  : gallery.filter((g) => g.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={category === cat.id}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    category === cat.id
                      ? 'bg-[#141210] text-white'
                      : 'text-[#5D554B] hover:text-[#141210]'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-b border-[#E5DAC8] pb-4 text-xs font-medium text-[#5D554B] tabular-nums">
          <span>
            {visibleItems.length} / {filteredItems.length} {t.galleryPage.photosCount}
          </span>
          {visibleItems.length < filteredItems.length && (
            <button
              type="button"
              onClick={() => setVisibleCount(filteredItems.length)}
              className="font-semibold text-[#B8531E] hover:text-[#943F13] cursor-pointer"
            >
              {t.sections.viewAllPhotos} ({filteredItems.length})
            </button>
          )}
        </div>

        <div className="mt-8">
          <LightboxGallery
            items={visibleItems}
            lightboxItems={filteredItems}
            editorialLayout={false}
          />
        </div>

        {remainingCount > 0 && (
          <div className="mt-12 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="inline-flex items-center justify-center rounded-lg bg-[#141210] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#B8531E] cursor-pointer min-h-[46px] tabular-nums"
            >
              + {Math.min(PAGE_SIZE, remainingCount)} / {remainingCount} {t.galleryPage.photosCount}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
