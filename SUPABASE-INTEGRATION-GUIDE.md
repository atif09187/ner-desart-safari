# Supabase Integration & Setup Guide — Full Operations & Offers Platform

This application supports dual-mode operation:
1. **Connected to Supabase (Production)**: Persistent PostgreSQL storage, Row-Level Security (RLS), Supabase Auth admin logins, `offer-banners` Storage uploads, atomic PostgreSQL redemption & booking RPCs, automatic admin notification triggers, and Supabase Realtime storefront sync.
2. **Local Preview / Fallback Mode**: When Supabase environment variables are not configured yet, the Express API routes (`/api/*`) automatically persist offers, bookings, customers, package price overrides, website settings, support inquiries, notifications, and scratch coupons in `.data/offers-store.json`, enforce server-side validation, push instant updates via SSE (`/api/offers/stream`), and protect `/admin` with an HMAC-signed Bearer token.

---

## 1. Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git):

```env
PORT=3000

# Public (safe for Vite browser bundle)
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

# Private Server-Only (NEVER prefix with VITE_)
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

# Fallback Admin Auth (used only if Supabase Auth is unconfigured)
ADMIN_PASSCODE=choose-a-strong-passcode
ADMIN_SESSION_SECRET=generate-64-hex-characters
```

**Security rule**: Never place `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`, or `ADMIN_SESSION_SECRET` in any `VITE_*` variable or client file (`src/`). Only `server.ts` and `src/server/*` read `SUPABASE_SERVICE_ROLE_KEY`.

---

## 2. Run Executable SQL Migrations in Supabase

Execute these seven idempotent, non-destructive files in chronological order via **Supabase Dashboard -> SQL Editor** (or `supabase db push`):

1. `supabase/migrations/202612170001_dynamic_offers_schema.sql`
   - Creates `admin_users`, `offers`, `offer_eligibility_rules`, `offer_coupons`, `offer_redemptions`, `offer_analytics_events`, `offer_analytics_summary` view, `Asia/Dubai` timezone helpers (`dubai_now()`, `dubai_today()`), `CHECK` constraints, and indexes.
2. `supabase/migrations/202612170002_rls_functions_realtime_storage.sql`
   - Enables RLS and least-privilege policies (`is_offer_admin()`, `is_offer_editor()`) on all offer tables.
   - Creates `offer-banners` public Storage bucket (5 MB cap, JPEG/PNG/WebP/AVIF) and admin-only write/delete Storage policies.
   - Creates `evaluate_offer_eligibility` and `redeem_offer_atomic` PostgreSQL RPC functions (`FOR UPDATE` row locking, duplicate booking reference guard, per-customer limit check).
   - Adds `offers`, `offer_eligibility_rules`, and `offer_coupons` to `supabase_realtime`.
3. `supabase/migrations/202612170003_promo_timers_testimonials_settings.sql`
   - Adds countdown mode (`fixed_deadline` vs `evergreen_visitor`), duration value/unit (`seconds`, `minutes`, `hours`, `days`), and `timer_version` columns to `offers`.
   - Creates `promotion_settings`, `offer_visitor_timers` (`get_or_create_visitor_offer_timer` RPC), and `testimonials`.
4. `supabase/migrations/202612180001_scratch_coupons_system.sql`
   - Creates `scratch_settings`, `scratch_rewards` (admin-configurable single-guest fixed AED discount coupons), `scratch_claims` (1 scratch per browser per Dubai calendar day + genuine server-persisted 10-minute timer), and `scratch_redemptions` with atomic redemption RPC (`redeem_scratch_coupon_atomic`).
   - Adds `scratch_settings` and `scratch_rewards` to `supabase_realtime`.
5. `supabase/migrations/202612180002_bookings_support_crm.sql`
   - Creates `bookings` (persistent reservations with itemized add-ons, coupon code, original/discount/final AED totals, order/payment statuses, pickup details, and admin dispatch notes) and `support_inquiries` (customer messages from Support & Contact pages).
   - Enforces strict admin-only RLS (`public.is_offer_admin()` / `public.is_offer_editor()`) and adds `bookings` and `support_inquiries` to `supabase_realtime`.
6. `supabase/migrations/202612180003_booking_channel_and_idempotency.sql`
   - Adds `booking_channel` (`direct_request` vs `whatsapp_inquiry`) and unique `client_request_id` idempotency guard on `bookings`.
7. `supabase/migrations/202612180004_complete_packages_settings_notifications_analytics.sql`
   - Adds `'bogo_adults'` support to `offers_discount_type_check`.
   - Creates `safari_packages` (live editable base/sale/private 4x4 AED pricing, availability, featured flag, published toggle, sort order) and `site_settings` (singleton storefront WhatsApp, contact desk, announcement bar, hero copy, and child free age config).
   - Creates `admin_notifications` + automatic PostgreSQL `AFTER INSERT` triggers on `bookings`, `support_inquiries`, and `scratch_redemptions`.
   - Creates `generate_unique_coupon_code` helper, `create_validated_booking_atomic` RPC, and revenue views (`revenue_report_by_package`, `revenue_report_daily`).
   - Adds `safari_packages`, `site_settings`, and `admin_notifications` to `supabase_realtime`.

---

## 3. Manual Supabase Configuration Checklist

Complete these steps once in your Supabase project:

1. **Create an Admin User in Authentication -> Users**:
   - Click **Add user -> Create new user** with your admin email and strong password.
   - Copy the generated User UUID.
2. **Grant Admin Console Access in `public.admin_users`**:
   Run this SQL in Supabase SQL Editor (replace the UUID and email):
   ```sql
   INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
   VALUES (
     'PASTE-AUTH-USER-UUID-HERE',
     'admin@yourdomain.com',
     'Reservations Admin',
     'super_admin',
     true
   )
   ON CONFLICT (user_id) DO UPDATE
   SET role = EXCLUDED.role, is_active = true;
   ```
3. **Verify Realtime Publication**:
   In **Database -> Publications -> supabase_realtime**, confirm `offers`, `offer_eligibility_rules`, `offer_coupons`, `promotion_settings`, `testimonials`, `scratch_settings`, `scratch_rewards`, `bookings`, `support_inquiries`, `safari_packages`, `site_settings`, and `admin_notifications` are enabled.
4. **Verify Storage Bucket**:
   In **Storage**, confirm the `offer-banners` bucket exists and is marked **Public** (read-only for visitors; upload/delete restricted to rows in `admin_users`).
5. **Deploy Environment Variables**:
   Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` to your hosting environment (Node.js / VPS / Render / Railway) and start with `npm run start` (`node server.ts` or `tsx server.ts`).

---

## 4. Dubai Timezone Scheduling (`Asia/Dubai`)

All offer start/end timestamps (`start_at`, `end_at`), daily scratch limits (`dubai_date`), eligibility travel dates, and storefront expiry countdowns evaluate strictly against **`Asia/Dubai` (UTC+4)** on PostgreSQL (`public.dubai_now()`), Express validation endpoints (`/api/offers/validate`, `/api/bookings`), and browser UI components. Expired, paused, draft, future-scheduled, or usage-exhausted offers are automatically hidden from visitors and rejected server-side.
