/**
 * Centralized SEO Utilities & Dynamic Resolution Engine
 * ---------------------------------------------------
 * Pure, dependency-free helper utilities shared by both the browser SPA
 * (`RouteSeoUpdater`) and Node.js server/prerender pipelines (`inject-route-seo`,
 * `prerender-seo.ts`, `server.ts`, `vercel-entry.ts`).
 */

import { SAFARI_PACKAGES, SafariPackage, calculatePackagePricing } from '../config/package-data';
import {
  CATEGORIES_SEO_BY_PARAM,
  CATEGORIES_SEO_REGISTRY,
  type CategoryFilterKey,
  type CategorySeoEntry,
} from './categories.seo';
import { PACKAGES_SEO_BY_ID, PACKAGES_SEO_BY_PATH, type PackageSeoEntry, type PackageSchemaType } from './packages.seo';
import { PAGES_SEO_REGISTRY } from './pages.seo';
import {
  SEO_CONFIG,
  type SeoChangeFrequency,
  type SeoRobotsDirective,
  resolveCanonicalOrigin,
} from './seo.config';

export interface GeneratedPackageSeo {
  title: string;
  description: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  longTailKeywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  canonicalPath: string;
  robots: SeoRobotsDirective;
  schemaTypes: readonly PackageSchemaType[];
  source: 'runtime_override' | 'manual_registry' | 'package_field' | 'auto_generated';
  lastModified: string;
}

export interface SitemapEntry {
  loc: string;
  path: string;
  lastmod: string;
  changefreq: SeoChangeFrequency;
  priority: string;
}

export interface IndexablePackageCandidate extends SafariPackage {
  isPublished?: boolean;
  ogImage?: string;
  updatedAt?: string;
}

export function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function truncateAtWord(text: string, maxLength: number): string {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const candidate = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${candidate.replace(/[.,;:\-–—\s]+$/g, '')}.`;
}

/**
 * Splits a raw URL or pathname into a normalized pathname and URLSearchParams.
 */
export function parseRouteAndSearch(
  rawPathname: string,
  rawSearch?: string
): { cleanPath: string; searchParams: URLSearchParams; categoryParam: CategoryFilterKey | null } {
  const [pathPart, inlineQuery] = String(rawPathname || '/').split('?');
  const combinedQuery = rawSearch
    ? rawSearch.replace(/^\?/, '')
    : inlineQuery || '';
  const searchParams = new URLSearchParams(combinedQuery);

  let normalized = (pathPart || '/').trim().toLowerCase();
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;

  if (normalized === '/' || normalized === '/index.html') {
    return { cleanPath: '/', searchParams, categoryParam: null };
  }

  normalized = normalized
    .replace(/\/+$/, '')
    .replace(/\.html$/, '')
    .replace(/^\/pages(?=\/|$)/, '');

  if (!normalized) normalized = '/';
  if (normalized === '/2-seater-dune-buggy') {
    normalized = '/dune-buggy';
  } else if (normalized === '/private-safari') {
    normalized = '/packages';
    if (!searchParams.get('category')) {
      searchParams.set('category', 'private');
    }
  }

  const rawCategory = (searchParams.get('category') || '').trim().toLowerCase();
  const categoryParam =
    normalized === '/packages' &&
    SEO_CONFIG.indexablePackageCategoryParams.includes(rawCategory)
      ? (rawCategory as CategoryFilterKey)
      : null;

  return { cleanPath: normalized, searchParams, categoryParam };
}

/**
 * Detects private/admin paths or query parameters representing sensitive
 * customer confirmation/receipt views that must never be indexed.
 */
export function isSensitiveRouteOrQuery(cleanPath: string, searchParams?: URLSearchParams): boolean {
  if (
    SEO_CONFIG.excludedRoutePrefixes.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    )
  ) {
    return true;
  }
  if (!searchParams) return false;
  for (const key of searchParams.keys()) {
    const normalizedKey = key.toLowerCase();
    if (SEO_CONFIG.sensitiveQueryParams.includes(normalizedKey)) {
      return true;
    }
  }
  return false;
}

/**
 * Looks up centralized category SEO metadata for `/packages?category=...`.
 */
export function getCategorySeoEntry(
  categoryParam?: CategoryFilterKey | string | null
): CategorySeoEntry | null {
  if (!categoryParam) return null;
  const key = categoryParam.trim().toLowerCase() as CategoryFilterKey;
  return CATEGORIES_SEO_BY_PARAM[key] || null;
}

/**
 * Builds a clean, HTTPS-consistent canonical URL.
 * Strips tracking parameters and preserves ONLY valid `?category=` filter
 * parameters on `/packages`.
 */
export function normalizeCanonicalUrl(
  routePath: string,
  origin?: string | null,
  categoryParam?: CategoryFilterKey | null
): string {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const { cleanPath } = parseRouteAndSearch(routePath);
  if (cleanPath === '/packages' && categoryParam && CATEGORIES_SEO_BY_PARAM[categoryParam]) {
    return `${safeOrigin}/packages?category=${encodeURIComponent(categoryParam)}`;
  }
  return `${safeOrigin}${cleanPath === '/' ? '/' : cleanPath}`;
}

/**
 * Resolves a site-relative or absolute image URL against the canonical HTTPS origin.
 */
export function resolveSeoImageUrl(imagePathOrUrl: string | undefined, origin?: string | null): string {
  const raw = String(imagePathOrUrl || SEO_CONFIG.defaultOgImage).trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const safeOrigin = resolveCanonicalOrigin(origin);
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${safeOrigin}${normalizedPath}`;
}

/**
 * Replaces dynamic `{token}` placeholders with verified live values.
 */
export function interpolateSeoTokens(
  template: string,
  tokens: Record<string, string | number | undefined>
): string {
  return String(template || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, key: string) => {
    const val = tokens[key];
    return val !== undefined && val !== null ? String(val) : '';
  });
}

/**
 * Returns live pricing tokens used by page SEO templates.
 */
export function getGlobalPriceTokens(
  packages: readonly SafariPackage[] = SAFARI_PACKAGES,
  brandName: string = SEO_CONFIG.siteName
): Record<string, string> {
  const eveningPkg = packages.find((p) => p.id === 'pkg-evening-safari');
  const morningPkg = packages.find((p) => p.id === 'pkg-morning-safari');
  const eveningAed = eveningPkg ? calculatePackagePricing(eveningPkg).finalPrice : 115;
  const morningAed = morningPkg ? calculatePackagePricing(morningPkg).finalPrice : 140;
  return {
    brand: brandName,
    eveningAed: eveningAed.toLocaleString('en-US'),
    morningAed: morningAed.toLocaleString('en-US'),
  };
}

/**
 * Checks whether a package is eligible for public indexing and sitemap inclusion.
 */
export function isPackageIndexable(pkg?: IndexablePackageCandidate | null): boolean {
  if (!pkg) return false;
  if (pkg.isPublished === false) return false;
  if (!pkg.routePath && !pkg.slug) return false;
  const { cleanPath } = parseRouteAndSearch(pkg.routePath || `/${pkg.slug}`);
  if (isSensitiveRouteOrQuery(cleanPath)) return false;
  return cleanPath !== '/';
}

/**
 * Extracts genuine, service-accurate keyword suggestions from a package's real
 * name, category, and inclusions (never inventing services or claims).
 */
export function deriveKeywordsFromPackage(pkg: SafariPackage): {
  primaryKeyword: string;
  secondaryKeywords: string[];
  longTailKeywords: string[];
} {
  const nameClean = String(pkg.name || 'Desert Safari').replace(/\s+/g, ' ').trim();
  const hasDubai = /\bdubai\b/i.test(nameClean);
  const primaryKeyword = hasDubai ? nameClean : `${nameClean} Dubai`;

  const secondarySet = new Set<string>();
  if (pkg.subCategory) {
    secondarySet.add(
      /\bdubai\b/i.test(pkg.subCategory) ? pkg.subCategory : `${pkg.subCategory} Dubai`
    );
  }
  const haystack = [
    pkg.name,
    pkg.shortDescription,
    ...(pkg.includedActivities || []),
    pkg.tourType || '',
  ]
    .join(' ')
    .toLowerCase();

  if (/bbq|barbecue|dinner/.test(haystack)) secondarySet.add('Evening Desert Safari with BBQ Dinner');
  if (/quad|atv/.test(haystack)) secondarySet.add('Quad Biking Dubai');
  if (/buggy/.test(haystack)) secondarySet.add('Dubai Dune Buggy Adventure');
  if (/camel/.test(haystack)) secondarySet.add('Camel Riding Dubai');
  if (/sandboard/.test(haystack)) secondarySet.add('Sandboarding Dubai');
  if (/private/.test(haystack)) secondarySet.add('Private Desert Safari Dubai');
  if (/vip|luxury/.test(haystack)) secondarySet.add('Luxury Desert Safari Dubai');
  if (/morning|sunrise/.test(haystack)) secondarySet.add('Morning Desert Safari Dubai');
  if (/evening|sunset/.test(haystack)) secondarySet.add('Evening Desert Safari Dubai');
  if (/pickup|transfer/.test(haystack)) secondarySet.add('Dubai Desert Safari with Hotel Pickup');
  if (/lahbab|red dune/.test(haystack)) secondarySet.add('Red Dunes Safari Dubai');

  secondarySet.delete(primaryKeyword);
  const secondaryKeywords = Array.from(secondarySet).slice(0, 5);

  const longTailKeywords: string[] = [];
  if (pkg.duration) {
    longTailKeywords.push(`${primaryKeyword} ${pkg.duration.toLowerCase()}`.replace(/\s+/g, ' ').trim());
  }
  const firstActivity = (pkg.includedActivities || [])[0];
  if (firstActivity) {
    longTailKeywords.push(`${primaryKeyword} with ${truncateAtWord(firstActivity, 45).replace(/\.$/, '')}`);
  }
  if (/pickup|transfer/.test(haystack)) {
    longTailKeywords.push(`book ${primaryKeyword} with hotel pickup`);
  }

  return {
    primaryKeyword,
    secondaryKeywords,
    longTailKeywords: longTailKeywords.slice(0, 3),
  };
}

/**
 * Automatically generates complete, non-duplicate SEO metadata for newly added
 * or updated packages when no manual override is present.
 */
export function generateDynamicPackageSeo(
  pkg: IndexablePackageCandidate,
  brandName: string = SEO_CONFIG.siteName,
  takenTitles?: Set<string>
): GeneratedPackageSeo {
  const pricing = calculatePackagePricing(pkg);
  const priceLabel = pricing.finalPrice > 0 ? `AED ${pricing.finalPrice.toLocaleString('en-US')}` : '';
  const nameClean = String(pkg.name || 'Dubai Desert Tour').replace(/\s+/g, ' ').trim();
  const withLocation = /\bdubai\b/i.test(nameClean) ? nameClean : `${nameClean} Dubai`;

  let title = priceLabel ? `${withLocation} – ${priceLabel}` : `${withLocation} – ${brandName}`;
  if (title.length > SEO_CONFIG.titleMaxLength) {
    title = priceLabel
      ? `${truncateAtWord(withLocation, SEO_CONFIG.titleMaxLength - priceLabel.length - 4).replace(/\.$/, '')} – ${priceLabel}`
      : truncateAtWord(withLocation, SEO_CONFIG.titleMaxLength).replace(/\.$/, '');
  }

  if (takenTitles && takenTitles.has(title.toLowerCase()) && pkg.duration) {
    const disambiguated = truncateAtWord(
      `${withLocation} (${pkg.duration.split('(')[0].trim()})`,
      SEO_CONFIG.titleMaxLength
    ).replace(/\.$/, '');
    title = disambiguated;
  }

  const baseDesc = String(pkg.shortDescription || pkg.fullDescription || '').replace(/\s+/g, ' ').trim();
  const inclusionsSummary = (pkg.includedActivities || []).slice(0, 3).join(', ');
  let rawDescription = '';

  if (baseDesc) {
    rawDescription = priceLabel
      ? `Book ${withLocation} from ${priceLabel}. ${baseDesc}`
      : `Book ${withLocation}. ${baseDesc}`;
  } else if (inclusionsSummary) {
    rawDescription = `Book ${withLocation}${priceLabel ? ` from ${priceLabel}` : ''}. Includes ${inclusionsSummary}.`;
  } else {
    rawDescription = `Book ${withLocation}${priceLabel ? ` from ${priceLabel}` : ''} with ${brandName}. Explore Lahbab red dunes, duration details, and online booking.`;
  }

  const description = truncateAtWord(rawDescription, SEO_CONFIG.descriptionMaxLength);
  const derivedKeywords = deriveKeywordsFromPackage(pkg);
  const { cleanPath } = parseRouteAndSearch(pkg.routePath || `/${pkg.slug}`);
  const lastModified =
    pkg.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(pkg.updatedAt)
      ? pkg.updatedAt.slice(0, 10)
      : SEO_CONFIG.defaultLastModified;

  return {
    title,
    description,
    primaryKeyword: derivedKeywords.primaryKeyword,
    secondaryKeywords: derivedKeywords.secondaryKeywords,
    longTailKeywords: derivedKeywords.longTailKeywords,
    ogTitle: title,
    ogDescription: description,
    ogImage: pkg.ogImage || pkg.coverImage || SEO_CONFIG.defaultOgImage,
    ogImageAlt: pkg.coverAlt || `${withLocation} experience in Dubai`,
    canonicalPath: cleanPath,
    robots: isPackageIndexable(pkg) ? 'index, follow' : 'noindex, nofollow',
    schemaTypes:
      pkg.category === 'experience' ? ['Service', 'Product'] : ['Service', 'TouristTrip', 'Product'],
    source: 'auto_generated',
    lastModified,
  };
}

/**
 * Resolves final SEO metadata for a package following the strict override order:
 * 1. Runtime/admin SEO override (`runtimeOverride`)
 * 2. Manual centralized registry (`src/seo/packages.seo.ts`)
 * 3. Package's own `seoTitle` / `seoDescription` fields
 * 4. Automatic SEO generation (`generateDynamicPackageSeo`)
 */
export function resolvePackageSeo(
  pkg: IndexablePackageCandidate,
  options?: {
    brandName?: string;
    runtimeOverride?: { title?: string; description?: string; ogImage?: string };
    takenTitles?: Set<string>;
  }
): GeneratedPackageSeo {
  const brandName = options?.brandName || SEO_CONFIG.siteName;
  const pricing = calculatePackagePricing(pkg);
  const tokens: Record<string, string | number> = {
    brand: brandName,
    name: pkg.name,
    price: pricing.finalPrice.toLocaleString('en-US'),
    originalPrice: pricing.originalPrice.toLocaleString('en-US'),
    discount: pricing.discountPercentage,
    duration: pkg.duration || '',
  };

  const manual: PackageSeoEntry | undefined =
    PACKAGES_SEO_BY_ID[pkg.id] || PACKAGES_SEO_BY_PATH[pkg.routePath];
  const auto = generateDynamicPackageSeo(pkg, brandName, options?.takenTitles);
  const indexable = isPackageIndexable(pkg);

  const hasRuntimeTitle = Boolean(options?.runtimeOverride?.title?.trim());
  const hasRuntimeDesc = Boolean(options?.runtimeOverride?.description?.trim());
  const hasManualTitle = Boolean(manual?.title?.trim());
  const hasManualDesc = Boolean(manual?.description?.trim());
  const hasPkgTitle = Boolean(pkg.seoTitle?.trim());
  const hasPkgDesc = Boolean(pkg.seoDescription?.trim());

  const title = hasRuntimeTitle
    ? options!.runtimeOverride!.title!.trim()
    : hasManualTitle
    ? interpolateSeoTokens(manual!.title, tokens)
    : hasPkgTitle
    ? pkg.seoTitle.trim()
    : auto.title;

  const description = hasRuntimeDesc
    ? options!.runtimeOverride!.description!.trim()
    : hasManualDesc
    ? interpolateSeoTokens(manual!.description, tokens)
    : hasPkgDesc
    ? pkg.seoDescription.trim()
    : auto.description;

  const ogTitle = hasRuntimeTitle
    ? title
    : manual?.ogTitle
    ? interpolateSeoTokens(manual.ogTitle, tokens)
    : title;

  const ogDescription = hasRuntimeDesc
    ? description
    : manual?.ogDescription
    ? interpolateSeoTokens(manual.ogDescription, tokens)
    : description;

  const ogImage =
    options?.runtimeOverride?.ogImage ||
    manual?.ogImage ||
    pkg.ogImage ||
    pkg.coverImage ||
    SEO_CONFIG.defaultOgImage;

  const ogImageAlt = manual?.ogImageAlt || pkg.coverAlt || auto.ogImageAlt;

  const source: GeneratedPackageSeo['source'] =
    hasRuntimeTitle || hasRuntimeDesc
      ? 'runtime_override'
      : hasManualTitle || hasManualDesc
      ? 'manual_registry'
      : hasPkgTitle || hasPkgDesc
      ? 'package_field'
      : 'auto_generated';

  return {
    title,
    description,
    primaryKeyword: manual?.primaryKeyword || auto.primaryKeyword,
    secondaryKeywords: manual ? [...manual.secondaryKeywords] : auto.secondaryKeywords,
    longTailKeywords: manual ? [...manual.longTailKeywords] : auto.longTailKeywords,
    ogTitle,
    ogDescription,
    ogImage,
    ogImageAlt,
    canonicalPath: manual?.canonicalPath || auto.canonicalPath,
    robots: indexable ? manual?.robots || 'index, follow' : 'noindex, nofollow',
    schemaTypes: manual?.schemaTypes || auto.schemaTypes,
    source,
    lastModified: manual?.lastModified || auto.lastModified,
  };
}

/**
 * Generates deduplicated, HTTPS-consistent sitemap entries covering:
 * - Static indexable pages (`pages.seo.ts`)
 * - Category filter views (`categories.seo.ts`)
 * - All indexable packages (including newly added dynamic packages, excluding unpublished)
 */
export function buildSitemapEntries(
  origin?: string | null,
  packages: readonly IndexablePackageCandidate[] = SAFARI_PACKAGES
): SitemapEntry[] {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const seenLocs = new Set<string>();
  const entries: SitemapEntry[] = [];

  const pushEntry = (
    path: string,
    priority: string,
    changefreq: SeoChangeFrequency,
    lastmod: string
  ) => {
    const loc = path.includes('?category=')
      ? `${safeOrigin}${path}`
      : normalizeCanonicalUrl(path, safeOrigin);
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push({ loc, path, lastmod, changefreq, priority });
  };

  for (const page of PAGES_SEO_REGISTRY) {
    if (!page.includeInSitemap || page.robots !== 'index, follow') continue;
    pushEntry(page.canonicalPath, page.sitemapPriority, page.changefreq, page.lastModified);
  }

  for (const category of CATEGORIES_SEO_REGISTRY) {
    if (!category.includeInSitemap || category.robots !== 'index, follow') continue;
    pushEntry(
      category.canonicalPath,
      category.sitemapPriority,
      category.changefreq,
      category.lastModified
    );
  }

  for (const pkg of packages) {
    if (!isPackageIndexable(pkg)) continue;
    const manual = PACKAGES_SEO_BY_ID[pkg.id] || PACKAGES_SEO_BY_PATH[pkg.routePath];
    const path = manual?.canonicalPath || parseRouteAndSearch(pkg.routePath || `/${pkg.slug}`).cleanPath;
    const priority = manual?.sitemapPriority || (pkg.category === 'safari' ? '0.9' : '0.85');
    const changefreq = manual?.changefreq || 'weekly';
    const lastmod =
      manual?.lastModified ||
      (pkg.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(pkg.updatedAt)
        ? pkg.updatedAt.slice(0, 10)
        : SEO_CONFIG.defaultLastModified);
    pushEntry(path, priority, changefreq, lastmod);
  }

  return entries;
}

/**
 * Renders valid UTF-8 XML sitemap string for `/sitemap.xml` and static builds.
 */
export function buildSitemapXml(
  origin?: string | null,
  packages: readonly IndexablePackageCandidate[] = SAFARI_PACKAGES
): string {
  const entries = buildSitemapEntries(origin, packages);
  const urlNodes = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${escapeXml(entry.changefreq)}</changefreq>\n    <priority>${escapeXml(entry.priority)}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
}

/**
 * Generates clean robots.txt pointing crawlers to the canonical HTTPS sitemap.
 * Note: robots.txt directives are NOT substitutes for authentication.
 */
export function buildRobotsTxt(origin?: string | null): string {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const disallowLines = SEO_CONFIG.robotsDisallowPaths
    .map((path) => `Disallow: ${path}`)
    .join('\n');
  return `User-agent: *\nAllow: /\n${disallowLines}\n\nSitemap: ${safeOrigin}/sitemap.xml\n`;
}
