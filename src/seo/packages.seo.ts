/**
 * Centralized Package SEO Override Registry
 * -----------------------------------------
 * Manual SEO entries for all existing safari packages and desert experiences,
 * keyed by stable `packageId` (from `src/config/package-data.ts`).
 *
 * PRIORITY ORDER (highest to lowest):
 * 1. Admin/runtime SEO overrides (when configured via SiteDataContext)
 * 2. Manual entry in this file (`PACKAGES_SEO_REGISTRY`)
 * 3. Package's own `seoTitle` / `seoDescription` fields
 * 4. Automatic dynamic SEO generator (`generateDynamicPackageSeo` in seo.utils.ts)
 *
 * Supported dynamic placeholders inside title/description/ogTitle/ogDescription:
 * - {price}         -> Live discounted/selling price in AED (e.g. 115 or 1,480)
 * - {originalPrice} -> Original price before discount in AED
 * - {discount}      -> Calculated discount percentage
 * - {duration}      -> Package duration
 * - {brand}         -> Configured brand name
 * - {name}          -> Package name
 *
 * TIP: When you add a NEW package via the admin panel, you do NOT have to add
 * it here — automatic SEO generation handles it immediately. Add an entry here
 * whenever you want custom editorial titles, descriptions, or keyword targeting.
 */

import type { SeoChangeFrequency, SeoRobotsDirective } from './seo.config';

export type PackageSchemaType = 'Service' | 'TouristTrip' | 'Product';

export interface PackageSeoEntry {
  /** Stable package ID matching SafariPackage.id. */
  packageId: string;
  /** Package slug reference for readability. */
  slug: string;
  /** Existing route path (do not change unless app routing changes). */
  routePath: string;
  /** Associated category identifier from categories.seo.ts. */
  categoryId: string;
  /** Custom SEO title (30–60 chars recommended after token replacement). */
  title: string;
  /** Custom meta description (120–160 chars recommended after token replacement). */
  description: string;
  /** Primary focus keyword for editorial targeting. */
  primaryKeyword: string;
  /** Relevant secondary keywords matching actual package inclusions. */
  secondaryKeywords: readonly string[];
  /** Relevant long-tail keywords with commercial/local search intent. */
  longTailKeywords: readonly string[];
  /** Optional custom Open Graph title (defaults to resolved title). */
  ogTitle?: string;
  /** Optional custom Open Graph description (defaults to resolved description). */
  ogDescription?: string;
  /** Optional social sharing image override (defaults to package coverImage). */
  ogImage?: string;
  /** Optional social image ALT override (defaults to package coverAlt). */
  ogImageAlt?: string;
  /** Canonical route path relative to official HTTPS domain. */
  canonicalPath: string;
  /** Indexing directive (unpublished packages are always forced to noindex). */
  robots: SeoRobotsDirective;
  /** Structured data types emitted for this package. */
  schemaTypes: readonly PackageSchemaType[];
  /** Relative sitemap priority (0.0 to 1.0). */
  sitemapPriority: string;
  /** Suggested crawl frequency. */
  changefreq: SeoChangeFrequency;
  /** Last meaningful SEO update date (YYYY-MM-DD). */
  lastModified: string;
}

export const PACKAGES_SEO_REGISTRY: ReadonlyArray<PackageSeoEntry> = [
  {
    packageId: 'pkg-evening-safari',
    slug: 'evening-desert-safari',
    routePath: '/evening-safari',
    categoryId: 'cat-evening',
    title: 'Evening Desert Safari Dubai & BBQ Dinner – AED {price}',
    description:
      'Book Evening Desert Safari Dubai at AED {price}. Enjoy Lahbab red dune bashing, free hotel pickup, camel ride, sandboarding, BBQ buffet dinner & live shows.',
    primaryKeyword: 'Evening Desert Safari with BBQ Dinner',
    secondaryKeywords: [
      'Evening Desert Safari Dubai',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari with Hotel Pickup',
      'Desert Safari Dubai',
    ],
    longTailKeywords: [
      'evening desert safari Dubai Lahbab red dunes BBQ buffet',
      'shared 4x4 evening desert safari with belly dance and fire show',
      'evening desert safari Dubai free hotel pickup and camel ride',
    ],
    ogImage: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
    ogImageAlt: '4x4 Land Cruiser dune bashing across Lahbab red dunes on an Evening Desert Safari Dubai with BBQ Dinner',
    canonicalPath: '/evening-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-vip-safari',
    slug: 'vip-evening-desert-safari',
    routePath: '/vip-safari',
    categoryId: 'cat-evening',
    title: 'VIP Evening Desert Safari Dubai – AED {price}',
    description:
      'Reserve VIP Evening Desert Safari Dubai at AED {price}. Includes VIP camp sofa seating, unlimited drinks, Lahbab dune bashing, camel ride & BBQ dinner shows.',
    primaryKeyword: 'VIP Desert Safari Dubai',
    secondaryKeywords: [
      'Evening Desert Safari Dubai',
      'Evening Desert Safari with BBQ Dinner',
      'Luxury Desert Safari Dubai',
      'Dubai Desert Safari Booking',
    ],
    longTailKeywords: [
      'VIP evening desert safari Dubai sofa seating and BBQ buffet',
      'VIP desert safari Dubai unlimited drinks and live entertainment',
      'red dunes VIP desert safari Dubai with hotel pickup',
    ],
    ogImage: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
    ogImageAlt: 'VIP evening desert safari camp BBQ dinner and sofa seating in Dubai',
    canonicalPath: '/vip-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-evening-quad-safari',
    slug: 'evening-desert-safari-quad-bike',
    routePath: '/evening-safari-quad-bike',
    categoryId: 'cat-evening',
    title: 'Evening Desert Safari with Quad Bike – AED {price}',
    description:
      'Book Evening Desert Safari with Quad Bike Dubai at AED {price}. Includes 30-min self-drive ATV ride, Lahbab dune bashing, hotel pickup, camel ride & BBQ.',
    primaryKeyword: 'Evening Desert Safari with Quad Bike Dubai',
    secondaryKeywords: [
      'Quad Biking Dubai',
      'Evening Desert Safari Dubai',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari Deals',
    ],
    longTailKeywords: [
      'evening desert safari Dubai with 30 minute quad bike ride',
      'Lahbab red dunes BBQ dinner and ATV quad bike tour Dubai',
      'Dubai desert safari quad bike combo with hotel pickup',
    ],
    ogImage: '/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg',
    ogImageAlt: 'Self-drive quad bike ATV adventure on Dubai red dunes during evening desert safari',
    canonicalPath: '/evening-safari-quad-bike',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-vip-evening-quad-safari',
    slug: 'vip-evening-desert-safari-quad-bike',
    routePath: '/vip-evening-safari-quad-bike',
    categoryId: 'cat-evening',
    title: 'VIP Evening Safari with Quad Bike Dubai – AED {price}',
    description:
      'Book VIP Evening Safari with Quad Bike Dubai at AED {price}. Combines VIP camp sofa seating, unlimited drinks, 30-min self-drive quad ride & BBQ dinner.',
    primaryKeyword: 'VIP Desert Safari with Quad Bike Dubai',
    secondaryKeywords: [
      'VIP Desert Safari Dubai',
      'Quad Biking Dubai',
      'Evening Desert Safari with BBQ Dinner',
      'Luxury Desert Safari Dubai',
    ],
    longTailKeywords: [
      'VIP evening desert safari Dubai with 30 minute quad bike',
      'VIP desert camp sofa seating plus ATV quad ride Dubai',
      'Dubai evening quad bike VIP safari with BBQ and live shows',
    ],
    ogImage: '/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg',
    ogImageAlt: 'VIP evening desert safari camp in Dubai with quad bike adventure experience',
    canonicalPath: '/vip-evening-safari-quad-bike',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-evening-buggy-2seater',
    slug: 'evening-desert-safari-dune-buggy',
    routePath: '/evening-safari-dune-buggy',
    categoryId: 'cat-buggy',
    title: 'Evening Safari & 2-Seater Dune Buggy – AED {price}',
    description:
      'Book Evening Safari with 2-Seater Dune Buggy Dubai at AED {price} for 2 guests. Includes self-drive buggy, 4x4 hotel pickup, camel ride & BBQ dinner.',
    primaryKeyword: 'Evening Desert Safari with Dune Buggy Dubai',
    secondaryKeywords: [
      'Dubai Dune Buggy Adventure',
      'Dubai Desert Safari for Couples',
      'Evening Desert Safari Dubai',
      'Red Dunes Safari Dubai',
    ],
    longTailKeywords: [
      '2 seater dune buggy evening desert safari Dubai with BBQ',
      'couples dune buggy adventure Lahbab red dunes Dubai',
      'self drive dune buggy safari Dubai with hotel pickup',
    ],
    ogImage: '/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg',
    ogImageAlt: '2-seater dune buggy adventure on an evening desert safari in Dubai with BBQ dinner',
    canonicalPath: '/evening-safari-dune-buggy',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-morning-safari',
    slug: 'morning-desert-safari',
    routePath: '/morning-safari',
    categoryId: 'cat-morning',
    title: 'Morning Desert Safari Dubai – AED {price} | Red Dunes',
    description:
      'Book Morning Desert Safari Dubai at AED {price} (was {originalPrice}). Includes 30-min Lahbab dune bashing, sandboarding, high dune photos & 4x4 hotel pickup.',
    primaryKeyword: 'Morning Desert Safari Dubai',
    secondaryKeywords: [
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari with Hotel Pickup',
      'Dubai Family Desert Safari',
      'Desert Safari Dubai',
    ],
    longTailKeywords: [
      'morning desert safari Lahbab red dunes 4 hours Dubai',
      'morning 4x4 dune bashing and sandboarding Dubai pickup',
      'best morning desert safari Dubai for short stays',
    ],
    ogImage: '/src/assets/images/lahbab_morning_ridges_1795701634076.jpg',
    ogImageAlt: 'Sweeping untouched Lahbab red sand dune ridges on a Morning Desert Safari in Dubai',
    canonicalPath: '/morning-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-morning-camel-safari',
    slug: 'morning-desert-safari-camel-trekking',
    routePath: '/morning-safari-camel-trekking',
    categoryId: 'cat-morning',
    title: 'Morning Safari & Camel Trekking Dubai – AED {price}',
    description:
      'Book Morning Desert Safari with Camel Trekking Dubai at AED {price}. Enjoy a guided camel trek, Lahbab 4x4 dune bashing, sandboarding & hotel pickup.',
    primaryKeyword: 'Morning Desert Safari with Camel Trekking Dubai',
    secondaryKeywords: [
      'Morning Desert Safari Dubai',
      'Dubai Family Desert Safari',
      'Red Dunes Safari Dubai',
      'Camel Trekking Dubai',
    ],
    longTailKeywords: [
      'morning desert safari Dubai with extended camel trekking',
      'family morning camel ride and dune bashing Lahbab Dubai',
    ],
    ogImage: '/src/assets/images/morning_camel_trek_1795701728133.jpg',
    ogImageAlt: 'Morning camel trekking caravan crossing sunlit Dubai desert dunes',
    canonicalPath: '/morning-safari-camel-trekking',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-morning-quad-safari',
    slug: 'morning-desert-safari-quad-bike',
    routePath: '/morning-safari-quad-bike',
    categoryId: 'cat-morning',
    title: 'Morning Safari with Quad Bike Dubai – AED {price}',
    description:
      'Book Morning Desert Safari with Quad Bike Dubai at AED {price}. Includes 30-min self-drive ATV ride, safety helmet, 4x4 dune bashing, camel ride & pickup.',
    primaryKeyword: 'Morning Desert Safari with Quad Bike Dubai',
    secondaryKeywords: [
      'Morning Desert Safari Dubai',
      'Quad Biking Dubai',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari Booking',
    ],
    longTailKeywords: [
      'morning desert safari Dubai with 30 minute quad bike ride',
      'self drive ATV quad biking morning Lahbab dunes Dubai',
    ],
    ogImage: '/src/assets/images/quad_bike_solo_1795701637891.jpg',
    ogImageAlt: 'Rider on a self-drive quad bike across red desert dunes during morning safari in Dubai',
    canonicalPath: '/morning-safari-quad-bike',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-overnight-safari',
    slug: 'overnight-desert-safari',
    routePath: '/overnight-safari',
    categoryId: 'cat-evening',
    title: 'Overnight Desert Safari Dubai & Camp – AED {price}',
    description:
      'Book an Overnight Desert Safari in Dubai from AED {price}. Includes dune bashing, BBQ dinner, campfire, tent stay under desert stars & sunrise breakfast.',
    primaryKeyword: 'Overnight Desert Safari Dubai',
    secondaryKeywords: [
      'Dubai Desert Safari for Couples',
      'Evening Desert Safari with BBQ Dinner',
      'Desert Camping Dubai',
      'Dubai Desert Safari Tours',
    ],
    longTailKeywords: [
      'overnight desert safari Dubai tent camp and sunrise breakfast',
      'stargazing overnight desert camp with BBQ dinner Dubai',
    ],
    ogImage: '/src/assets/images/safari_overnight_camp_1795090757663.jpg',
    ogImageAlt: 'Bedouin-inspired overnight desert camp in Dubai lit by lanterns under stars',
    canonicalPath: '/overnight-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-private-dune-bashing',
    slug: 'private-dune-bashing',
    routePath: '/private-dune-bashing',
    categoryId: 'cat-private',
    title: 'Private Dune Bashing Dubai – AED {price} (Up to 6)',
    description:
      'Book Private Dune Bashing Dubai at AED {price} per 4x4 vehicle (up to 6 guests). Includes Lahbab red dunes, sandboarding, camel ride & sunset photo stop.',
    primaryKeyword: 'Private Dune Bashing Dubai',
    secondaryKeywords: [
      'Private Desert Safari Dubai',
      'Dubai Family Desert Safari',
      'Dubai Desert Safari for Couples',
      'Red Dunes Safari Dubai',
    ],
    longTailKeywords: [
      'private 4x4 dune bashing Dubai up to 6 guests per vehicle',
      '4 hour private Lahbab red dunes tour with hotel pickup',
    ],
    ogImage: '/src/assets/images/private_dune_bashing_1795159992174.jpg',
    ogImageAlt: 'Private 4x4 SUV dune bashing across Lahbab red sand dunes in Dubai',
    canonicalPath: '/private-dune-bashing',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-private-bbq-safari',
    slug: 'private-desert-safari-bbq-dinner',
    routePath: '/private-desert-safari-bbq-dinner',
    categoryId: 'cat-private',
    title: 'Private Desert Safari & BBQ Dinner – AED {price}',
    description:
      'Book Private Desert Safari with BBQ Dinner Dubai at AED {price} per vehicle (up to 6 guests). Private 4x4 pickup, Lahbab dune bashing, live BBQ & shows.',
    primaryKeyword: 'Private Desert Safari with BBQ Dinner Dubai',
    secondaryKeywords: [
      'Private Desert Safari Dubai',
      'Evening Desert Safari with BBQ Dinner',
      'Dubai Family Desert Safari',
      'Dubai Desert Safari for Couples',
    ],
    longTailKeywords: [
      'private 4x4 evening desert safari Dubai with BBQ dinner',
      'private desert safari for families up to 6 guests Dubai',
    ],
    ogImage: '/src/assets/images/private_bbq_hero_1795161969241.jpg',
    ogImageAlt: 'Private Nissan Patrol 4x4 at Lahbab red dunes overlooking a lantern-lit desert BBQ camp',
    canonicalPath: '/private-desert-safari-bbq-dinner',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-luxury-private-safari',
    slug: 'luxury-private-desert-safari',
    routePath: '/luxury-private-desert-safari',
    categoryId: 'cat-private',
    title: 'Luxury Private Desert Safari Dubai – AED {price}',
    description:
      'Book Luxury Private All-Inclusive Desert Safari Dubai at AED {price} per vehicle (up to 6 guests): 2 quad bikes, falcon photo, VIP sofa, shisha & BBQ.',
    primaryKeyword: 'Luxury Desert Safari Dubai',
    secondaryKeywords: [
      'Private Desert Safari Dubai',
      'VIP Desert Safari Dubai',
      'Dubai Desert Safari for Couples',
      'Dubai Desert Safari with Hotel Pickup',
    ],
    longTailKeywords: [
      'all inclusive luxury private desert safari Dubai up to 6 guests',
      'private luxury safari with 2 quad bikes falcon photo and VIP sofa',
    ],
    ogImage: '/src/assets/images/luxury_private_safari_1795159991912.jpg',
    ogImageAlt: 'Luxury private all-inclusive desert safari VIP sofa seating and 4x4 SUV at twilight in Dubai',
    canonicalPath: '/luxury-private-desert-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.9',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'pkg-premium-safari',
    slug: 'premium-desert-safari',
    routePath: '/premium-safari',
    categoryId: 'cat-evening',
    title: 'Premium Desert Safari Dubai & Heritage Camp – AED {price}',
    description:
      'Reserve Premium Desert Safari Dubai at AED {price} with extended Lahbab dune bashing, falcon photo encounter, artisan camp seating & gourmet BBQ dinner.',
    primaryKeyword: 'Premium Desert Safari Dubai',
    secondaryKeywords: [
      'Luxury Desert Safari Dubai',
      'Evening Desert Safari with BBQ Dinner',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari Tours',
    ],
    longTailKeywords: [
      'premium heritage camp desert safari Dubai with falcon encounter',
      'extended Lahbab red dune bashing and gourmet BBQ Dubai',
    ],
    ogImage: '/src/assets/images/falcon_sunset_perch_1795701788220.jpg',
    ogImageAlt: 'Arabian falcon perched against golden sunset dunes during Premium Desert Safari Dubai',
    canonicalPath: '/premium-safari',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'exp-quad-biking',
    slug: 'quad-biking',
    routePath: '/quad-biking',
    categoryId: 'cat-experience',
    title: 'Quad Biking Dubai – Red Dune Tours | AED {price}',
    description:
      'Ride guided 350cc–450cc quad bikes across Dubai’s red sand dunes from AED {price}. Includes safety gear, trail marshals & morning or afternoon slots.',
    primaryKeyword: 'Quad Biking Dubai',
    secondaryKeywords: [
      'Red Dunes Quad Bike Dubai',
      'Desert ATV Tour Dubai',
      'Dubai Desert Safari Booking',
    ],
    longTailKeywords: [
      '60 minute guided quad biking across Lahbab red dunes Dubai',
      '350cc 450cc desert quad bike ride Dubai with safety gear',
    ],
    ogImage: '/src/assets/images/safari_quad_buggy_1795090718710.jpg',
    ogImageAlt: 'Quad bike kicking up fine red desert sand in Dubai afternoon sun',
    canonicalPath: '/quad-biking',
    robots: 'index, follow',
    schemaTypes: ['Service', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'exp-dune-buggy',
    slug: 'dune-buggy',
    routePath: '/dune-buggy',
    categoryId: 'cat-buggy',
    title: '2-Seater Dune Buggy Dubai – AED {price} (2 Guests)',
    description:
      'Book 2-Seater Dune Buggy Dubai at AED {price} per buggy (2 people). Includes 4x4 hotel pickup, roll-caged buggy drive, lead guide vehicle & sandboarding.',
    primaryKeyword: 'Dubai Dune Buggy Adventure',
    secondaryKeywords: [
      '2-Seater Dune Buggy Dubai',
      'Red Dunes Safari Dubai',
      'Dubai Desert Safari for Couples',
    ],
    longTailKeywords: [
      '2 seater roll caged dune buggy ride Dubai for two people',
      'Lahbab red dunes dune buggy tour with 4x4 hotel pickup',
    ],
    ogImage: '/src/assets/images/buggy_2seater_hero_1795162764234.jpg',
    ogImageAlt: 'Sporty 2-seater roll-caged desert dune buggy carving crimson Lahbab dunes in Dubai',
    canonicalPath: '/dune-buggy',
    robots: 'index, follow',
    schemaTypes: ['Service', 'TouristTrip', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'exp-camel-riding',
    slug: 'camel-riding',
    routePath: '/camel-riding',
    categoryId: 'cat-experience',
    title: 'Camel Riding Dubai – 45-Min Desert Trek | AED {price}',
    description:
      'Enjoy a peaceful 45-minute guided camel ride across Dubai’s desert dunes at AED {price} with hotel transfers, dates & traditional Arabic coffee.',
    primaryKeyword: 'Camel Riding Dubai',
    secondaryKeywords: [
      'Desert Camel Trek Dubai',
      'Dubai Family Desert Safari',
      'Dubai Desert Safari Tours',
    ],
    longTailKeywords: [
      '45 minute guided camel caravan trek Dubai with hotel pickup',
      'desert camel ride with Arabic coffee and dates Dubai',
    ],
    ogImage: '/src/assets/images/safari_camel_caravan_1795090718569.jpg',
    ogImageAlt: 'Guided camel caravan trekking along a sunlit desert dune ridge in Dubai',
    canonicalPath: '/camel-riding',
    robots: 'index, follow',
    schemaTypes: ['Service', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
  {
    packageId: 'exp-sandboarding',
    slug: 'sandboarding',
    routePath: '/sandboarding',
    categoryId: 'cat-experience',
    title: 'Sandboarding Dubai – Red Dune Session | AED {price}',
    description:
      'Carve smooth red dunes in Dubai from AED {price} with waxed sandboards, 4x4 desert access, beginner coaching & morning or sunset departure slots.',
    primaryKeyword: 'Sandboarding Dubai',
    secondaryKeywords: [
      'Red Dunes Sandboarding Dubai',
      'Dubai Family Desert Safari',
      'Morning Desert Safari Dubai',
    ],
    longTailKeywords: [
      'red dune sandboarding Dubai with beginner coaching and transfer',
      'morning or sunset sandboarding experience in Dubai desert',
    ],
    ogImage: '/src/assets/images/safari_morning_sandboard_1795090753747.jpg',
    ogImageAlt: 'Traveler sandboarding down untouched red morning desert dunes in Dubai',
    canonicalPath: '/sandboarding',
    robots: 'index, follow',
    schemaTypes: ['Service', 'Product'],
    sitemapPriority: '0.85',
    changefreq: 'weekly',
    lastModified: '2026-12-24',
  },
];

export const PACKAGES_SEO_BY_ID: Readonly<Record<string, PackageSeoEntry>> = Object.fromEntries(
  PACKAGES_SEO_REGISTRY.map((entry) => [entry.packageId, entry])
);

export const PACKAGES_SEO_BY_PATH: Readonly<Record<string, PackageSeoEntry>> = Object.fromEntries(
  PACKAGES_SEO_REGISTRY.map((entry) => [entry.routePath, entry])
);
