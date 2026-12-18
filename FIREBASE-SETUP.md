# Firebase Integration & Setup Guide — Dubai Desert Safari Tours

This guide walks you step-by-step through activating Firebase services for your registered project (`dubai-desert-safari-73361`), publishing security rules and indexes, creating your first administrator account, testing every connection, and preparing for production hosting.

> **Important:** Nothing in your existing `.data/offers-store.json` or website design has been removed, and no paid Firebase plan or public deployment has been triggered automatically. Follow the steps below in order when you are ready.

---

## 1. Which Firebase Console Services You Need to Enable

Open [Firebase Console](https://console.firebase.google.com/) and select your project **`dubai-desert-safari-73361`**. Enable these three services:

1. **Authentication**
   - Left sidebar → **Build → Authentication → Get started**.
   - Under **Sign-in method**, click **Email/Password**, toggle **Enable** ON, and click **Save** *(used exclusively for Administrator `/admin` sign-in)*.
   - Also click **Add new provider → Anonymous**, toggle **Enable** ON, and click **Save** *(used invisibly for private customer Live Support chat ownership without requiring any customer login or registration)*.
2. **Cloud Firestore**
   - Left sidebar → **Build → Firestore Database**.
3. **Google Analytics** *(optional, already linked via `G-89CJMYXQ51`)*
   - Verify under **Project Settings → Integrations → Google Analytics** that Analytics is active for web stream `G-89CJMYXQ51`.

---

## 2. How to Create the Cloud Firestore Database

1. Go to **Build → Firestore Database → Create database**.
2. Choose **Standard edition** (free Spark tier compatible).
3. Select Location: **`me-central1` (Doha / Middle East)** for lowest latency to Dubai visitors (or **`eur3`** / **`nam5`**).
4. Select **Start in production mode** (we will publish restrictive rules in Step 4).
5. Click **Create**.

---

## 3. Exactly Which Code Is Used & Where It Lives

Your Firebase Web configuration is already wired cleanly as a singleton in two project files so Firebase initializes only once:

- **`/firebase-applet-config.json`**
```json
{
  "apiKey": "AIzaSyCM80CdKntywrVWh0fxRD4dFPKt9H3bh6I",
  "authDomain": "dubai-desert-safari-73361.firebaseapp.com",
  "projectId": "dubai-desert-safari-73361",
  "storageBucket": "dubai-desert-safari-73361.firebasestorage.app",
  "messagingSenderId": "237524575310",
  "appId": "1:237524575310:web:0fd1582719b8081befcf1f",
  "measurementId": "G-89CJMYXQ51"
}
```

- **`/src/lib/firebase.ts`** imports `firebase-applet-config.json` (with optional `VITE_FIREBASE_*` overrides from `.env`), enforces single initialization via `getApps().length ? getApp() : initializeApp(firebaseConfig)`, and exports `app`, `auth`, `db`, `getFirebaseAnalytics()`, and `testConnection()`. Firebase Storage is not used—all website images, gallery photos, and logos are served directly from website hosting.
- **`.env`** (copy from `.env.example` when running a dedicated Node backend):
  - Set `ADMIN_SESSION_SECRET` to a random 32+ character string.
  - Optional for server-side Admin SDK Firestore writes & `firebase:init` / `firebase:create-admin` scripts: download a Service Account JSON from **Firebase Console → Project Settings → Service accounts → Generate new private key**, then set `GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/service-account.json` (or `FIREBASE_SERVICE_ACCOUNT_JSON`). **Never commit this JSON file to Git.**

---

## 4. How to Publish Firestore Rules

You have two equally safe options:

### Option A — Copy & Paste in Firebase Console (No CLI needed)
1. **Firestore Rules**:
   - Open **`/firestore.rules`** in your codebase and copy the entire contents.
   - In Firebase Console, go to **Build → Firestore Database → Rules**.
   - Replace the editor contents with the copied rules and click **Publish**.

### Option B — Deploy via Firebase CLI
```bash
npm install -g firebase-tools
firebase login
firebase use dubai-desert-safari-73361
firebase deploy --only firestore:rules
```

---

## 5. How to Configure Firestore Indexes

All composite query indexes (e.g., `bookings` by `bookingStatus + createdAt`, `reviews` by `status + createdAt`, `offers` by `status + priority`, `support_conversations` by `status + updatedAt`, `scratch_claims` by `visitorKey + dubaiDate`) are defined in **`/firestore.indexes.json`**.

1. **Fastest method (Firebase CLI):**
   ```bash
   firebase deploy --only firestore:indexes
   ```
2. **Manual Console method:**
   - Open **Firestore Database → Indexes → Composite → Add index** and add each index listed in `/firestore.indexes.json`, **or** click the auto-generated index creation URL printed in the browser DevTools console the first time you run a filtered query.

---

## 6. How to Initialize Existing Data & Create Your First Admin Account

### Step 6A — Seed Initial Collections Safely (Non-Destructive)
If you have local records in `.data/offers-store.json` (bookings, reviews, inquiries) plus your default packages, gallery items, offers, and scratch tiers, migrate them safely without overwriting existing Firestore data:

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your-service-account.json"
npm run firebase:init
```
*(You can also click **Seed / Sync to Firestore** inside `/admin → Website Settings → Firebase Diagnostics` after logging in as admin!)*

### Step 6B — Create Your First Admin Account
1. Make sure **Email/Password** is enabled in Firebase Authentication.
2. Run the included setup script with your service account loaded:
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your-service-account.json"
   npm run firebase:create-admin admin@dubaidesertsafaritours.com "YourStrongPassword123!"
   ```
   What this script does:
   - Creates the Firebase Auth user (or finds an existing user by email) and marks `emailVerified: true`.
   - Sets secure Firebase Custom Claims: `{ admin: true, role: "super_admin" }`.
   - Creates `/admins/{uid}` in Firestore (`role: "super_admin"`, `isActive: true`).

---

## 7. How to Assign Admin Permissions Securely

Admin access in `/firestore.rules` is never based on passwords or client flags. The rules check:
1. `request.auth != null` AND `request.auth.token.email_verified == true`, **AND**
2. Custom claim `request.auth.token.admin == true` / `role in ['super_admin', 'offer_admin']` **OR** an active `/admins/{uid}` document (`isActive == true`).

To add another team member later:
- Run `npm run firebase:create-admin staff@dubaidesertsafaritours.com "TempPass123!"`, **or** call the `setAdminRole` Cloud Function while signed in as a `super_admin` (if Cloud Functions are deployed), then ask the user to sign out and sign back in so Firebase refreshes their ID token claims.

---

## 8. How to Access the Admin Dashboard

1. Open **`/admin`** in your browser (e.g., `http://localhost:3000/admin` locally or `https://yourdomain.com/admin` in production).
2. Sign in using your verified Firebase Admin email & password.
3. Available modules connected to real backend & Firestore data:
   - **Overview**: Today's bookings, total bookings, pending/confirmed/completed/cancelled orders, received revenue, and 14-day interactive SVG Bookings & Revenue analytics chart.
   - **Bookings / Customers / Offers / Scratch Rewards / Packages / Reviews / Gallery Media / Live Chat / Inquiries / Revenue & Payments / Activity Logs / Website Settings**, all with **CSV & Excel (`.xlsx`) exports**.

---

## 9. How to Test All Database Connections

1. **Public Health Check (`/test/connection`)**:
   - Once Firestore is created and `/firestore.rules` is published, run `npm run firebase:init` (which creates `/test/connection`).
   - Open `/admin` → **Website Settings** → **Firebase Live Connection & Diagnostics** and click **Re-test Live Connection**.
   - Expected result: `Connected to Cloud Firestore (dubai-desert-safari-73361)` with green badge in the sidebar.
2. **End-to-End Flow Verification**:
   - Submit a test booking on `/booking` → confirm it appears immediately in `/admin → Bookings` and `/admin → Revenue Reports`.
   - Click the **Support** button (or visit `/support`), enter **Full Name + Email Address → Continue Chat**, and send a text message → confirm the automatic acknowledgment appears once and the conversation opens live inside `/admin → Live Chat` with unread count, online/offline status, typing indicators, and Seen receipts.

---

## 10. Spark (Free) Plan vs Blaze (Pay-as-you-go) Plan

| Feature | Firebase Spark (Free) | Firebase Blaze (Pay-as-you-go) |
| --- | --- | --- |
| Firebase Authentication (Email/Password + Anonymous) | Yes (50,000 MAU free) | Yes |
| Cloud Firestore (Database & Real-Time Listeners) | Yes (1 GiB storage, 50k reads/20k writes daily) | Yes |
| Google Analytics (`G-89CJMYXQ51`) | Yes | Yes |
| Firebase Hosting (`firebase.json`) | Yes | Yes |
| **Cloud Functions v2 (`/functions/index.ts`)** | **No** | **Required** (includes 2M free invocations/month, requires billing card linked) |

> **Spark Plan Compatibility:** Firebase Storage has been completely removed, so **you can run entirely on the free Spark plan** (Authentication + Cloud Firestore + static hosting assets). Cloud Functions v2 (`/functions/index.ts`) are only needed if you choose to deploy serverless Cloud Functions; your Express server (`server.ts` / `/api/*`) already handles server-side booking price validation, coupon eligibility, scratch card limits, and customer review moderation.

---

## 11. Checklist Before Production Hosting

- [ ] Enable **Authentication (Email/Password + Anonymous)** and **Cloud Firestore** in Firebase Console.
- [ ] Publish `/firestore.rules` and `/firestore.indexes.json`.
- [ ] Run `npm run firebase:init` and `npm run firebase:create-admin` to migrate `.data/offers-store.json` and create your first `super_admin`.
- [ ] In **Google Cloud Console → APIs & Services → Credentials**, restrict your Browser API Key (`AIzaSy...`) by **HTTP referrers** to your production domain(s) (plus `localhost:3000` while developing).
- [ ] Enable **Firebase App Check** (reCAPTCHA v3 / Enterprise) for Firestore in Firebase Console.
- [ ] Set a strong `ADMIN_SESSION_SECRET` (and `FIREBASE_SERVICE_ACCOUNT_JSON` if hosting Node `server.ts`), and **unset** `ADMIN_PASSCODE` so only verified Firebase Admin accounts can access `/admin`.
- [ ] Verify rules in **Firebase Console → Firestore → Rules Playground** (confirm unauthenticated reads of `/bookings`, `/customers`, and `/payment_records` are denied).
- [ ] Build for production with `npm run build` and test `npm start`.
