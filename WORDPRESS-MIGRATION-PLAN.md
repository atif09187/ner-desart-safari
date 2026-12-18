# WordPress Migration & Compatibility Plan — Dubai Desert Safari Tours

This document outlines a practical, non-destructive migration path if **Dubai Desert Safari Tours** is moved onto WordPress on Hostinger without losing existing URL structure, SEO equity, package data, or child-pricing parity.

> Note: WordPress runtime integration was not executed in this Node/React workspace; this plan documents the exact technical mapping required for parity.

---

## 1. Two Recommended Deployment Architectures

### Strategy A — WordPress Hybrid (Lowest Risk, Preserves Current Booking Engine)
- Run WordPress (`https://dubaidesertsafaritours.com`) for editorial pages/blog/CMS while keeping the **Supabase** backend or embedding the compiled React Booking Calculator (`/booking`) as a standalone Hostinger sub-app or WordPress shortcode mount.
- **Pros**: Zero loss of server-side RPC pricing validation (`calculate_booking_quote`, `submit_booking_secure`) and zero loss of real-time Supabase Support Chat.

### Strategy B — Full Native WordPress Implementation
Migrate all 16 tours/activities, booking logic, child-tier rules, and SEO metadata into WordPress Custom Post Types & plugins.

---

## 2. Exact WordPress Schema & Plugin Mapping

| Current App Entity | WordPress Equivalent |
| --- | --- |
| `SAFARI_PACKAGES` (16 items) | Custom Post Type: `safari_package` + Custom Taxonomy `safari_category` (`morning-safari`, `evening-safari`, `private-safari`, `dune-buggy`, `experience`) |
| Package Pricing Fields (`adultPrice`, `sellingPrice`, `childFreeMaxAge`, `childMaxAge`, `childDiscountPercentage`, `pricingMode`) | ACF Pro / Custom Post Meta fields (`_adult_orig_aed`, `_adult_sale_aed`, `_pricing_mode`, `_child_free_max_age=5`, `_child_max_age=10`, `_child_discount_pct=50`) |
| `bookings` + `submit_booking_secure` RPC | Custom REST endpoint (`wp-json/ddst/v1/quote` + `/book`) or WooCommerce Booking / Custom `wp_ddst_bookings` table enforcing server-side `0–5 FREE` & `>5 = 50%` calculation |
| `promotional_offers` | ACF Options / Custom Post Type `safari_offer` (`bogo_adults`, `percentage`, `fixed_amount`, `coupon_code`) |
| `route-seo.ts` JSON-LD & Meta | Yoast SEO or Rank Math SEO configured with matching canonical URLs, `Product` / `TouristTrip` / `FAQPage` / `LocalBusiness` schema |
| `GALLERY_LIST` | WordPress Media Library + Gallery CPT / Gutenberg gallery block with WebP conversion |

---

## 3. URL Parity & 301 Redirect Preservation

WordPress **Permalinks** should use **Post Name (`/%postname%/`)** with custom rewrite base removed for `safari_package` (or explicit rewrite rules) so every existing Google-indexed slug remains identical:

- `/`
- `/packages`
- `/evening-safari`, `/vip-safari`, `/evening-safari-quad-bike`, `/vip-evening-safari-quad-bike`, `/evening-safari-dune-buggy`
- `/morning-safari`, `/morning-safari-camel-trekking`, `/morning-safari-quad-bike`
- `/overnight-safari`, `/premium-safari`
- `/private-dune-bashing`, `/private-desert-safari-bbq-dinner`, `/luxury-private-desert-safari`
- `/quad-biking`, `/dune-buggy`, `/camel-riding`, `/sandboarding`
- `/about`, `/gallery`, `/reviews`, `/faq`, `/contact`, `/support`, `/booking`, `/privacy-policy`, `/terms`, `/cancellation-policy`

Preserve existing 301 redirects in `.htaccess` or Rank Math Redirections:
- `/pages/<slug>.html` → `/<slug>` (`301`)
- `/2-seater-dune-buggy` → `/dune-buggy` (`301`)
- `/private-safari` → `/packages?category=private` (`301`)

---

## 4. Porting Child Pricing Rules (`0–5 Free`, `>5 = 50% Off`) into PHP/WordPress

Any WordPress booking handler (PHP `WP_REST_Request` callback or WooCommerce cart hook) must calculate totals server-side identically to `src/utils/pricing-engine.ts` and `supabase/migrations/004_child_pricing_and_security.sql`:

```php
function ddst_calculate_child_quote(float $adult_sale, array $ages, int $free_max = 5, int $child_max = 10, int $discount_pct = 50): array {
    $child_unit = (int) round($adult_sale * (1 - $discount_pct / 100));
    $free = 0; $discounted = 0; $overage_adults = 0;

    foreach ($ages as $raw_age) {
        $age = max(0, (int) $raw_age);
        if ($age <= $free_max) {
            $free++;
        } elseif ($age <= $child_max) {
            $discounted++;
        } else {
            $overage_adults++;
        }
    }
    return [
        'free_children' => $free,
        'discounted_children' => $discounted,
        'overage_adults' => $overage_adults,
        'children_total_aed' => $discounted * $child_unit,
    ];
}
```

---

## 5. Cutover Steps on Hostinger

1. Build and test WordPress site on a staging subdomain (e.g. `staging.dubaidesertsafaritours.com`).
2. Import all 16 packages, images, FAQs, and SEO metadata (`seoTitle`, `seoDescription`).
3. Verify every URL from `sitemap.xml` returns HTTP `200`, legacy URLs return `301`, and unknown URLs return `404`.
4. Submit updated WordPress `sitemap_index.xml` in Google Search Console immediately after DNS/document-root switch.
