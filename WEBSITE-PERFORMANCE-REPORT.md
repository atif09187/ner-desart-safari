# Website Performance & Security Report — Dubai Desert Safari Tours

All metrics below are directly measured from `vite build` output, codebase inspection, and live Express `curl` response checks on `server.ts`. External Lighthouse / PageSpeed Insights field runs were not executed inside this isolated sandbox.

---

## 1. Bundle & Code-Splitting Breakdown (`vite build` Measured Output)

Build time: **1.41s** (`vite v8.3.8`, 1,758 modules transformed).

| Asset / Chunk | Raw Size | Gzip Size | Load Strategy |
| --- | --- | --- | --- |
| `dist/index.html` | `3.42 kB` | `1.19 kB` | Preloads hero WebP + fonts |
| `dist/assets/index-*.css` | `49.94 kB` | `9.24 kB` | Single purged Tailwind CSS bundle |
| `dist/assets/index-*.js` | `252.21 kB` | `56.35 kB` | Core app shell + Home route |
| `dist/assets/vendor-react-*.js` | `444.02 kB` | `136.64 kB` | Shared React + Router runtime |
| `dist/assets/vendor-supabase-*.js` | `217.54 kB` | `56.27 kB` | Supabase client vendor chunk |
| `dist/assets/vendor-icons-*.js` | `32.53 kB` | `12.01 kB` | Tree-shaken `lucide-react` icons |
| `dist/assets/BookingPage-*.js` | `56.56 kB` | `9.61 kB` | Route-lazy (`React.lazy`) |
| `dist/assets/PackageDetailPage-*.js` | `29.23 kB` | `5.77 kB` | Route-lazy (`React.lazy`) |
| `dist/assets/AdminPage-*.js` | `135.59 kB` | `20.98 kB` | Route-lazy (`React.lazy`, admin only) |
| `dist/assets/DesertScene-*.js` + `vendor-three` | `12.13 kB` + `578.90 kB` | `5.04 kB` + `144.81 kB` | Deferred via dynamic `import()` inside `requestIdleCallback` (never blocks initial render / LCP) |
| `dist/assets/hero_prado_dubai_dunes_*.webp` | `102.33 kB` | — | Preloaded (`fetchpriority="high"`) for fast LCP |

---

## 2. Optimizations Applied in This Release

1. **Removed Unused NPM Dependencies**:
   - Verified via `grep` across `src/`, `server.ts`, `index.html`, and `vite.config.ts` and removed unused `@google/genai`, `dotenv`, and `motion` from `package.json`.
2. **Hero & Media Loading Hygiene**:
   - Hero image uses preloaded WebP (`102.33 kB`, `fetchpriority="high"`) in `index.html`.
   - Below-the-fold cards (`PackageCard`, `GalleryPage`, `BookingPage` package picker) use `loading="lazy"` and `OptimizedImage` aspect-ratio containers (`aspect-[4/3]`, `aspect-[16/9]`) to minimize CLS.
   - Three.js 3D hero enhancement loads asynchronously after idle callback, keeping critical path fast on mobile devices.
3. **Caching & Compression Readiness**:
   - **Apache / Hostinger Shared Hosting (`public/.htaccess`)**: Long-lived `ExpiresByType` (1 year for `/assets/`, CSS, JS, WebP/AVIF/SVG/WOFF2), `no-cache` on `index.html`, and `mod_deflate` GZIP rules.
   - **Node Express Server (`server.ts`)**: `30d immutable` cache on `/assets`, `no-cache, no-store, must-revalidate` on dynamic HTML SSR responses, and `30s` in-memory cache for public Supabase SEO metadata lookups.

---

## 3. Security Hardening Summary

- **HTTP Security Headers** (verified live via `curl -sI http://127.0.0.1:3000/` and configured in `public/.htaccess`):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `app.disable('x-powered-by')` enabled in `server.ts`
- **Server-Side Pricing Authority**:
  - Client calculations cannot override totals persisted in `public.bookings`. All inserts flow exclusively through Postgres `SECURITY DEFINER` RPC `public.submit_booking_secure(...)` invoking `public.calculate_booking_quote(...)`.
  - Child ages `> childMaxAge` are automatically billed at full adult ticket price on the server (`calculate_booking_quote` & `pricing-engine.ts`) to prevent age tampering.
- **No Secret Leakage**:
  - Zero occurrences of `SUPABASE_SERVICE_ROLE_KEY`, private keys, or `dangerouslySetInnerHTML` in source files.
