# Red Desert Safari — production hardening and verification

This update preserves the existing page layouts, navigation, branding, media and package data. It changes only infrastructure, API behavior, booking confirmations, security checks, synchronization and SEO metadata.

## What changed

- Booking confirmation now requires a valid server receipt; a network error, HTML response or missing booking record cannot produce a success screen.
- Booking, customer/payment records, offer usage and scratch redemption are saved in one version-checked Firestore transaction. Retry the same booking details after a temporary error; duplicate requests return the original receipt.
- The scratch coupon must be tied to the current visitor's active claim. Standalone redemption endpoints now require booking checkout. Browser visitor identity is synchronized with the server cookie.
- Production mutations fail closed when Firestore is unavailable. Temporary local JSON is available **only** when explicitly enabled in a non-production local environment.
- Admin access requires a verified Firebase Auth token, a valid active administrator profile, and the appropriate role. Production local passcode fallback is disabled. Browser clients cannot write directly to Firestore; all mutations go through the server.
- API health performs an actual Firestore read and returns JSON HTTP 503 when unavailable.
- Offer timers and analytics persist to Firestore. Cross-instance revision checks detect overlapping writes. Real-time Firebase listeners and visible-tab refreshes replace long-lived serverless SSE polling on the storefront.
- Known static public routes and /admin have build-generated route-specific SEO HTML; /admin remains noindex. Runtime route metadata and existing SPA routing are preserved.

## Before going live (Vercel settings)

Use the existing Firebase project. Do not create or share service account secrets in GitHub, chat, or screenshots.

Required Vercel environment variable names (set for Production; use a separate test Firebase project for Preview if possible):

| Variable | Where it comes from |
| --- | --- |
| VITE_FIREBASE_API_KEY | Firebase Console → Project settings → General → registered Web app |
| VITE_FIREBASE_AUTH_DOMAIN | Same Web app configuration |
| VITE_FIREBASE_PROJECT_ID | Same Firebase project ID |
| VITE_FIREBASE_STORAGE_BUCKET | Web app configuration; this site does not require Storage uploads |
| VITE_FIREBASE_MESSAGING_SENDER_ID | Web app configuration |
| VITE_FIREBASE_APP_ID | Web app configuration |
| VITE_FIREBASE_DATABASE_ID | Actual Firestore database ID, normally (default) |
| FIREBASE_PROJECT_ID | Same project as VITE_FIREBASE_PROJECT_ID |
| FIREBASE_DATABASE_ID | Same database as VITE_FIREBASE_DATABASE_ID, normally (default) |
| FIREBASE_SERVICE_ACCOUNT_JSON | Firebase Console → Project settings → Service accounts → generate private key; paste full valid JSON into Vercel's **server-only** environment variable |
| SITE_URL | Optional canonical production URL including https:// |
| VITE_SITE_URL | Same optional canonical production URL for browser SEO |

Instead of FIREBASE_SERVICE_ACCOUNT_JSON, the server also supports FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY together with FIREBASE_PROJECT_ID. Do not set conflicting credentials. Firebase Admin Auth requires a service account with permission to query Firebase Auth users and Firestore data.

Leave ADMIN_PASSCODE and ALLOW_LOCAL_JSON_STORE unset/false in production. ADMIN_SESSION_SECRET is only needed for the optional local preview passcode mode. VITE_FIREBASE_MEASUREMENT_ID is optional. When using a canonical domain, set both SITE_URL and VITE_SITE_URL; otherwise the app uses the deployment/request origin.

## Firebase Console

1. Enable Authentication → Sign-in method → Email/Password. Add the production and preview hosting domains to Authentication's authorized domains as appropriate.
2. Ensure the intended Firebase Auth administrator's email is verified. Copy that user's UID.
3. In Firestore, create (or inspect) the document at admins/{the exact Auth UID}. Fields: email (string, same verified email), role (string, super_admin), isActive (boolean, true). Existing valid profiles are not overwritten. Optional server bootstrap with FIREBASE_ADMIN_EMAIL and matching public VITE_FIREBASE_ADMIN_EMAIL is supported, but creating the exact UID document manually is preferred.
4. Inspect the existing Firestore rules and deploy the repository's updated firestore.rules and firestore.indexes.json to the **same database/project**. They retain published-content reads, verified active admin reads and owner-only chat reads; browser writes are denied because the server APIs perform writes via Firebase Admin SDK. If another app shares this Firebase project, review its access requirements before applying these rules.
5. No manual creation of every operational collection is necessary. Initial settings / catalog / connection documents are created idempotently; bookings, payment_records, customers, contact_inquiries, scratch_claims, scratch_redemptions, server_state, offer_analytics, visitor_offer_timers, notifications, etc. appear when a valid operation first writes them. Existing deliberately empty catalogs are preserved; the admin Sync Defaults action can seed them explicitly.
6. Redeploy after updating environment variables. Open https://YOUR-DOMAIN/api/health. A connected configuration reports HTTP 200 with ok:true and firestoreReady:true. A 503 must be investigated in Vercel logs; do not interpret it as a successful live system.

## Verification procedure

Local (Node 24):

    npm ci
    npm run lint
    npm test
    npm run build

For executable Firestore rules tests, use a local emulator, never live customer data:

    npx firebase-tools emulators:exec --only firestore --project demo-red-desert-safari "npm run test:rules"

The tests are skipped when no local emulator is available. The backend tests use an in-memory transaction double and local development-only storage; they do not require or contact the production Firebase project.

After deploying a Preview connected to a test Firebase project:
- Check /api/health.
- Verify /admin direct URL, reload, sign-in, sign-out, role restrictions and viewing data.
- Reveal a scratch card, reload, confirm expiry and a duplicate reveal is blocked.
- Submit an ordinary and a scratch-discounted test booking. Validate booking reference, payment record, customer record, notifications and coupon redemption in the admin panel and Firestore. Repeat identical request after simulated response loss and confirm no duplicate.
- Change an offer, package, and scratch setting through the admin APIs and confirm the public site reflects them.
- Verify sitemap.xml, robots.txt, package route titles/canonicals and admin noindex.
- Confirm no customer data, auth token, private key or service account JSON is exposed in the client bundle.

The existing architecture still hydrates operational collections into a server cache. Revision checks improve correctness but a large customer history can increase Firestore reads/cold-start time; for a high-traffic site, migrate to paginated and targeted queries. No paid Firebase Storage plan is required for the existing static assets.

