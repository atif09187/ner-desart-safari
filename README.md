# Dubai Desert Safari Tours (`dubaidesertsafaritours.com`)

Production-ready multi-page Dubai Desert Safari tourism website featuring an interactive Three.js 3D golden-hour desert dune and 4x4 safari SUV hero, multi-language support (English, Arabic RTL, Hindi), centralized package/pricing configuration, 7-step booking workflow, and Firebase backend architecture.

## Centralized Configuration Files

- `src/config/contact-config.ts` — Single source of truth for WhatsApp number, default messages, business email, phone number, and social links.
- `src/config/package-data.ts` — Central repository for all safari packages (`Evening`, `Morning`, `Overnight`, `VIP`, `Private`, `Premium`) and desert activities (`Quad Biking`, `Dune Buggy`, `Camel Riding`, `Sandboarding`) with dynamic discount calculation.
- `src/config/website-config.ts` — Desert experience highlights, verified trust pillars, configurable seasonal offers, YouTube video reel metadata, sample reviews, and general FAQs.
- `src/config/image-config.ts` — Central media registry and gallery categories.
- `src/config/support-config.ts` — Modular support chat settings and session storage keys.

## Firebase Integration

`src/lib/firebase.ts` and `src/server/firebase-admin.ts` configure Firebase Authentication and Cloud Firestore exclusively through environment variables (see `.env.example` and `FIREBASE-SETUP.md`). All website images, gallery photos, and logos are served directly from website hosting. Never store service account credentials or private keys in frontend code.

## Commands

- `npm run dev` — Starts the Express + Vite development server with per-route SEO metadata injection on port `3000`.
- `npm run build` — Compiles the production bundle into `dist/`.
- `npm run lint` — Runs TypeScript static verification (`tsc --noEmit`).
