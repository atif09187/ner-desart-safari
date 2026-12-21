# Hostinger Deployment Guide — Dubai Desert Safari Tours

This guide covers deploying the production **Dubai Desert Safari Tours** application (`https://dubaidesertsafaritours.com`) on Hostinger using either:
1. **Option A: Hostinger Shared / Cloud Web Hosting (Apache / LiteSpeed Static `dist/` Upload)** — simplest and zero Node runtime overhead.
2. **Option B: Hostinger Node.js App / VPS (`server.ts` SSR Metadata + Live Dynamic SEO)** — ideal if you want Express SSR `<title>`, `<meta>`, JSON-LD, dynamic `/sitemap.xml`, and HTTP `404` / `301` status codes served dynamically per route.

---

## 1. Prerequisites & Environment Variables

Before building, configure all required Firebase Web SDK (`VITE_FIREBASE_*`) and server-side Admin SDK variables in your `.env` or Hostinger Node.js panel (see `.env.example`; do **not** commit private service account keys into Git or frontend `VITE_*` variables):

```env
FIREBASE_PROJECT_ID="<your-firebase-project-id>"
# Optional server-side Admin SDK credentials (provide JSON or client email + private key):
# FIREBASE_SERVICE_ACCOUNT_JSON="<service-account-json>"
```

1. **Deploy Firebase Rules & Indexes**:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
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
   - `FIREBASE_PROJECT_ID=<your-firebase-project-id>`
   - Optional: `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`) for server-side Admin SDK verification and direct Firestore sync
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
- [ ] Admin login succeeds at `/admin` using a Firebase Auth administrator account.
- [ ] Google Search Console sitemap submitted at `https://dubaidesertsafaritours.com/sitemap.xml`.
