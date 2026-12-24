/**
 * Centralized Page-by-Page SEO Registry
 * -------------------------------------
 * Edit page titles, meta descriptions, focus keywords, secondary/long-tail
 * keywords, social sharing metadata, and schema types here without touching
 * React page components.
 *
 * Length tips:
 * - title: 30–60 characters (prevents SERP truncation)
 * - description: 120–160 characters (complete, compelling snippet)
 *
 * Dynamic placeholders supported in title/description/ogTitle/ogDescription:
 * - {brand}       -> Configured business/brand name
 * - {eveningAed}  -> Lowest live Evening Desert Safari price in AED
 * - {morningAed}  -> Lowest live Morning Desert Safari price in AED
 */

import { HERO_MEDIA, IMAGE_ASSETS } from '../config/image-config';
import type { SeoChangeFrequency, SeoRobotsDirective } from './seo.config';

export type PageSchemaType =
  | 'WebPage'
  | 'CollectionPage'
  | 'AboutPage'
  | 'ContactPage'
  | 'FAQPage'
  | 'ItemPage';

export interface PageSeoEntry {
  /** Stable identifier for this page. */
  pageId: string;
  /** Existing route path (do not change unless app routing changes). */
  routePath: string;
  /** Unique SEO <title> (30–60 chars recommended). */
  title: string;
  /** Unique <meta name="description"> (120–160 chars recommended). */
  description: string;
  /** Primary editorial focus keyword (NOT emitted as obsolete meta keywords tag). */
  primaryKeyword: string;
  /** Relevant secondary keywords for editorial planning. */
  secondaryKeywords: readonly string[];
  /** Relevant long-tail search phrases matching genuine page intent. */
  longTailKeywords: readonly string[];
  /** Open Graph title (falls back to title if omitted). */
  ogTitle?: string;
  /** Open Graph description (falls back to description if omitted). */
  ogDescription?: string;
  /** Social sharing image path or absolute HTTPS URL. */
  ogImage: string;
  /** Descriptive ALT text for the social sharing image. */
  ogImageAlt: string;
  /** Canonical route path relative to official HTTPS domain. */
  canonicalPath: string;
  /** Search engine indexing directive. */
  robots: SeoRobotsDirective;
  /** Primary Schema.org WebPage subtype for structured data. */
  schemaType: PageSchemaType;
  /** Short label used in BreadcrumbList schema. */
  breadcrumbName: string;
  /** Whether this page should appear in sitemap.xml. */
  includeInSitemap: boolean;
  /** Relative sitemap priority (0.0 to 1.0). */
  sitemapPriority: string;
  /** Suggested crawler revisit frequency. */
  changefreq: SeoChangeFrequency;
  /** Last meaningful content/SEO update date (YYYY-MM-DD). */
  lastModified: string;
}

export const PAGES_SEO_REGISTRY: ReadonlyArray<PageSeoEntry> = [
  {
    pageId: 'page-home',
    routePath: '/',
    title: 'Dubai Desert Safari Tours – Red Dunes & BBQ Camp',
    description:
      'Book Lahbab red dune bashing, morning & evening desert safaris, quad bikes, dune buggies, and VIP BBQ camps in Dubai with free hotel pickup since 2017.',
    primaryKeyword: 'Desert Safari Dubai',
    secondaryKeywords: [
      'Dubai Desert Safari Tours',
      'Red Dunes Safari Dubai',
      'Evening Desert Safari Dubai',
      'Dubai Desert Safari with Hotel Pickup',
    ],
    longTailKeywords: [
      'best Lahbab red dunes desert safari in Dubai',
      'Dubai desert safari tours with BBQ dinner and pickup',
      'family friendly desert safari Dubai booking online',
      'morning and evening desert safari packages Dubai',
    ],
    ogTitle: 'Dubai Desert Safari Tours – Red Dunes & BBQ Camp',
    ogDescription:
      'Explore Lahbab red dunes, 4x4 dune bashing, camel trekking, sandboarding, quad biking, and lantern-lit desert BBQ camps in Dubai.',
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/',
    robots: 'index, follow',
    schemaType: 'WebPage',
    breadcrumbName: 'Home',
    includeInSitemap: true,
    sitemapPriority: '1.0',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-packages',
    routePath: '/packages',
    title: 'Dubai Desert Safari Packages – Morning, Evening & VIP',
    description:
      'Compare Dubai desert safari packages in AED: Evening BBQ from AED {eveningAed}, Morning Red Dunes from AED {morningAed}, Private 4x4 tours, and Dune Buggies.',
    primaryKeyword: 'Dubai Desert Safari Packages',
    secondaryKeywords: [
      'Dubai Desert Safari Deals',
      'Evening Desert Safari Dubai',
      'Morning Desert Safari Dubai',
      'Private Desert Safari Dubai',
      'Luxury Desert Safari Dubai',
    ],
    longTailKeywords: [
      'compare Dubai desert safari prices in AED',
      'best Dubai desert safari packages for families and couples',
      'Dubai desert safari packages with quad bike and buggy',
    ],
    ogTitle: 'Compare Dubai Desert Safari Packages & Prices in AED',
    ogDescription:
      'Browse Morning, Evening, VIP, Overnight, Private 4x4, Quad Bike, and 2-Seater Dune Buggy desert tours across Dubai’s Lahbab red dunes.',
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: '/packages',
    robots: 'index, follow',
    schemaType: 'CollectionPage',
    breadcrumbName: 'Safari Packages',
    includeInSitemap: true,
    sitemapPriority: '0.95',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-about',
    routePath: '/about',
    title: 'About Us – Licensed Dubai Desert Safari Operators',
    description:
      'Operating in Dubai since 2017 with licensed 4x4 off-road drivers, roll-cage vehicle safety checks, reliable hotel pickups, and Arabian camp hospitality.',
    primaryKeyword: 'Dubai Desert Safari Operators',
    secondaryKeywords: [
      'Dubai Desert Safari Tours',
      'Licensed 4x4 Safari Drivers Dubai',
      'Lahbab Desert Safety Standards',
    ],
    longTailKeywords: [
      'licensed desert safari tour operator in Dubai since 2017',
      'safe family friendly 4x4 desert safari fleet Dubai',
    ],
    ogImage: IMAGE_ASSETS.landCruiserConvoy?.src || '/src/assets/images/land_cruiser_convoy_1795701636277.jpg',
    ogImageAlt: 'Convoy of white Toyota Land Cruiser 4x4 safari SUVs crossing golden Dubai desert dunes',
    canonicalPath: '/about',
    robots: 'index, follow',
    schemaType: 'AboutPage',
    breadcrumbName: 'About Us',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    changefreq: 'monthly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-gallery',
    routePath: '/gallery',
    title: 'Dubai Desert Safari Gallery – Dunes, 4x4s & Camps',
    description:
      'Browse photos of Lahbab red dunes, sunset 4x4 dune bashing, camel caravans, quad bike trails, sandboarding slopes, and lantern-lit Arabian desert camps.',
    primaryKeyword: 'Dubai Desert Safari Photos',
    secondaryKeywords: [
      'Lahbab Red Dunes Gallery',
      'Dubai Desert Camp Photos',
      'Red Dunes Safari Dubai',
    ],
    longTailKeywords: [
      'real sunset photos of Dubai red dune desert safari',
      'Arabian desert camp BBQ and Tanura show photos Dubai',
    ],
    ogImage: IMAGE_ASSETS.camelSilhouette.src,
    ogImageAlt: IMAGE_ASSETS.camelSilhouette.alt,
    canonicalPath: '/gallery',
    robots: 'index, follow',
    schemaType: 'CollectionPage',
    breadcrumbName: 'Gallery',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    changefreq: 'monthly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-reviews',
    routePath: '/reviews',
    title: 'Guest Reviews – Dubai Desert Safari Tours',
    description:
      'Read guest reviews and trip feedback for our Morning, Evening, Private 4x4, Dune Buggy, and Overnight Dubai desert safari experiences, or share your own.',
    primaryKeyword: 'Dubai Desert Safari Reviews',
    secondaryKeywords: [
      'Dubai Desert Safari Guest Feedback',
      'Evening Desert Safari Reviews Dubai',
      'Private Desert Safari Feedback',
    ],
    longTailKeywords: [
      'guest feedback for Lahbab red dunes desert safari Dubai',
      'real traveler stories Dubai desert safari BBQ camp',
    ],
    ogImage: IMAGE_ASSETS.bbqFeast.src,
    ogImageAlt: IMAGE_ASSETS.bbqFeast.alt,
    canonicalPath: '/reviews',
    robots: 'index, follow',
    schemaType: 'CollectionPage',
    breadcrumbName: 'Reviews',
    includeInSitemap: true,
    sitemapPriority: '0.75',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-faq',
    routePath: '/faq',
    title: 'Dubai Desert Safari FAQ – Pickup, Dress Code & Safety',
    description:
      'Find answers on Dubai hotel pickup windows, what to wear, vegetarian BBQ dinner options, quad bike age limits, health rules, and 24-hour free rescheduling.',
    primaryKeyword: 'Dubai Desert Safari FAQ',
    secondaryKeywords: [
      'Desert Safari Dubai Pickup Time',
      'Desert Safari Dress Code Dubai',
      'Quad Bike Age Limit Dubai',
    ],
    longTailKeywords: [
      'what to wear for evening desert safari in Dubai',
      'does Dubai desert safari include vegetarian BBQ food',
      'can pregnant guests or infants join dune bashing Dubai',
    ],
    ogImage: IMAGE_ASSETS.heroDunes.src,
    ogImageAlt: IMAGE_ASSETS.heroDunes.alt,
    canonicalPath: '/faq',
    robots: 'index, follow',
    schemaType: 'FAQPage',
    breadcrumbName: 'FAQ',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    changefreq: 'monthly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-contact',
    routePath: '/contact',
    title: 'Contact Dubai Desert Safari Tours – WhatsApp & Email',
    description:
      'Reach our Dubai reservations team by WhatsApp, phone, or email for private 4x4 charters, group safari bookings, dietary requests, and hotel pickup timing.',
    primaryKeyword: 'Contact Dubai Desert Safari',
    secondaryKeywords: [
      'Dubai Desert Safari WhatsApp Booking',
      'Dubai Safari Reservations Team',
      'Private 4x4 Charter Dubai',
    ],
    longTailKeywords: [
      'Dubai desert safari group booking contact WhatsApp',
      'ask about hotel pickup window for Dubai desert safari',
    ],
    ogImage: IMAGE_ASSETS.pradoHero.src,
    ogImageAlt: IMAGE_ASSETS.pradoHero.alt,
    canonicalPath: '/contact',
    robots: 'index, follow',
    schemaType: 'ContactPage',
    breadcrumbName: 'Contact Us',
    includeInSitemap: true,
    sitemapPriority: '0.8',
    changefreq: 'monthly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-support',
    routePath: '/support',
    title: 'Live Support – Dubai Desert Safari Tours',
    description:
      'Chat with our Dubai desert safari support desk for help choosing a tour package, confirming hotel pickup locations, dietary notes, or booking questions.',
    primaryKeyword: 'Dubai Desert Safari Support',
    secondaryKeywords: [
      'Dubai Safari Live Help',
      'Desert Safari Pickup Assistance',
    ],
    longTailKeywords: [
      'live chat help for Dubai desert safari reservation',
    ],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/support',
    robots: 'index, follow',
    schemaType: 'ContactPage',
    breadcrumbName: 'Support',
    includeInSitemap: true,
    sitemapPriority: '0.7',
    changefreq: 'monthly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-booking',
    routePath: '/booking',
    title: 'Book Dubai Desert Safari Online – Instant AED Pricing',
    description:
      'Reserve your Dubai desert safari in simple guided steps: select your tour package, travel date, guest count, and pickup location with transparent AED pricing.',
    primaryKeyword: 'Dubai Desert Safari Booking',
    secondaryKeywords: [
      'Book Desert Safari Dubai Online',
      'Dubai Desert Safari with Hotel Pickup',
      'Desert Safari AED Calculator',
    ],
    longTailKeywords: [
      'reserve Lahbab red dunes safari Dubai with WhatsApp confirmation',
      'instant AED price estimate for Dubai desert safari',
    ],
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: '/booking',
    robots: 'index, follow',
    schemaType: 'WebPage',
    breadcrumbName: 'Booking',
    includeInSitemap: true,
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-privacy',
    routePath: '/privacy-policy',
    title: 'Privacy Policy – Dubai Desert Safari Tours',
    description:
      'Learn how {brand} collects, secures, and uses guest contact and pickup details strictly for desert safari bookings and support.',
    primaryKeyword: 'Dubai Desert Safari Privacy Policy',
    secondaryKeywords: ['Guest Data Privacy', 'Safari Booking Privacy'],
    longTailKeywords: ['how Dubai Desert Safari Tours protects booking data'],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/privacy-policy',
    robots: 'index, follow',
    schemaType: 'WebPage',
    breadcrumbName: 'Privacy Policy',
    includeInSitemap: true,
    sitemapPriority: '0.4',
    changefreq: 'yearly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-terms',
    routePath: '/terms',
    title: 'Terms & Conditions – Dubai Desert Safari Tours',
    description:
      'Review booking terms, health and safety guidelines, shared 4x4 pickup windows, and age rules for quad bikes and dune buggies on our Dubai desert safaris.',
    primaryKeyword: 'Dubai Desert Safari Terms',
    secondaryKeywords: ['Safari Safety Rules Dubai', 'Quad Bike Rules Dubai'],
    longTailKeywords: ['Dubai desert safari terms and health advisories'],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/terms',
    robots: 'index, follow',
    schemaType: 'WebPage',
    breadcrumbName: 'Terms & Conditions',
    includeInSitemap: true,
    sitemapPriority: '0.4',
    changefreq: 'yearly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-cancellation',
    routePath: '/cancellation-policy',
    title: 'Cancellation Policy – Dubai Desert Safari Tours',
    description:
      'Understand our 24-hour free cancellation and rescheduling policy, weather safety adjustments, and departure rules for all Dubai desert safari bookings.',
    primaryKeyword: 'Dubai Desert Safari Cancellation Policy',
    secondaryKeywords: ['Free Rescheduling Dubai Safari', 'Safari Refund Guidelines'],
    longTailKeywords: ['24 hour cancellation and rescheduling for Dubai desert safari'],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/cancellation-policy',
    robots: 'index, follow',
    schemaType: 'WebPage',
    breadcrumbName: 'Cancellation Policy',
    includeInSitemap: true,
    sitemapPriority: '0.4',
    changefreq: 'yearly',
    lastModified: '2026-12-24',
  },
  {
    pageId: 'page-admin',
    routePath: '/admin',
    title: 'Admin Portal – Dubai Desert Safari Tours',
    description: 'Restricted administration portal.',
    primaryKeyword: 'admin',
    secondaryKeywords: [],
    longTailKeywords: [],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
    schemaType: 'WebPage',
    breadcrumbName: 'Admin',
    includeInSitemap: false,
    sitemapPriority: '0.0',
    changefreq: 'never',
    lastModified: '2026-12-24',
  },
];

export const PAGES_SEO_BY_PATH: Readonly<Record<string, PageSeoEntry>> = Object.fromEntries(
  PAGES_SEO_REGISTRY.map((entry) => [entry.routePath, entry])
);
