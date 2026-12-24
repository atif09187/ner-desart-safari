/**
 * Centralized Global SEO Configuration
 * -------------------------------------
 * Single source of truth for canonical origin, social defaults, indexing
 * boundaries, target markets, and metadata length guidelines.
 *
 * NOTE: Updating `officialDomain` updates canonical URLs, Open Graph URLs,
 * structured data IDs, robots.txt sitemap references, and sitemap.xml <loc>
 * entries across the entire application without editing page components.
 */

import { CONTACT_CONFIG } from '../config/contact-config';
import { HERO_MEDIA } from '../config/image-config';
import { normalizeOrigin } from '../lib/site-url';

export type SeoRobotsDirective = 'index, follow' | 'noindex, nofollow';

export type SeoChangeFrequency =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

export interface SeoConfig {
  /** Official production HTTPS origin (no trailing slash). */
  officialDomain: string;
  /** Default brand/site name used in titles, og:site_name, and schema markup. */
  siteName: string;
  /** Default locale tag for Open Graph metadata. */
  ogLocale: string;
  /** Default HTML language code. */
  language: string;
  /** Default fallback social sharing image (site-relative or absolute HTTPS URL). */
  defaultOgImage: string;
  /** Accessible ALT text paired with the default social sharing image. */
  defaultOgImageAlt: string;
  /** Primary geographic and traveler target markets for editorial planning. */
  targetMarkets: readonly string[];
  /** Route prefixes excluded from search engine indexing and sitemap generation. */
  excludedRoutePrefixes: readonly string[];
  /** Query parameter names that indicate private booking/confirmation states (always noindex). */
  sensitiveQueryParams: readonly string[];
  /** Marketing/tracking query parameters stripped when generating canonical URLs. */
  trackingQueryParams: readonly string[];
  /** Valid filter query parameter keys allowed on /packages for category SEO. */
  indexablePackageCategoryParams: readonly string[];
  /** Recommended character limit for <title> tags. */
  titleMaxLength: number;
  /** Recommended minimum character length for meta descriptions. */
  descriptionMinLength: number;
  /** Recommended maximum character length for meta descriptions. */
  descriptionMaxLength: number;
  /** Default ISO date (YYYY-MM-DD) for sitemap <lastmod> entries. */
  defaultLastModified: string;
  /** Paths disallowed in robots.txt (never a substitute for authentication). */
  robotsDisallowPaths: readonly string[];
}

export const SEO_CONFIG: SeoConfig = {
  officialDomain: 'https://www.red-desertsarai.com',
  siteName: CONTACT_CONFIG.brandName,
  ogLocale: 'en_AE',
  language: 'en',
  defaultOgImage: HERO_MEDIA.poster,
  defaultOgImageAlt: HERO_MEDIA.alt,
  targetMarkets: [
    'Dubai, UAE',
    'United Arab Emirates',
    'United Kingdom',
    'United States',
    'Europe',
    'GCC Countries',
  ],
  excludedRoutePrefixes: ['/admin', '/api'],
  sensitiveQueryParams: [
    'ref',
    'booking',
    'bookingref',
    'booking_ref',
    'confirmation',
    'receipt',
    'order',
    'token',
    'session',
  ],
  trackingQueryParams: [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'utm_id',
    'fbclid',
    'gclid',
    'gbraid',
    'wbraid',
    'msclkid',
    'ttclid',
    'ref_src',
  ],
  indexablePackageCategoryParams: ['morning', 'evening', 'private', 'buggy', 'experience'],
  titleMaxLength: 60,
  descriptionMinLength: 120,
  descriptionMaxLength: 160,
  defaultLastModified: '2026-12-24',
  robotsDisallowPaths: ['/admin', '/admin/', '/api/admin/', '/api/'],
};

/**
 * Resolves the preferred canonical HTTPS origin.
 *
 * Priority:
 * 1. Explicit HTTPS override (e.g. from SITE_URL / VITE_SITE_URL env var)
 * 2. Official domain defined in SEO_CONFIG (`https://www.red-desertsarai.com`)
 *
 * Non-HTTPS or localhost origins are normalized to `SEO_CONFIG.officialDomain`
 * to guarantee consistent HTTPS canonical URLs across crawlers, sitemaps, and
 * social scrapers.
 */
export function resolveCanonicalOrigin(explicitOrigin?: string | null): string {
  const candidate = normalizeOrigin(explicitOrigin);
  if (candidate && candidate.startsWith('https://')) {
    try {
      const host = new URL(candidate).hostname.toLowerCase();
      const isLocalOrPreview =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.vercel.app') ||
        host.endsWith('.local');
      if (!isLocalOrPreview) {
        return candidate;
      }
    } catch {
      // Fall back to officialDomain below.
    }
  }
  return SEO_CONFIG.officialDomain;
}

/**
 * Reads an explicitly configured SITE_URL / VITE_SITE_URL environment variable
 * when available in either browser (Vite) or Node.js contexts.
 */
export function getConfiguredEnvSiteUrl(): string {
  const viteUrl =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL
      : undefined;
  const nodeUrl =
    typeof process !== 'undefined' ? process.env?.SITE_URL || process.env?.VITE_SITE_URL : undefined;
  return normalizeOrigin(viteUrl || nodeUrl);
}
