# Red Desert Safari operations

## Vercel configuration
Open ner-desart-safari → Settings → Environment Variables. Select Production. Match Firebase Project Settings → Your apps → Web app to VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID and VITE_FIREBASE_APP_ID. These values are public in the bundle. Use red-desert-safari for FIREBASE_PROJECT_ID and the web project ID. Use (default) for FIREBASE_DATABASE_ID and VITE_FIREBASE_DATABASE_ID. Check SITE_URL and VITE_SITE_URL when changing domains and allow the domain in Firebase Authentication.

Keep FIREBASE_SERVICE_ACCOUNT_JSON and ADMIN_SESSION_SECRET server-only and sensitive. Never paste secrets into AI Studio, Git, logs or VITE_ variables. For key rotation, save a new authorized credential in Production, redeploy and verify the health and admin checks below before retiring the old key. Keep preview and local tests separate from production data.

## Release checks
Preserve src/lib/firebase.ts, server API routes and tests during AI Studio edits. Review the diff. Run npm ci, npm run test:checkout and npm run build in a clean test environment. Redeploy after changing environment variables. Check /api/health for HTTP 200 and firestoreReady true. Sign into /admin and verify a known booking reference against bookings, scratch_claims and scratch_redemptions. Check the discount was applied once. Verify signed-out admin API requests are rejected. On regression restore the last verified Vercel deployment and its environment configuration. A code rollback does not restore database contents.

Keep direct browser Firestore access denied. Use the authenticated backend for admin changes. Compare rules with production before publishing. On code 8 check Firestore usage, avoid repeated refreshes and reconcile existing receipts before retrying any order. A health check alone cannot confirm an order.

## Media and reviews
Keep image URLs while Storage is unavailable. Only after billing approval and bucket provisioning, verify the bucket name, review and deploy storage.rules to that bucket, set FIREBASE_STORAGE_BUCKET and MEDIA_UPLOADS_ENABLED=true server-side, then redeploy. Test an authorized WebP upload and public display in staging before rollout. Keep gallery, offers and banners separate. Store file references in Firestore. Disable uploads if access checks fail.

Keep Google reviews empty until the business owner authorizes a source. Add the API client on the server, keep credentials server-only and verify attribution and display permissions before publishing genuine reviews. Never seed sample ratings.
