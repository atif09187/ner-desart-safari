# Booking & Child Pricing Verification Tests

All **16 automated pricing scenarios** were executed directly against `src/config/package-data.ts` and `src/utils/pricing-engine.ts` via `npx tsx` with Node strict assertions (`node:assert/strict`) — **16/16 Passed**.

The identical business logic is implemented in SQL inside `supabase/migrations/004_child_pricing_and_security.sql` (`calculate_booking_quote` & `submit_booking_secure`).

---

## 1. Governing Business Rules

- **Children Aged `0–5` Years** (`<= childFreeMaxAge`, default `5`): **FREE (`AED 0`)**
- **Children Above `5` Years** (`6–10` years, `> childFreeMaxAge && <= childMaxAge`): **50% of the adult selling price** (`Math.round(adultSale * (1 - childDiscountPercentage / 100))`, default `50%`)
- **Guests `> childMaxAge` (`11+` years)**: Full adult ticket price (`adultSale`)
- **Fixed / Per-Vehicle / 2-Seater Buggy Packages** (`pricingMode = 'fixed_package'`, `pricingModel = 'per_vehicle'`, or `includedPersons > 0`): Priced flat per vehicle/buggy within guest capacity (`childrenTotalAed = 0`).

---

## 2. Verified Automated Test Matrix

| # | Package | Guests | Child Ages | Free Children | Discounted Children | Children Total | Final Total | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Evening Desert Safari (AED 115) | 1 Adult + 2 Children | `[2, 4]` | `2` | `0` | `AED 0` | `AED 115` | PASS |
| 2 | Evening Desert Safari (AED 115) | 1 Adult + 2 Children | `[3, 7]` | `1` | `1` | `AED 58` | `AED 173` | PASS |
| 3 | Evening Desert Safari (AED 115) | 1 Adult + 2 Children | `[6, 9]` | `0` | `2` | `AED 116` | `AED 231` | PASS |
| 4 | Evening Desert Safari (AED 115) | 2 Adults + 3 Children | `[1, 4, 8]` | `2` | `1` | `AED 58` | `AED 288` | PASS |
| 5 | Evening Desert Safari (AED 115) | 2 Adults + 3 Children | `[0, 5, 10]` | `2` | `1` | `AED 58` | `AED 288` | PASS |
| 6 | Evening Desert Safari (AED 115) | 2 Adults + 3 Children | `[6, 7, 9]` | `0` | `3` | `AED 174` | `AED 404` | PASS |
| 7 | Overage Anti-Spoofing Check | 1 Adult + 1 Child | `[11]` | `0` | `0` (billed as adult) | `AED 0` | `AED 230` | PASS |
| 8 | Morning Desert Safari (AED 140) | Unit Child Check | `>5` | — | — | `AED 70 / child` | — | PASS |
| 9 | VIP Evening Safari (AED 150) | Unit Child Check | `>5` | — | — | `AED 75 / child` | — | PASS |
| 10 | Morning Camel Safari (AED 170) | Unit Child Check | `>5` | — | — | `AED 85 / child` | — | PASS |
| 11 | Morning Quad Safari (AED 210) | Unit Child Check | `>5` | — | — | `AED 105 / child` | — | PASS |
| 12 | Evening Quad Safari (AED 220) | Unit Child Check | `>5` | — | — | `AED 110 / child` | — | PASS |
| 13 | VIP Evening Quad Safari (AED 250) | Unit Child Check | `>5` | — | — | `AED 125 / child` | — | PASS |
| 14 | Fixed Vehicle / Buggy Packages (`630`, `640`, `830`, `830`, `1480`) | 1 Adult + 1 Child | `[7]` | Flat rate | Flat rate | `AED 0` | `630 / 640 / 830 / 830 / 1480` | PASS |
| 15 | BOGO Adults Promo + Mixed Children | 2 Adults + 2 Children | `[2, 8]` | `1` (+1 Free Adult) | `1` | `AED 58` | `AED 173` | PASS |
| 16 | Admin Custom Rule Override (`0–6` free, `40%` off) | 1 Adult + 2 Children | `[6, 8]` | `1` | `1` | `AED 69` | `AED 184` | PASS |

---

## 3. UI & Admin Consistency Checklist

- **`PackageCard.tsx`**: Displays `Child 0–5 yrs: Free · 6–10 yrs: AED <50% rate> (50% off)` on per-person cards and flat capacity message on vehicle/buggy cards.
- **`PackageDetailPage.tsx`**: Sticky sidebar quote provides child age dropdowns whenever `children > 0`, displays free vs discounted child savings live, and forwards `&ages=...` cleanly to `/booking`.
- **`BookingPage.tsx`**: Step 2 shows explicit Child Pricing Policy banner + per-child age `<select>` (`0..childMaxAge`); Step 3, Step 5 Review, Step 6 Confirmation, WhatsApp prefill, and Sticky Live Fare Summary display Adults, Free Children (`0–5 yrs = AED 0`), and Discounted Children (`6–10 yrs @ 50%`) separately.
- **`AdminPage.tsx` & `PackageEditorModal.tsx`**: Admin Settings lets super-admins change global `childMinAge`, `childFreeMaxAge`, `childMaxAge`, and `childDiscountPercentage`; per-package modal allows package-level overrides; Admin Bookings Inbox displays `freeChildrenCount`, `discountedChildrenCount`, `childrenTotalAed`, and exact `childrenAges`.
