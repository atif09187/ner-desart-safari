# SEO Management Guide — Red Desert Safari

This guide explains how to manage page titles, meta descriptions, focus keywords, social sharing metadata, canonical URLs, sitemaps, and dynamic SEO for new packages **without editing React page components or API code**.

---

## 1. Where All SEO Configuration Files Are Located

| File | Purpose |
| --- | --- |
| `src/seo/seo.config.ts` | Global SEO settings: official HTTPS domain (`https://www.red-desertsarai.com`), default OG image, excluded routes, tracking/sensitive query params, length limits, and `robots.txt` rules. |
| `src/seo/pages.seo.ts` | SEO registry for all static pages (`/`, `/packages`, `/about`, `/gallery`, `/reviews`, `/faq`, `/contact`, `/support`, `/booking`, legal pages, and `/admin`). |
| `src/seo/categories.seo.ts` | SEO registry for category filter views (`/packages?category=morning`, `evening`, `private`, `buggy`, `experience`). |
| `src/seo/packages.seo.ts` | Manual SEO overrides and keyword strategies for all safari packages and desert activities, keyed by stable `packageId`. |
| `src/seo/seo.utils.ts` | Automatic SEO generator for new packages, canonical URL normalizer, template token replacement, sitemap XML builder, and `robots.txt` builder. |
| `src/seo/route-seo.ts` | Unified resolver that combines all registries and outputs metadata + JSON-LD structured data for both browser navigation and server prerendering. |
| `src/seo/inject-route-seo.ts` | Injects resolved `<title>`, meta tags, Open Graph tags, Twitter Cards, canonical URL, and JSON-LD into HTML responses. |
| `src/components/RouteSeoUpdater.tsx` | Keeps `<head>` tags and structured data synchronized as visitors navigate in the browser. |
| `scripts/prerender-seo.ts` | Generates static prerendered HTML documents, `dist/sitemap.xml`, and `dist/robots.txt` during `npm run build`. |

---

## 2. How to Change a Page Title or Description

1. Open `src/seo/pages.seo.ts`.
2. Find the page entry by `routePath` (for example, `'/about'` or `'/packages'`).
3. Edit `title` (keep **30–60 characters**) and/or `description` (keep **120–160 characters**).
4. Optionally update `ogTitle`, `ogDescription`, `ogImage`, `ogImageAlt`, and `lastModified`.

Example:

```ts
{
  pageId: 'page-about',
  routePath: '/about',
  title: 'About Us – Licensed Dubai Desert Safari Operators',
  description:
    'Operating in Dubai since 2017 with licensed 4x4 off-road drivers, roll-cage vehicle safety checks, reliable hotel pickups, and Arabian camp hospitality.',
  // ...
  lastModified: '2026-12-24',
}
```

### Dynamic placeholders supported on pages
- `{brand}` → Configured business/brand name
- `{eveningAed}` → Lowest live Evening Desert Safari price in AED
- `{morningAed}` → Lowest live Morning Desert Safari price in AED

---

## 3. How to Update a Package Description, Title, or Keywords

1. Open `src/seo/packages.seo.ts`.
2. Locate the package by `packageId` (e.g., `'pkg-evening-safari'`) or `routePath` (e.g., `'/evening-safari'`).
3. Update `title`, `description`, `primaryKeyword`, `secondaryKeywords`, or `longTailKeywords`.
4. Update `lastModified` to today's date (`YYYY-MM-DD`).

Example:

```ts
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
  ],
  // ...
}
```

### Dynamic placeholders supported on packages
- `{price}` → Live selling/discounted price in AED
- `{originalPrice}` → Original price before discount in AED
- `{discount}` → Discount percentage
- `{duration}` → Package duration
- `{brand}` → Configured brand name
- `{name}` → Package name

Because `{price}` is replaced automatically from live package data, you never have to manually update SEO text when prices change!

---

## 4. How Automatic SEO Generation Works for Newly Added Packages

When a new package is added (through the admin panel or `src/config/package-data.ts`), the SEO engine follows this **strict priority order**:

1. **Admin / runtime SEO override** (if supplied via existing `seoOverrides` in `SiteDataContext`)
2. **Manual override in `src/seo/packages.seo.ts`** (matched by `packageId` or `routePath`)
3. **The package's own `seoTitle` / `seoDescription` fields**
4. **Automatic generator (`generateDynamicPackageSeo` in `src/seo/seo.utils.ts`)**

When falling back to automatic generation:
- Creates a Dubai-focused `<title>` (≤ 60 characters) with the live AED price.
- Creates a concise meta description (≤ 160 characters) from the package description or real inclusions.
- Suggests relevant `primaryKeyword`, `secondaryKeywords`, and `longTailKeywords` based solely on actual package text and inclusions.
- Uses the package's `coverImage` and `coverAlt` (or defaults from `seo.config.ts`).
- Sets the canonical URL to `https://www.red-desertsarai.com/<routePath>`.
- Automatically assigns `noindex, nofollow` if `isPublished === false`.
- Adds valid `Service`, `Product`, and `TouristTrip` structured data (plus `FAQPage` only if the package has visible FAQs).

> **Note on runtime-only admin packages and crawlers:** Client-side navigation automatically resolves full SEO for new admin-created packages. However, server-side `/sitemap.xml` and build-time prerendered HTML files (`dist/<route>/index.html`) read from `src/config/package-data.ts` because existing API endpoints and Firestore rules were left untouched. To give a brand-new package build-time prerendered HTML and sitemap coverage, add it to `package-data.ts` (and optionally `packages.seo.ts`) and rebuild.

---

## 5. How to Customize SEO for a Newly Added Package

Add a new object to `PACKAGES_SEO_REGISTRY` inside `src/seo/packages.seo.ts`:

```ts
{
  packageId: 'pkg-your-new-package-id',
  slug: 'your-new-package-slug',
  routePath: '/your-new-package-route',
  categoryId: 'cat-evening', // or cat-morning, cat-private, cat-buggy, cat-experience
  title: 'Your New Desert Safari Dubai – AED {price}',
  description:
    'Book Your New Desert Safari Dubai at AED {price}. Highlight key verified inclusions, pickup details, and duration in 120–160 characters.',
  primaryKeyword: 'Your Primary Keyword',
  secondaryKeywords: ['Related Keyword 1', 'Related Keyword 2'],
  longTailKeywords: ['specific long tail search query in Dubai'],
  canonicalPath: '/your-new-package-route',
  robots: 'index, follow',
  schemaTypes: ['Service', 'TouristTrip', 'Product'],
  sitemapPriority: '0.85',
  changefreq: 'weekly',
  lastModified: '2026-12-24',
}
```

Manual entries always take priority over auto-generated metadata.

---

## 6. How to Manage Category Filter SEO

Edit `src/seo/categories.seo.ts` to update titles, descriptions, keywords, or sharing images for:
- `/packages?category=morning`
- `/packages?category=evening`
- `/packages?category=private`
- `/packages?category=buggy`
- `/packages?category=experience`

---

## 7. How Sitemap Entries and `robots.txt` Are Generated

- Both are generated from the single source of truth in `src/seo/seo.utils.ts`:
  - `buildSitemapXml()` includes all indexable pages from `pages.seo.ts`, all indexable category views from `categories.seo.ts`, and all indexable packages (`isPublished !== false`).
  - `buildRobotsTxt()` disallows `/admin`, `/admin/`, `/api/admin/`, and `/api/` and links crawlers to `https://www.red-desertsarai.com/sitemap.xml`.
- **At build time:** `scripts/prerender-seo.ts` writes `dist/sitemap.xml` and `dist/robots.txt`.
- **At runtime:** `server.ts` and `src/server/vercel-entry.ts` serve fresh `/sitemap.xml` and `/robots.txt` responses using the exact same helpers.
- **Security note:** `robots.txt` and `noindex` tags guide search engines only — they never replace real authentication.

---

## 8. How to Verify Canonical URLs

1. Run `npm run build` and check any generated HTML file, e.g. `dist/evening-safari/index.html`.
2. Look for:
   ```html
   <link rel="canonical" href="https://www.red-desertsarai.com/evening-safari" />
   ```
3. Verify:
   - It uses `https://` and `https://www.red-desertsarai.com`.
   - No trailing slash on subpages (only root `/` has a trailing slash).
   - Tracking params (`?utm_source=...`, `?fbclid=...`, `?gclid=...`) are stripped from canonicals.
   - Sensitive booking params (`?ref=...`, `?booking=...`, `?confirmation=...`) output `noindex, nofollow`.

---

## 9. Checking Structured Data (JSON-LD)

Each public page outputs clean, non-duplicate JSON-LD linked via stable `@id` references:
- `Organization` & `TravelAgency` / `LocalBusiness` (verified business info only, zero fake reviews/ratings)
- `WebSite` (homepage)
- `WebPage` / `CollectionPage` / `AboutPage` / `ContactPage` / `ItemPage`
- `BreadcrumbList`
- `Service`, `Product`, and `TouristTrip` on package pages (using live AED pricing)
- `FAQPage` **only** on pages with visible FAQs (`/`, `/faq`, and packages with FAQs)

You can inspect rendered JSON-LD by viewing page source or pasting a live URL into the Schema.org Validator once deployed.

---

## 10. Preparing for Future Google Search Console Setup

No third-party tracking or Google Search Console verification scripts have been added yet. When you are ready to connect Search Console later:
1. Verify ownership of `https://www.red-desertsarai.com/` via **DNS TXT record** (recommended) or by adding your verification token via your existing `VITE_GOOGLE_SITE_VERIFICATION` env setup if desired.
2. Submit `https://www.red-desertsarai.com/sitemap.xml` under **Sitemaps**.
3. Use **URL Inspection** on `/`, `/packages`, and your top safari routes to confirm indexing, canonicals, and structured data.
