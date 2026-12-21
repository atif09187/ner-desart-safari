# Firebase Setup & Vercel Deployment Guide

This Desert Safari website uses **Firebase Authentication**, **Cloud Firestore**, and **Firebase Security Rules**, designed to stay compatible with the **Firebase Spark (Free) Plan** and **Vercel** serverless deployments.

---

## 1. Create or Select a Firebase Project (Spark Free Plan)
1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** (or select your existing project).
3. Keep the project on the **Spark (Free)** plan. You do **not** need Cloud Functions or paid billing for this app.
4. Go to **Build → Firestore Database → Create database**.
   - Choose a region close to your visitors (e.g., `eur3` or `me-central1` / `asia-south1`).
   - Start in **Production mode** (we will deploy `firestore.rules` in step 5).

---

## 2. Register a Web App & Copy Public Client Keys
1. In Firebase Console, open **Project settings → General → Your apps**.
2. Click the Web icon (`</>`), enter an app nickname, and click **Register app**.
3. Copy the values from `firebaseConfig` into your `.env` (local) and Vercel Environment Variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (optional, if Analytics is enabled)
   - `VITE_FIREBASE_DATABASE_ID` (use `(default)` for standard Spark projects, or your named database ID)
   - `VITE_FIREBASE_ADMIN_EMAIL` (optional, verified admin email hint; always also create `admins/{uid}` in Firestore)

> This application reads Firebase configuration exclusively from environment variables — no bundled config files are used.

---

## 3. Enable Firebase Authentication
1. In Firebase Console, open **Build → Authentication → Get started**.
2. Under **Sign-in method**:
   - Enable **Email/Password** (required for the existing `/admin` email & password sign-in form).
   - Optionally enable **Google** if you plan to use Google Sign-In.
3. Under **Settings → Authorized domains**, add your production domain(s) (e.g., `your-site.vercel.app` and your custom domain).

---

## 4. Create the Admin Account
1. In **Authentication → Users**, click **Add user** and enter your admin email and a strong password.
2. Copy the newly created user's **UID**.
3. Ensure the admin email is marked **verified** (send a verification email or verify via your identity provider). `firestore.rules` requires `email_verified == true`.
4. In **Firestore Database**, create a collection named `admins` and add a document whose **Document ID** is the user's exact **UID**:
   ```json
   {
     "email": "admin@yourdomain.com",
     "role": "super_admin",
     "isActive": true
   }
   ```
   Supported roles: `super_admin`, `offer_admin`, `analyst`.

---

## 5. Deploy Security Rules & Indexes
From your project folder (with Firebase CLI installed via `npm i -g firebase-tools`):

```bash
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules,firestore:indexes
```

`firebase.json` points to the default `(default)` Firestore database for your manually created project. If you created a named Firestore database instead, add `"database": "<your-database-id>"` under `"firestore"` in `firebase.json`.

Always review `firestore.rules` before deploying to production to confirm access rules match your business requirements.

---

## 6. Configure Server-Side Environment Variables on Vercel
Open **Vercel → Your Project → Settings → Environment Variables** and add:

### Required (Frontend + Token Verification)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (optional)
- `VITE_FIREBASE_DATABASE_ID` (use `(default)` for standard Spark projects)
- `FIREBASE_PROJECT_ID` (same as `VITE_FIREBASE_PROJECT_ID`)
- `FIREBASE_DATABASE_ID` (same as `VITE_FIREBASE_DATABASE_ID`)
- `ADMIN_SESSION_SECRET` (random secret, 16+ characters)

### Optional (Server-Side Direct Firestore Sync on Vercel)
By default, Vercel `/api/*` routes verify Firebase ID tokens using only `FIREBASE_PROJECT_ID` (no private key required) and safely serve local fallback state if Admin SDK credentials are absent.

To enable direct server-side Cloud Firestore read/write persistence from Vercel API routes (`/api/bookings`, `/api/scratch/*`, `/api/offers/*`, `/api/admin/*`):
1. In Firebase Console, open **Project settings → Service accounts → Generate new private key**.
2. Add it to Vercel **only** as secret server env vars (choose **Option A** or **Option B**):
   - **Option A**: `FIREBASE_SERVICE_ACCOUNT_JSON` = single-line minified service account JSON `{"type":"service_account",...}`
   - **Option B**: `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` (keep `\n` newlines escaped)
3. Optionally set `FIREBASE_ADMIN_EMAIL` (server-side) and `VITE_FIREBASE_ADMIN_EMAIL` (client-side) to your verified super admin email, and always create the matching `admins/{uid}` document in Firestore.
4. **Never** commit the service account JSON file to Git and **never** prefix private credentials with `VITE_`.

### Optional Domain Override
Leave `SITE_URL` and `VITE_SITE_URL` blank to let the app automatically detect the active domain for canonical URLs, `/robots.txt`, and `/sitemap.xml`.

---

## 7. Initialize Default Data (Non-Destructive)
1. Deploy your app to Vercel (or start locally).
2. Sign in at `/admin`.
3. Go to **Settings → Cloud Sync Status**.
4. Click **Check Connection** to verify live Firestore connectivity.
5. Click **Sync Default Records** to initialize missing offers, scratch rewards, and gallery defaults **without overwriting** any existing database entries.

---

## 8. Spark Free Plan Quota Best Practices
This app is already optimized for Firebase's free Spark tier:
- All public storefront queries (`gallery`, `packages`, `testimonials`, `offers`, `reviews`) enforce bounded `limit(...)` clauses.
- High-volume reads use one-time fetches (`getDoc`/`getDocs` or `/api/*`) with real-time `onSnapshot` reserved for live settings, gallery, packages, and active support chat threads.
- Never seed data automatically on page load.
- Avoid uploading raw base64 images directly into Firestore documents.

---

## 9. Verify Vercel Build & API Health
Run locally before pushing:
```bash
npm run lint
npm run build
```
After deploying to Vercel, verify:
- `GET https://<your-domain>/api/health` returns JSON `{ "ok": true, "runtime": "vercel", "firebaseConfigured": true }`.
- `GET https://<your-domain>/api/scratch/state` returns valid JSON (never HTML).
- Direct visits and browser refreshes on `/admin`, `/evening-safari`, and `/booking` load cleanly.

---

## 10. Troubleshooting
- **Scratch Card invalid JSON error**: Ensure `vercel.json` is committed and `npm run build` completes so `api/index.mjs` is generated and serves `/api/*`. Check `GET /api/health` to confirm JSON response.
- **Admin login says Email/Password not enabled**: Enable **Email/Password** in Firebase Console → Authentication → Sign-in method.
- **Admin login denied after entering password**: Verify the user's email is verified AND `admins/{uid}` exists with `isActive: true` and a valid `role`.
- **Cloud Sync shows Standby**: Add `FIREBASE_SERVICE_ACCOUNT_JSON` (server-side only) in Vercel Environment Variables if you want backend `/api/*` routes writing directly to your own Firestore project, and redeploy.
- **Permission denied on Firestore queries**: Confirm `firestore.rules` has been deployed to the same database ID configured in `VITE_FIREBASE_DATABASE_ID` / `FIREBASE_DATABASE_ID`.
