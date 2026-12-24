/**
 * Unified Route SEO Resolver
 * --------------------------
 * Connects the centralized SEO registry (`seo.config.ts`, `pages.seo.ts`,
 * `categories.seo.ts`, `packages.seo.ts`, and `seo.utils.ts`) to both server
 * HTML injection (`inject-route-seo.ts`, `prerender-seo.ts`) and client-side
 * navigation updates (`RouteSeoUpdater.tsx`).
 *
 * Strictly preserves existing API exports (`RouteSeoOverride`, `RouteSeoOptions`,
 * `RouteSeoMeta`, `getRouteSeoMeta`).
 */

import { CONTACT_CONFIG, ContactConfig } from '../config/contact-config';
import { SAFARI_PACKAGES, SafariPackage, calculatePackagePricing } from '../config/package-data';
import { GENERAL_FAQS } from '../config/website-config';
import { PAGES_SEO_BY_PATH } from './pages.seo';
import { SEO_CONFIG, resolveCanonicalOrigin, type SeoRobotsDirective } from './seo.config';
import {
  getCategorySeoEntry,
  getGlobalPriceTokens,
  interpolateSeoTokens,
  isPackageIndexable,
  isSensitiveRouteOrQuery,
  normalizeCanonicalUrl,
  parseRouteAndSearch,
  resolvePackageSeo,
  resolveSeoImageUrl,
  type IndexablePackageCandidate,
} from './seo.utils';

export interface RouteSeoOverride {
  path: string;
  title: string;
  description: string;
  ogImage?: string;
}

export interface RouteSeoOptions {
  packages?: SafariPackage[];
  settings?: Partial<ContactConfig> & { logoUrl?: string };
  seoOverrides?: RouteSeoOverride[];
  faqs?: { question: string; answer: string }[];
  /** Optional query string (e.g. `?category=morning` or `?ref=...`). */
  search?: string;
}

export interface RouteSeoMeta {
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  ogType: 'website' | 'product';
  robots: SeoRobotsDirective;
  breadcrumbName: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  longTailKeywords?: string[];
  isNotFound?: boolean;
  jsonLd: Record<string, unknown>[];
}

function buildCoreEntitySchemas(
  settings: ContactConfig & { logoUrl?: string },
  siteUrl: string,
  packages: readonly SafariPackage[],
  includeWebSiteNode: boolean
): Record<string, unknown>[] {
  const orgId = `${siteUrl}/#organization`;
  const agencyId = `${siteUrl}/#travelagency`;
  const websiteId = `${siteUrl}/#website`;
  const logoAbs =
    settings.logoUrl && /^https?:\/\//i.test(settings.logoUrl)
      ? settings.logoUrl
      : resolveSeoImageUrl(SEO_CONFIG.defaultOgImage, siteUrl);

  const sameAs = Object.values(settings.socialLinks).filter(Boolean);
  const indexablePriced = packages
    .filter((p) => isPackageIndexable(p))
    .map((p) => calculatePackagePricing(p).finalPrice)
    .filter((price) => Number.isFinite(price) && price > 0);
  const minAed = indexablePriced.length > 0 ? Math.min(...indexablePriced) : 115;
  const maxAed = indexablePriced.length > 0 ? Math.max(...indexablePriced) : 1480;

  const nodes: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': orgId,
      name: settings.brandName,
      url: siteUrl,
      logo: logoAbs,
      foundingDate: '2017',
      email: settings.businessEmail,
      telephone: settings.phoneNumber,
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': ['TravelAgency', 'LocalBusiness'],
      '@id': agencyId,
      name: settings.brandName,
      url: siteUrl,
      image: logoAbs,
      email: settings.businessEmail,
      telephone: settings.phoneNumber,
      parentOrganization: { '@id': orgId },
      priceRange: `AED ${minAed.toLocaleString('en-US')} - AED ${maxAed.toLocaleString('en-US')}`,
      areaServed: [
        { '@type': 'City', name: 'Dubai' },
        { '@type': 'Country', name: 'United Arab Emirates' },
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.locationLabel,
        addressLocality: 'Dubai',
        addressRegion: 'Dubai',
        addressCountry: 'AE',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          opens: '06:00',
          closes: '23:00',
        },
      ],
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  ];

  if (includeWebSiteNode) {
    nodes.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': websiteId,
      url: siteUrl,
      name: settings.brandName,
      inLanguage: SEO_CONFIG.language,
      publisher: { '@id': orgId },
    });
  }

  return nodes;
}

function buildBreadcrumbSchema(
  siteUrl: string,
  canonicalUrl: string,
  items: { name: string; path: string }[]
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((item, idx) => {
      const { cleanPath, categoryParam } = parseRouteAndSearch(item.path);
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: normalizeCanonicalUrl(cleanPath, siteUrl, categoryParam),
      };
    }),
  };
}

function buildWebPageSchema(params: {
  siteUrl: string;
  canonicalUrl: string;
  schemaType: string;
  title: string;
  description: string;
  ogImageAbs: string;
  lastModified?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': params.schemaType,
    '@id': `${params.canonicalUrl}#webpage`,
    url: params.canonicalUrl,
    name: params.title,
    description: params.description,
    inLanguage: SEO_CONFIG.language,
    isPartOf: { '@id': `${params.siteUrl}/#website` },
    about: { '@id': `${params.siteUrl}/#travelagency` },
    breadcrumb: { '@id': `${params.canonicalUrl}#breadcrumb` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: params.ogImageAbs,
    },
    ...(params.lastModified ? { dateModified: params.lastModified } : {}),
  };
}

function buildFaqSchema(
  canonicalUrl: string,
  faqs: readonly { question: string; answer: string }[]
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

export function getRouteSeoMeta(pathname: string, options?: RouteSeoOptions): RouteSeoMeta {
  const { cleanPath, searchParams, categoryParam } = parseRouteAndSearch(pathname, options?.search);

  const mergedSettings: ContactConfig & { logoUrl?: string } = {
    ...CONTACT_CONFIG,
    ...options?.settings,
    socialLinks: {
      ...CONTACT_CONFIG.socialLinks,
      ...(options?.settings?.socialLinks || {}),
    },
  };

  const siteUrl = resolveCanonicalOrigin(mergedSettings.websiteUrl || CONTACT_CONFIG.websiteUrl);
  const packages: IndexablePackageCandidate[] =
    options?.packages && options.packages.length > 0 ? options.packages : SAFARI_PACKAGES;
  const faqs = options?.faqs && options.faqs.length > 0 ? options.faqs : GENERAL_FAQS;
  const priceTokens = getGlobalPriceTokens(packages, mergedSettings.brandName);
  const fullOverrideKey = categoryParam ? `/packages?category=${categoryParam}` : cleanPath;
  const runtimeOverride =
    options?.seoOverrides?.find((o) => o.path === fullOverrideKey) ||
    options?.seoOverrides?.find((o) => o.path === cleanPath);

  // Admin & sensitive query views (e.g. /booking?ref=...) are strictly noindex, nofollow
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    const canonicalUrl = normalizeCanonicalUrl(cleanPath, siteUrl);
    return {
      path: cleanPath,
      canonicalUrl,
      title: `Admin Portal – ${mergedSettings.brandName}`,
      description: 'Restricted administration portal.',
      ogTitle: `Admin Portal – ${mergedSettings.brandName}`,
      ogDescription: 'Restricted administration portal.',
      ogImage: SEO_CONFIG.defaultOgImage,
      ogImageAlt: SEO_CONFIG.defaultOgImageAlt,
      ogType: 'website',
      robots: 'noindex, nofollow',
      breadcrumbName: 'Admin',
      jsonLd: [],
    };
  }

  const isSensitiveBookingQuery =
    cleanPath === '/booking' && isSensitiveRouteOrQuery(cleanPath, searchParams);

  // Category filter views on /packages?category=...
  if (cleanPath === '/packages' && categoryParam) {
    const categoryEntry = getCategorySeoEntry(categoryParam);
    if (categoryEntry) {
      const canonicalUrl = normalizeCanonicalUrl('/packages', siteUrl, categoryParam);
      const title = runtimeOverride?.title || interpolateSeoTokens(categoryEntry.title, priceTokens);
      const description =
        runtimeOverride?.description || interpolateSeoTokens(categoryEntry.description, priceTokens);
      const ogTitle = runtimeOverride?.title || categoryEntry.ogTitle || title;
      const ogDescription = runtimeOverride?.description || categoryEntry.ogDescription || description;
      const ogImage = runtimeOverride?.ogImage || categoryEntry.ogImage;
      const ogImageAbs = resolveSeoImageUrl(ogImage, siteUrl);
      const breadcrumbs = [
        { name: 'Home', path: '/' },
        { name: 'Safari Packages', path: '/packages' },
        { name: categoryEntry.breadcrumbName, path: categoryEntry.canonicalPath },
      ];

      return {
        path: categoryEntry.canonicalPath,
        canonicalUrl,
        title,
        description,
        ogTitle,
        ogDescription,
        ogImage,
        ogImageAlt: categoryEntry.ogImageAlt,
        ogType: 'website',
        robots: categoryEntry.robots,
        breadcrumbName: categoryEntry.breadcrumbName,
        primaryKeyword: categoryEntry.primaryKeyword,
        secondaryKeywords: [...categoryEntry.secondaryKeywords],
        longTailKeywords: [...categoryEntry.longTailKeywords],
        jsonLd: [
          ...buildCoreEntitySchemas(mergedSettings, siteUrl, packages, false),
          buildBreadcrumbSchema(siteUrl, canonicalUrl, breadcrumbs),
          buildWebPageSchema({
            siteUrl,
            canonicalUrl,
            schemaType: 'CollectionPage',
            title,
            description,
            ogImageAbs,
            lastModified: categoryEntry.lastModified,
          }),
        ],
      };
    }
  }

  // Static pages registry lookup
  const staticEntry = PAGES_SEO_BY_PATH[cleanPath];
  if (staticEntry) {
    const canonicalUrl = normalizeCanonicalUrl(staticEntry.canonicalPath, siteUrl);
    const title = runtimeOverride?.title || interpolateSeoTokens(staticEntry.title, priceTokens);
    const description =
      runtimeOverride?.description || interpolateSeoTokens(staticEntry.description, priceTokens);
    const ogTitle =
      runtimeOverride?.title ||
      (staticEntry.ogTitle ? interpolateSeoTokens(staticEntry.ogTitle, priceTokens) : title);
    const ogDescription =
      runtimeOverride?.description ||
      (staticEntry.ogDescription
        ? interpolateSeoTokens(staticEntry.ogDescription, priceTokens)
        : description);
    const ogImage = runtimeOverride?.ogImage || staticEntry.ogImage;
    const ogImageAbs = resolveSeoImageUrl(ogImage, siteUrl);
    const robots: SeoRobotsDirective = isSensitiveBookingQuery
      ? 'noindex, nofollow'
      : staticEntry.robots;

    const breadcrumbs =
      cleanPath === '/'
        ? [{ name: 'Home', path: '/' }]
        : [
            { name: 'Home', path: '/' },
            { name: staticEntry.breadcrumbName, path: staticEntry.canonicalPath },
          ];

    const hasDedicatedFaqSchema =
      !isSensitiveBookingQuery && (cleanPath === '/' || cleanPath === '/faq') && faqs.length > 0;

    const schemas: Record<string, unknown>[] = isSensitiveBookingQuery
      ? []
      : [
          ...buildCoreEntitySchemas(mergedSettings, siteUrl, packages, cleanPath === '/'),
          buildBreadcrumbSchema(siteUrl, canonicalUrl, breadcrumbs),
          buildWebPageSchema({
            siteUrl,
            canonicalUrl,
            schemaType:
              staticEntry.schemaType === 'FAQPage' && hasDedicatedFaqSchema
                ? 'WebPage'
                : staticEntry.schemaType,
            title,
            description,
            ogImageAbs,
            lastModified: staticEntry.lastModified,
          }),
        ];

    if (hasDedicatedFaqSchema) {
      schemas.push(buildFaqSchema(canonicalUrl, faqs));
    }

    return {
      path: staticEntry.canonicalPath,
      canonicalUrl,
      title,
      description,
      ogTitle,
      ogDescription,
      ogImage,
      ogImageAlt: staticEntry.ogImageAlt,
      ogType: 'website',
      robots,
      breadcrumbName: staticEntry.breadcrumbName,
      primaryKeyword: staticEntry.primaryKeyword,
      secondaryKeywords: [...staticEntry.secondaryKeywords],
      longTailKeywords: [...staticEntry.longTailKeywords],
      jsonLd: schemas,
    };
  }

  // Dynamic & existing package detail pages (supports manual overrides + automatic SEO generation)
  const matchedPkg = packages.find(
    (p) => p.routePath.toLowerCase() === cleanPath || `/${p.slug.toLowerCase()}` === cleanPath
  );
  if (matchedPkg) {
    const takenTitles = new Set<string>();
    const pkgSeo = resolvePackageSeo(matchedPkg, {
      brandName: mergedSettings.brandName,
      runtimeOverride,
      takenTitles,
    });
    const canonicalUrl = normalizeCanonicalUrl(pkgSeo.canonicalPath, siteUrl);
    const ogImageAbs = resolveSeoImageUrl(pkgSeo.ogImage, siteUrl);
    const indexable = isPackageIndexable(matchedPkg);

    if (!indexable) {
      return {
        path: pkgSeo.canonicalPath,
        canonicalUrl,
        title: pkgSeo.title,
        description: pkgSeo.description,
        ogTitle: pkgSeo.ogTitle,
        ogDescription: pkgSeo.ogDescription,
        ogImage: pkgSeo.ogImage,
        ogImageAlt: pkgSeo.ogImageAlt,
        ogType: 'website',
        robots: 'noindex, nofollow',
        breadcrumbName: matchedPkg.name,
        jsonLd: [],
      };
    }

    const pricing = calculatePackagePricing(matchedPkg);
    const parentName = matchedPkg.category === 'safari' ? 'Safari Packages' : 'Desert Experiences';
    const parentPath = matchedPkg.category === 'safari' ? '/packages' : '/packages?category=experience';

    const offerSchema: Record<string, unknown> = {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'AED',
      price: String(pricing.finalPrice),
      availability: 'https://schema.org/InStock',
      seller: { '@id': `${siteUrl}/#travelagency` },
    };
    if (matchedPkg.includedPersons && matchedPkg.includedPersons > 0) {
      offerSchema.eligibleQuantity = {
        '@type': 'QuantitativeValue',
        value: matchedPkg.includedPersons,
        unitText: 'persons',
      };
    }

    const schemas: Record<string, unknown>[] = [
      ...buildCoreEntitySchemas(mergedSettings, siteUrl, packages, false),
      buildBreadcrumbSchema(siteUrl, canonicalUrl, [
        { name: 'Home', path: '/' },
        { name: parentName, path: parentPath },
        { name: matchedPkg.name, path: pkgSeo.canonicalPath },
      ]),
      buildWebPageSchema({
        siteUrl,
        canonicalUrl,
        schemaType: 'ItemPage',
        title: pkgSeo.title,
        description: pkgSeo.description,
        ogImageAbs,
        lastModified: pkgSeo.lastModified,
      }),
    ];

    if (pkgSeo.schemaTypes.includes('Service')) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${canonicalUrl}#service`,
        name: matchedPkg.name,
        serviceType:
          matchedPkg.subCategory ||
          (matchedPkg.category === 'safari' ? 'Desert Safari Tour' : 'Desert Activity'),
        description: pkgSeo.description,
        provider: { '@id': `${siteUrl}/#travelagency` },
        areaServed: {
          '@type': 'City',
          name: 'Dubai',
        },
        url: canonicalUrl,
        image: ogImageAbs,
        offers: offerSchema,
      });
    }

    if (pkgSeo.schemaTypes.includes('Product')) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': `${canonicalUrl}#product`,
        name: matchedPkg.name,
        sku: matchedPkg.id,
        category:
          matchedPkg.subCategory ||
          (matchedPkg.category === 'safari' ? 'Desert Safari' : 'Desert Activity'),
        description: matchedPkg.shortDescription || pkgSeo.description,
        image: ogImageAbs,
        brand: {
          '@type': 'Brand',
          name: mergedSettings.brandName,
        },
        offers: offerSchema,
      });
    }

    if (pkgSeo.schemaTypes.includes('TouristTrip')) {
      const tripSchema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        '@id': `${canonicalUrl}#trip`,
        name: matchedPkg.name,
        description: pkgSeo.description,
        provider: { '@id': `${siteUrl}/#travelagency` },
        touristType: ['Tourists', 'Couples', 'Families', 'Adventure travelers'],
        offers: offerSchema,
      };
      if (matchedPkg.itinerary && matchedPkg.itinerary.length > 0) {
        tripSchema.itinerary = {
          '@type': 'ItemList',
          numberOfItems: matchedPkg.itinerary.length,
          itemListElement: matchedPkg.itinerary.map((stop, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: `${stop.time}: ${stop.activity}`,
          })),
        };
      }
      schemas.push(tripSchema);
    }

    if (matchedPkg.faqs && matchedPkg.faqs.length > 0) {
      schemas.push(buildFaqSchema(canonicalUrl, matchedPkg.faqs));
    }

    return {
      path: pkgSeo.canonicalPath,
      canonicalUrl,
      title: pkgSeo.title,
      description: pkgSeo.description,
      ogTitle: pkgSeo.ogTitle,
      ogDescription: pkgSeo.ogDescription,
      ogImage: pkgSeo.ogImage,
      ogImageAlt: pkgSeo.ogImageAlt,
      ogType: 'product',
      robots: pkgSeo.robots,
      breadcrumbName: matchedPkg.name,
      primaryKeyword: pkgSeo.primaryKeyword,
      secondaryKeywords: pkgSeo.secondaryKeywords,
      longTailKeywords: pkgSeo.longTailKeywords,
      jsonLd: schemas,
    };
  }

  // Safe 404 fallback
  const canonicalUrl = normalizeCanonicalUrl(cleanPath || '/', siteUrl);
  return {
    path: cleanPath || '/',
    canonicalUrl,
    title: `Page Not Found (404) – ${mergedSettings.brandName}`,
    description:
      'The requested page or safari route could not be found. Browse our Dubai Desert Safari packages or contact our reservations team.',
    ogTitle: `Page Not Found – ${mergedSettings.brandName}`,
    ogDescription:
      'The requested page could not be found. Explore our Morning, Evening, Private, and Dune Buggy Dubai desert safari tours.',
    ogImage: SEO_CONFIG.defaultOgImage,
    ogImageAlt: SEO_CONFIG.defaultOgImageAlt,
    ogType: 'website',
    robots: 'noindex, nofollow',
    breadcrumbName: '404 Not Found',
    isNotFound: true,
    jsonLd: [],
  };
}
