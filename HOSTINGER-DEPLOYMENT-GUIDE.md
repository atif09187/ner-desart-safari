# Hostinger Deployment Guide — Dubai Desert Safari Tours

This guide covers deploying the production **Dubai Desert Safari Tours** application (`https://dubaidesertsafaritours.com`) on Hostinger using either:
1. **Option A: Hostinger Shared / Cloud Web Hosting (Apache / LiteSpeed Static `dist/` Upload)** — simplest and zero Node runtime overhead.
2. **Option B: Hostinger Node.js App / VPS (`server.ts` SSR Metadata + Live Dynamic SEO)** — ideal if you want Express SSR `<title>`, `<meta>`, JSON-LD, dynamic `/sitemap.xml`, and HTTP `404` / `301` status codes served dynamically per route.

---

## 1. Prerequisites & Environment Variables

Before building, configure `.env` locally or in your Hostinger Node.js panel (do **not** commit secrets or `SUPABASE_SERVICE_ROLE_KEY` into Git or frontend `VITE_*` variables):

```env
VITE_SUPABASE_URL="https://<your-project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<your-supabase-anon-public-key>"
SUPABASE_URL="https://<your-project-ref>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="<your-supabase-service-role-secret>"
ADMIN_PASSCODE="<fallback-passcode-if-supabase-unconfigured>"
ADMIN_SESSION_SECRET="<64-hex-characters-for-local-hmac-sessions>"
```

1. **Apply Database Migrations in Supabase**:
   Run in Supabase SQL Editor (in chronological order if initializing a fresh project — see `SUPABASE-INTEGRATION-GUIDE.md` for details):
   - `supabase/migrations/202612170001_dynamic_offers_schema.sql`
   - `supabase/migrations/202612170002_rls_functions_realtime_storage.sql`
   - `supabase/migrations/202612170003_promo_timers_testimonials_settings.sql`
   - `supabase/migrations/202612180001_scratch_coupons_system.sql`
   - `supabase/migrations/202612180002_bookings_support_crm.sql`
2. **Build Locally**:
   ```bash
   npm ci
   npm run lint
   npm run build
   ```
   Vite outputs the complete production bundle into `dist/`, automatically including:
   - `dist/.htaccess` *(copied from `public/.htaccess`)*
   - `dist/index.html`
   - `dist/assets/*` *(code-split JS/CSS chunks + hero WebP)*
   - `dist/src/assets/*` *(unbundled static tour photography)*
   - `dist/robots.txt`, `dist/sitemap.xml`, `dist/favicon.svg`

---

## 2. Option A: Hostinger Shared / Cloud Hosting (`public_html` Static + `.htaccess`)

*(Note: Full Scratch & Win persistence, `/api/bookings`, `/api/support-inquiries`, and `/admin` CRM endpoints require running **Option B: Node.js App / VPS (`server.ts`)**.)*

1. Log in to **Hostinger hPanel** → **Websites** → **Manage** → **File Manager**.
2. Open `public_html/` (back up any existing files first).
3. Upload the **entire contents** of your local `dist/` directory directly into `public_html/`.
4. Ensure **Show Hidden Files** is enabled in File Manager so `.htaccess` is visible and uploaded properly.
5. In hPanel → **Security** → **SSL**, verify Let's Encrypt SSL is **Active** for `dubaidesertsafaritours.com`.

---

## 3. Option B: Hostinger Node.js App / VPS (`server.ts` Express Server — Recommended)

Required for full-stack booking persistence (`POST /api/bookings`), Scratch & Win server timers, Support CRM inbox, dynamic SEO metadata, and `/admin` console APIs.

1. Build `dist/` first (`npm run build`), or build on the server (`Node.js 20+` LTS recommended).
2. Set environment variables in Hostinger Node.js panel (or systemd / PM2 environment):
   - `NODE_ENV=production`
   - `PORT=3000` *(or the port assigned by Hostinger / reverse proxy)*
   - `VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<your-supabase-anon-public-key>`
   - `SUPABASE_URL=https://<your-project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-secret>`
3. Start command (configured in `package.json`):
   ```bash
   npm start
   # executes: tsx server.ts
   ```
4. Configure Nginx / LiteSpeed reverse proxy in front of `http://127.0.0.1:3000` with HTTPS termination and verify:
   - `GET /` → `200 OK`
   - `GET /evening-safari` → `200 OK` with package JSON-LD
   - `GET /sitemap.xml` → `200 OK`
   - `GET /2-seater-dune-buggy` → `301` → `/dune-buggy`
   - `GET /nonexistent-test` → `404 Not Found` + `noindex, nofollow`

---

## 4. Post-Deploy Production Verification Checklist

- [ ] Domain loads cleanly over `https://dubaidesertsafaritours.com` with valid SSL padlock.
- [ ] Direct page refresh works on `/evening-safari`, `/morning-safari`, `/packages`, `/booking`, `/gallery`, `/support`, and `/admin`.
- [ ] Booking flow calculates `0–5 yrs = FREE`, `6–10 yrs = 50% off adult price`, and single-guest AED scratch discounts accurately, persisting orders via `POST /api/bookings`.
- [ ] Scratch & Win luxury ticket reveals smoothly, persists its 10-minute server countdown across page reloads, and marks coupons redeemed after checkout.
- [ ] Admin login succeeds at `/admin` using a Supabase Auth account registered in `public.admin_users`.
- [ ] Google Search Console sitemap submitted at `https://dubaidesertsafaritours.com/sitemap.xml`.
