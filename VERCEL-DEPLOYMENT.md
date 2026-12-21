# Zero-Command Vercel Deployment Guide

This repository is pre-configured for **automatic, zero-manual-command Vercel deployment**. Once connected to GitHub, Vercel automatically runs `npm ci` (using the committed `package-lock.json` on Node.js `24.x` LTS) and `npm run build`, builds the Vite frontend (`dist/`) and the Node.js serverless API bundle (`api/index.mjs`), and configures all rewrites and security headers via `vercel.json`.

No terminal commands are required after connecting the repository.

---

## 1. Connect GitHub Repo to Vercel

1. Go to **[vercel.com](https://vercel.com)** → **Add New… → Project**.
2. Import your GitHub repository.
3. Keep the detected settings (already locked in by `vercel.json` and `package.json`):
   - **Framework Preset**: Other (`"framework": null`)
   - **Node.js Version**: `24.x` (pinned in `package.json` and `.nvmrc`)
   - **Install Command**: `npm ci`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the environment variables below **before** clicking **Deploy** (or redeploy after adding them).
5. Click **Deploy**.

> **Dynamic Domain Detection**: `SITE_URL` and `VITE_SITE_URL` are **optional**. Every page, canonical tag, `og:url`, `robots.txt`, `sitemap.xml`, API route, and cookie `Secure` flag automatically detects the active Vercel preview URL, production URL, or custom domain at runtime. All internal navigation and API calls use relative paths.

---

## 2. Required Vercel Environment Variables

Add these under **Vercel Project → Settings → Environment Variables** (enable for **Production**, **Preview**, and **Development** as needed).

### A. Firebase Web SDK (Frontend — Public Config)

Copy these values from **Firebase Console → Project settings → General → Your apps (Web app)**:

| Variable | Required | Notes |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Yes | Web API key from Firebase project settings |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Usually `<your-project-id>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Your Firebase Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Recommended | Usually `<your-project-id>.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Recommended | Numeric sender ID |
| `VITE_FIREBASE_APP_ID` | Yes | Web App ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional | Google Analytics Measurement ID (if enabled) |
| `VITE_FIREBASE_DATABASE_ID` | Optional | Leave blank to use the default `(default)` Firestore database |

### B. Firebase Admin SDK (Backend Serverless API — Keep Secret!)

Copy these from **Firebase Console → Project settings → Service accounts → Generate new private key**.
**Never commit service account JSON files or expose these variables with a `VITE_` prefix.**

Choose **either Option 1 (recommended)** or **Option 2**:

**Option 1 — Single JSON variable (recommended):**
| Variable | Required | Notes |
| --- | --- | --- |
| `FIREBASE_PROJECT_ID` | Yes | Must match `VITE_FIREBASE_PROJECT_ID` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Yes | Paste the full downloaded service account JSON content as one value |

**Option 2 — Separate fields:**
| Variable | Required | Notes |
| --- | --- | --- |
| `FIREBASE_PROJECT_ID` | Yes | Must match `VITE_FIREBASE_PROJECT_ID` |
| `FIREBASE_CLIENT_EMAIL` | Yes | `client_email` from service account JSON |
| `FIREBASE_PRIVATE_KEY` | Yes | `private_key` from service account JSON (escaped `\n` and surrounding quotes are handled automatically) |

### C. Admin & Optional Security Variables

| Variable | Required | Notes |
| --- | --- | --- |
| `FIREBASE_ADMIN_EMAIL` | Strongly Recommended | Verified email address allowed to bootstrap as the first `super_admin` automatically on first sign-in (creates `admins/{uid}` if absent; never overwrites an existing doc) |
| `VITE_FIREBASE_ADMIN_EMAIL` | Optional | Mirrors `FIREBASE_ADMIN_EMAIL` so the client UI recognizes the owner before Firestore rules load (server still enforces verification!) |
| `ADMIN_SESSION_SECRET` | Optional | Random 32+ character string (used only if optional local passcode fallback is enabled) |
| `ADMIN_PASSCODE` | Optional | Leave blank in production when using Firebase Authentication |
| `FIREBASE_DATABASE_ID` | Optional | Leave blank to use `(default)` |
| `SITE_URL` / `VITE_SITE_URL` | Optional | Leave blank for automatic origin detection on preview & custom domains |

---

## 3. Unavoidable One-Time Firebase Console Setup (Spark Free Plan Compatible)

These steps happen once inside your own Firebase Console — no terminal or paid billing plan is required:

1. **Create / open your Firebase project** on the **Spark (Free)** plan.
2. **Enable Cloud Firestore**:
   - Go to **Build → Firestore Database → Create database**.
   - Choose the `(default)` database ID and a nearby region (e.g., `me-central1` / `asia-south1` / `us-central1`).
   - Start in **production mode**.
3. **Publish Security Rules (`firestore.rules`)**:
   - Go to **Firestore Database → Rules**.
   - Paste the exact contents of `firestore.rules` from this repository and click **Publish**.
4. **Enable Email/Password Authentication**:
   - Go to **Build → Authentication → Get started → Sign-in method**.
   - Enable **Email/Password**.
5. **Create your Admin User**:
   - Go to **Authentication → Users → Add user**.
   - Create an account with your admin email (matching `FIREBASE_ADMIN_EMAIL`) and a strong password.
   - Verify the email address (`email_verified` must be `true` for admin permissions).
   - *Tip*: Once `FIREBASE_ADMIN_EMAIL` and Admin SDK env vars are configured on Vercel, signing in at `/admin` automatically and idempotently creates your `admins/{uid}` document (`role: "super_admin"`, `isActive: true`) if it does not already exist. You can also add additional admins in Firestore under `admins/{uid}` with fields `{ email, role, isActive: true }`.
6. **Authorize Domains for Sign-In**:
   - Go to **Authentication → Settings → Authorized domains**.
   - Add your Vercel production domain (e.g., `your-project.vercel.app`), any preview domains you test on, and your future custom domain.
7. **Create Recommended Composite Indexes** *(if Firestore console prompts on a query)*:
   - Check `firestore.indexes.json` for the exact index definitions (`gallery`, `packages`, `reviews`, `support_conversations`, `notifications`, etc.). Most indexes can be created in one click directly from the link inside any Firestore error log, or pasted via Firebase CLI later if desired.

---

## 4. Automatic, Idempotent Database Initialization

No manual seed script is needed:

- On the first server request/cold start with Firebase Admin SDK credentials configured, `initializePersistenceStore()` automatically checks the hydrated Firestore state and **only creates missing baseline documents** using atomic `create()` semantics:
  - `test/connection` (for the client Spark SDK health probe)
  - `site_settings/default`
  - `promotion_settings/default`
  - `scratch_settings/default`
  - Default `offers` (only if the `offers` collection is completely empty)
  - Default `scratch_rewards` (only if the `scratch_rewards` collection is completely empty)
  - Default `gallery` (only if the `gallery` collection is completely empty)
- **Existing records are never overwritten**, and concurrent Vercel cold starts safely skip documents created milliseconds earlier.
- Dummy bookings, fake customers, fake payments, and fake reviews are **never** seeded.
- Verified admins can also inspect status via `GET /api/admin/database/status` and safely re-run missing-only defaults via `POST /api/admin/database/sync-defaults`.

---

## 5. Verification Checklist After First Deploy

1. Open `https://<your-domain>/api/health`:
   - Confirm `"ok": true`, `"runtime": "vercel"`, `"firebaseConfigured": true`, and `"firestoreServerSyncConfigured": true`.
2. Open `https://<your-domain>/` and refresh any nested route (e.g. `/packages`, `/evening-safari`, `/booking`).
3. Open `https://<your-domain>/admin`, sign in with your verified Firebase admin email & password, and verify live packages, offers, scratch cards, bookings, and settings load without errors.
4. Check `https://<your-domain>/robots.txt` and `https://<your-domain>/sitemap.xml` — both dynamically use the active domain.
5. Note on **Firebase Spark Plan**: This app runs completely on the free Spark plan with Firestore + Firebase Auth + Vercel Serverless APIs. No Cloud Functions, Firebase Storage billing, or Blaze plan services are required.

---

## 6. Local Development Reference (Optional)

```bash
npm install
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Builds dist/, dist-server/server.mjs, and api/index.mjs
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
```
