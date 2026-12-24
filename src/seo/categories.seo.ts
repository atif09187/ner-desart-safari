/**
 * Centralized Safari Category SEO Registry
 * ----------------------------------------
 * Covers all existing category filter views on `/packages?category=...`.
 * Does NOT create new routes — maps cleanly to existing query filters used
 * by homepage category cards and PackagesPage tabs.
 */

import { IMAGE_ASSETS } from '../config/image-config';
import type { SeoChangeFrequency, SeoRobotsDirective } from './seo.config';

export type CategoryFilterKey = 'morning' | 'evening' | 'private' | 'buggy' | 'experience';

export interface CategorySeoEntry {
  /** Stable category identifier. */
  categoryId: string;
  /** Matches the existing `?category=<filterParam>` value in PackagesPage. */
  filterParam: CategoryFilterKey;
  /** Existing navigable URL for this category view. */
  routePath: string;
  /** Unique SEO title (30–60 chars recommended). */
  title: string;
  /** Unique meta description (120–160 chars recommended). */
  description: string;
  /** Primary editorial focus keyword. */
  primaryKeyword: string;
  /** Supporting secondary keywords. */
  secondaryKeywords: readonly string[];
  /** Long-tail commercial search phrases. */
  longTailKeywords: readonly string[];
  /** Open Graph title. */
  ogTitle?: string;
  /** Open Graph description. */
  ogDescription?: string;
  /** Social sharing image path. */
  ogImage: string;
  /** Descriptive ALT text for social sharing image. */
  ogImageAlt: string;
  /** Canonical path (includes valid `?category=` filter). */
  canonicalPath: string;
  /** Search engine indexing directive. */
  robots: SeoRobotsDirective;
  /** Short BreadcrumbList display name. */
  breadcrumbName: string;
  /** Whether to include in sitemap.xml. */
  includeInSitemap: boolean;
  /** Sitemap priority. */
  sitemapPriority: string;
  /** Sitemap change frequency. */
  changefreq: SeoChangeFrequency;
  /** Last meaningful SEO update date (YYYY-MM-DD). */
  lastModified: string;
}

export const CATEGORIES_SEO_REGISTRY: ReadonlyArray<CategorySeoEntry> = [
  {
    categoryId: 'cat-morning',
    filterParam: 'morning',
    routePath: '/packages?category=morning',
    title: 'Morning Desert Safari Dubai – Red Dunes & Quad Tours',
    description:
      'Compare Morning Desert Safari Dubai tours with Lahbab red dune bashing, sandboarding, camel trekking, or quad biking and early hotel pickup from 7:30 AM.',
    primaryKeyword: 'Morning Desert Safari Dubai',
    secondaryKeywords: [
      'Red Dunes Safari Dubai',
      'Morning Dune Bashing Dubai',
      'Morning Quad Biking Dubai',
      'Camel Trekking Dubai',
    ],
    longTailKeywords: [
      'best morning desert safari Dubai with hotel pickup',
      '4 hour morning desert safari Lahbab red dunes',
      'morning desert safari with camel ride or quad bike',
    ],
    ogImage: IMAGE_ASSETS.morningSandboard.src,
    ogImageAlt: IMAGE_ASSETS.morningSandboard.alt,
    canonicalPath: '/packages?category=morning',
    robots: 'index, follow',
    breadcrumbName: 'Morning Safari',
    includeInSitemap: true,
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    categoryId: 'cat-evening',
    filterParam: 'evening',
    routePath: '/packages?category=evening',
    title: 'Evening Desert Safari Dubai – BBQ Dinner & Live Shows',
    description:
      'Explore Evening Desert Safari Dubai packages featuring Lahbab sunset dune bashing, camel rides, BBQ buffet dinner, live shows, VIP seating, and quad upgrades.',
    primaryKeyword: 'Evening Desert Safari Dubai',
    secondaryKeywords: [
      'Evening Desert Safari with BBQ Dinner',
      'VIP Desert Safari Dubai',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari Deals',
    ],
    longTailKeywords: [
      'evening desert safari Dubai with BBQ dinner and live shows',
      'sunset 4x4 dune bashing in Lahbab Dubai with pickup',
      'VIP evening desert safari Dubai sofa seating and drinks',
    ],
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: '/packages?category=evening',
    robots: 'index, follow',
    breadcrumbName: 'Evening Safari',
    includeInSitemap: true,
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    categoryId: 'cat-private',
    filterParam: 'private',
    routePath: '/packages?category=private',
    title: 'Private Desert Safari Dubai – Exclusive 4x4 Tours',
    description:
      'Book a Private Desert Safari Dubai in a dedicated 4x4 SUV for up to 6 guests. Choose Private Dune Bashing, BBQ Dinner camp access, or all-inclusive luxury.',
    primaryKeyword: 'Private Desert Safari Dubai',
    secondaryKeywords: [
      'Luxury Desert Safari Dubai',
      'Dubai Desert Safari for Couples',
      'Dubai Family Desert Safari',
      'Private 4x4 Dune Bashing',
    ],
    longTailKeywords: [
      'private 4x4 desert safari Dubai for families up to 6 guests',
      'private desert safari Dubai with BBQ dinner and hotel pickup',
      'all inclusive luxury private desert safari Dubai for couples',
    ],
    ogImage: IMAGE_ASSETS.heroDunes.src,
    ogImageAlt: IMAGE_ASSETS.heroDunes.alt,
    canonicalPath: '/packages?category=private',
    robots: 'index, follow',
    breadcrumbName: 'Private Safari',
    includeInSitemap: true,
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    categoryId: 'cat-buggy',
    filterParam: 'buggy',
    routePath: '/packages?category=buggy',
    title: 'Dubai Dune Buggy Tours – 2-Seater Self-Drive Rides',
    description:
      'Drive a roll-caged 2-seater dune buggy across Dubai’s Lahbab red dunes with hotel transfers, sandboarding, guide support, and optional evening BBQ dinner.',
    primaryKeyword: 'Dubai Dune Buggy Adventure',
    secondaryKeywords: [
      '2-Seater Dune Buggy Dubai',
      'Self-Drive Buggy Dubai',
      'Red Dunes Buggy Tour',
    ],
    longTailKeywords: [
      '2 seater dune buggy tour Lahbab red dunes Dubai',
      'evening desert safari with 2 seater dune buggy Dubai',
      'guided dune buggy ride Dubai with hotel pickup',
    ],
    ogImage: IMAGE_ASSETS.duneBuggyHero.src,
    ogImageAlt: IMAGE_ASSETS.duneBuggyHero.alt,
    canonicalPath: '/packages?category=buggy',
    robots: 'index, follow',
    breadcrumbName: 'Dune Buggy',
    includeInSitemap: true,
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    categoryId: 'cat-experience',
    filterParam: 'experience',
    routePath: '/packages?category=experience',
    title: 'Dubai Desert Activities – Quad, Buggy, Camel & Sand',
    description:
      'Browse standalone desert adventures in Dubai: open-dune quad biking, 2-seater dune buggies, guided camel riding treks, and morning or sunset sandboarding.',
    primaryKeyword: 'Desert Activities Dubai',
    secondaryKeywords: [
      'Quad Biking Dubai',
      'Dubai Dune Buggy Adventure',
      'Camel Riding Dubai',
      'Sandboarding Dubai',
    ],
    longTailKeywords: [
      'standalone desert activities in Dubai with hotel transfer',
      'quad biking and dune buggy rides Lahbab desert Dubai',
    ],
    ogImage: IMAGE_ASSETS.quadSolo.src,
    ogImageAlt: IMAGE_ASSETS.quadSolo.alt,
    canonicalPath: '/packages?category=experience',
    robots: 'index, follow',
    breadcrumbName: 'Desert Experiences',
    includeInSitemap: true,
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
];

export const CATEGORIES_SEO_BY_PARAM: Readonly<Record<CategoryFilterKey, CategorySeoEntry>> =
  Object.fromEntries(CATEGORIES_SEO_REGISTRY.map((entry) => [entry.filterParam, entry])) as Record<
    CategoryFilterKey,
    CategorySeoEntry
  >;
