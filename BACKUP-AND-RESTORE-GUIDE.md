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

## 2. Supabase Database & Storage Backup

1. **Schema & Migrations**:
   All schema definitions are versioned inside `supabase/migrations/`:
   - `001_production_cms_and_admin.sql`
   - `20261126_booking_support_system.sql`
   - `004_child_pricing_and_security.sql`
2. **Logical SQL Data Dump (from Supabase Dashboard or `pg_dump`)**:
   - In **Supabase Dashboard → Database → Backups**, download a daily snapshot (or run `pg_dump` using your direct DB connection string) covering key tables:
     - `public.safari_packages`
     - `public.site_settings`
     - `public.promotional_offers`
     - `public.gallery_assets`
     - `public.faqs`
     - `public.page_seo_overrides`
     - `public.customers`
     - `public.bookings`
     - `public.contact_inquiries`
     - `public.support_conversations` & `public.support_messages`
     - `public.admin_users`
3. **Uploaded Media Bucket (`safari-media`)**:
   - Back up any Admin-uploaded images in **Supabase Storage → `safari-media`** using the Supabase CLI or Dashboard export.

---

## 3. Fast Rollback / Restore Procedure

### Rollback Frontend on Hostinger Shared Hosting
1. In **Hostinger hPanel → File Manager**, rename failing `public_html/` (or move aside) and restore your prior verified `dist/` archive into `public_html/`.
2. Purge any Hostinger / CDN cache in hPanel.

### Restore Supabase Database
1. On a clean Supabase project, execute migrations `001`, `20261126`, and `004` in **SQL Editor**.
2. Restore table data from your `pg_dump` backup (`psql "$DATABASE_URL" < backup.sql`) or sign into `/admin` and click **Seed Initial Content** if bootstrapping fresh defaults.
3. Re-register admin UUID(s) in `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (user_id, email, role, is_active)
   VALUES ('<AUTH_USER_UUID>', 'admin@yourdomain.com', 'super_admin', true)
   ON CONFLICT (user_id) DO UPDATE SET is_active = true;
   ```
