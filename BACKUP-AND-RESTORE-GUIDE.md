# Backup & Restore Guide — Dubai Desert Safari Tours

Use this runbook before major updates, Hostinger deployments, or WordPress migrations.

---

## 1. Application Source & Static Media Backup

1. **Codebase & Assets**:
   - Archive the full Git repository (or workspace folder excluding `node_modules/` and `dist/`):
     ```bash
     tar --exclude=node_modules --exclude=dist -czf ddst-source-$(date +%F).tar.gz .
     ```
   - Keep a copy of `.env` in an encrypted password manager (never inside public archives or Git).
2. **Compiled Production Artifact**:
   - Archive `dist/` (`npm run build`) before uploading to Hostinger `public_html/` so you can roll back static hosting files in under 60 seconds.

---

## 2. Firebase Firestore Backup

1. **Schema, Rules & Functions**:
   All security rules, indexes, and serverless functions are versioned inside the repository:
   - `firestore.rules`
   - `firestore.indexes.json`
   - `functions/index.ts`
2. **Firestore Collection Export**:
   - In **Firebase Console → Firestore Database → Import/Export** (or via `gcloud firestore export`), schedule exports covering:
     - `safari_packages`
     - `site_settings`
     - `offers`
     - `gallery`
     - `reviews`
     - `bookings`
     - `customers`
     - `inquiries`
     - `support_conversations` & `messages`
     - `admin_users`
3. **Website Media Assets**:
   - All images, gallery photos, and logos are static files inside `src/assets/` and `public/` (included in your Step 1 repository backup; Firebase Storage is not used).

---

## 3. Fast Rollback / Restore Procedure

### Rollback Frontend on Hostinger Shared Hosting
1. In **Hostinger hPanel → File Manager**, rename failing `public_html/` (or move aside) and restore your prior verified `dist/` archive into `public_html/`.
2. Purge any Hostinger / CDN cache in hPanel.

### Restore Firebase Project
1. Deploy rules, indexes, and optional functions from the repository (`firebase deploy --only firestore:rules,firestore:indexes`).
2. Import your Firestore backup archive via **Firebase Console → Firestore Database → Import/Export**.
3. Ensure admin accounts have the `admin` custom claim set (via the `setAdminRole` Cloud Function or Firebase Admin SDK).
