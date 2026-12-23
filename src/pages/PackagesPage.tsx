import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, Check, Search, X } from 'lucide-react';
import { PackageCard } from '../components/PackageCard';
import { calculatePackagePricing } from '../config/package-data';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { getLocalizedPackage } from '../i18n/package-translations';
import { useScrollReveal } from '../utils/scroll-reveal';

type PackageFilter = 'all' | 'morning' | 'evening' | 'private' | 'buggy' | 'experience';

const VALID_FILTERS: ReadonlyArray<PackageFilter> = [
  'all',
  'morning',
  'evening',
  'private',
  'buggy',
  'experience',
];

export function PackagesPage() {
  const { language, t } = useLanguage();
  const { packages, siteSettings } = useSiteData();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCategory = searchParams.get('category') as PackageFilter | null;
  const filter: PackageFilter =
    paramCategory && VALID_FILTERS.includes(paramCategory) ? paramCategory : 'all';

  const [query, setQuery] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const closeModalBtnRef = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const setFilter = (nextFilter: PackageFilter) => {
    if (nextFilter === 'all') {
      setSearchParams({}, { state: { preserveScroll: true } });
    } else {
      setSearchParams({ category: nextFilter }, { state: { preserveScroll: true } });
    }
  };

  const toggleCompare = (packageId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(packageId)) {
        return prev.filter((id) => id !== packageId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), packageId];
      }
      return [...prev, packageId];
    });
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = packages.filter((pkg) => {
    const categoryMatch =
      filter === 'all'
        ? true
        : filter === 'morning'
        ? pkg.subCategory === 'Morning Desert Safari'
        : filter === 'evening'
        ? pkg.subCategory === 'Evening Desert Safari'
        : filter === 'private'
        ? pkg.subCategory === 'Private Desert Safari'
        : filter === 'buggy'
        ? pkg.subCategory === 'Dune Buggy' || pkg.id === 'pkg-evening-buggy-2seater'
        : pkg.category === 'experience';

    if (!categoryMatch) return false;
    if (!normalizedQuery) return true;

    const localized = getLocalizedPackage(pkg, language);
    const haystack = [
      pkg.name,
      pkg.shortDescription,
      pkg.subCategory || '',
      localized.name,
      localized.shortDescription,
      localized.subCategory || '',
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  const comparedPackages = compareIds
    .map((id) => packages.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => getLocalizedPackage(p, language));

  useScrollReveal(pageRef, [filter, query, language]);

  useEffect(() => {
    if (!compareModalOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeModalBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompareModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [compareModalOpen]);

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
          <span className="text-[#141210]">{t.nav.packages}</span>
        </nav>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p
              data-scroll-reveal
              className="reveal-3d text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]"
            >
              {t.packagesPage.eyebrow}
            </p>
            <h1
              data-scroll-reveal
              data-reveal-delay="60"
              className="reveal-3d mt-2 font-display text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-semibold leading-[1.18] tracking-tight text-[#141210] [text-wrap:balance]"
            >
              {t.packagesPage.title}
            </h1>
            <p
              data-scroll-reveal
              data-reveal-delay="120"
              className="reveal-3d mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#5D554B]"
            >
              {t.packagesPage.subtitle}
            </p>
          </div>

          <div className="w-full lg:w-80">
            <label htmlFor="package-search-input" className="sr-only">
              {t.packagesPage.searchPlaceholder}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D554B]"
                aria-hidden="true"
              />
              <input
                id="package-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.packagesPage.searchPlaceholder}
                className="w-full rounded-lg border border-[#D2C0A4] bg-white ps-10 pe-3.5 py-2.5 text-sm text-[#141210] placeholder:text-[#5D554B]/70 min-h-[44px]"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label={t.packagesPage.title}
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#F2ECE1] p-1 self-start"
          >
            {(
              [
                { id: 'all', label: t.packagesPage.filterAll },
                { id: 'morning', label: t.packagesPage.filterMorning },
                { id: 'evening', label: t.packagesPage.filterEvening },
                { id: 'private', label: t.packagesPage.filterPrivate },
                { id: 'buggy', label: t.packagesPage.filterBuggy },
                { id: 'experience', label: t.packagesPage.filterExperiences },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#141210] text-white'
                    : 'text-[#5D554B] hover:text-[#141210]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs font-medium text-[#5D554B] tabular-nums">
            <span className="font-semibold text-[#141210]">{filtered.length}</span>{' '}
            {t.packagesPage.packagesShown} · {t.packagesPage.compareLimitNotice}
          </p>
        </div>

        {filtered.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 overflow-x-clip">
            {filtered.map((pkg, idx) => (
              <div
                key={pkg.id}
                data-scroll-reveal
                data-reveal-delay={(idx % 3) * 70}
                className={`${idx % 2 === 0 ? 'reveal-img-left' : 'reveal-img-right'} h-full`}
              >
                <PackageCard
                  pkg={pkg}
                  isCompared={compareIds.includes(pkg.id)}
                  onToggleCompare={toggleCompare}
                />
              </div>
            ))}
          </div>
        ) : (
          <div data-scroll-reveal className="reveal-3d mt-12 rounded-xl border border-[#D2C0A4] bg-white p-10 text-center">
            <p className="font-display text-[1.25rem] sm:text-[1.5rem] font-medium text-[#141210]">
              {t.packagesPage.emptyStateTitle}
            </p>
            <p className="mt-2 text-sm text-[#5D554B]">{t.packagesPage.emptyStateSubtitle}</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#B8531E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer"
            >
              {t.packagesPage.resetFilters}
            </button>
          </div>
        )}
      </div>

      {/* Compact Sticky Comparison Dock (keeps <= 12% mobile viewport footprint) */}
      {comparedPackages.length > 0 && (
        <div className="fixed inset-x-0 bottom-3 z-30 mx-auto max-w-3xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D2C0A4] bg-[#141210] px-4 py-3 text-white shadow-xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <ArrowLeftRight className="h-4 w-4 text-[#E4B36C] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#E4B36C] tabular-nums">
                  {t.packagesPage.compareSelectedTitle} ({comparedPackages.length}/3)
                </p>
                <p className="truncate text-xs text-[#D2C0A4]">
                  {comparedPackages.map((p) => p.name).join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-[#E7DED2] hover:bg-white/10 cursor-pointer"
              >
                {t.common.clearSelection}
              </button>
              <button
                type="button"
                disabled={comparedPackages.length < 2}
                onClick={() => setCompareModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#943F13] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>{t.packagesPage.compareNow}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && comparedPackages.length >= 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/80 p-4 sm:p-6 overflow-y-auto"
          onClick={() => setCompareModalOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl rounded-2xl border border-[#D2C0A4] bg-[#FAF7F2] p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5DAC8] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8531E]">
                  {t.packagesPage.compareModalEyebrow}
                </p>
                <h2
                  id="compare-modal-title"
                  className="mt-1 font-display text-[1.25rem] sm:text-[1.5rem] font-medium text-[#141210]"
                >
                  {t.packagesPage.compareModalTitle}
                </h2>
              </div>
              <button
                ref={closeModalBtnRef}
                type="button"
                onClick={() => setCompareModalOpen(false)}
                aria-label={t.common.close}
                className="rounded-lg border border-[#D2C0A4] bg-white p-2 text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {comparedPackages.map((cPkg) => {
                const cPricing = calculatePackagePricing(cPkg, siteSettings);
                return (
                  <div
                    key={cPkg.id}
                    className="flex flex-col justify-between rounded-xl border border-[#D2C0A4] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-[1.0625rem] sm:text-[1.125rem] font-medium leading-snug text-[#141210]">
                          {cPkg.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => toggleCompare(cPkg.id)}
                          aria-label={t.common.clearSelection}
                          className="text-xs text-[#5D554B] hover:text-[#141210] cursor-pointer"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <dl className="mt-4 space-y-3 border-t border-[#E5DAC8] pt-4 text-xs">
                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                            {t.packagesPage.comparePrice}
                          </dt>
                          <dd className="mt-0.5 text-lg font-semibold text-[#B8531E] tabular-nums">
                            AED {cPricing.finalPrice.toLocaleString('en-US')}{' '}
                            <span className="text-xs font-normal text-[#5D554B]">
                              {cPkg.unitDisplayLabel ||
                                (cPricing.isFixedPackage ? t.common.perVehicle : t.common.perAdult)}
                            </span>
                          </dd>
                        </div>

                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                            {t.packagesPage.compareDuration}
                          </dt>
                          <dd className="mt-0.5 text-[#141210]">{cPkg.duration}</dd>
                        </div>

                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                            {t.packagesPage.comparePickup}
                          </dt>
                          <dd className="mt-0.5 text-[#141210]">{cPkg.pickupTiming}</dd>
                        </div>

                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                            {t.packagesPage.compareVehicle}
                          </dt>
                          <dd className="mt-0.5 text-[#141210]">
                            {cPkg.tourType || '4x4 Safari SUV'}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B]">
                            {t.packagesPage.compareChildPolicy}
                          </dt>
                          <dd className="mt-0.5 text-[#141210]">
                            {cPricing.isFixedPackage
                              ? t.packageDetail.childrenFixedLine
                              : t.packageDetail.childrenPolicyLine}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#5D554B] mb-1.5">
                            {t.packagesPage.compareHighlights}
                          </dt>
                          <dd className="space-y-1.5">
                            {cPkg.cardHighlights.map((hl) => (
                              <span key={hl} className="flex items-start gap-1.5 text-[#221E1A]">
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#116B3C]"
                                  aria-hidden="true"
                                />
                                <span>{hl}</span>
                              </span>
                            ))}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 border-t border-[#E5DAC8] pt-4 flex gap-2">
                      <Link
                        to={`/booking?package=${encodeURIComponent(cPkg.slug)}`}
                        onClick={() => setCompareModalOpen(false)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13]"
                      >
                        <span>{t.packagesPage.compareBook}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
