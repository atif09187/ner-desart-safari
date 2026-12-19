-- ============================================================================
-- Dubai Desert Safari Tours — Complete Production Supabase Schema
-- Execute this entire script once in the Supabase SQL Editor.
-- Safe to re-run (idempotent: IF NOT EXISTS / DROP POLICY IF EXISTS).
-- Free-tier compatible. Zero file storage buckets. Zero customer login required.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper Functions & Triggers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Admin Role Management (linked to Supabase Auth users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  name text NOT NULL DEFAULT '',
  role text NOT NULL CHECK (role IN ('super_admin', 'offer_admin', 'analyst')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT au.role
  FROM public.admin_users au
  JOIN auth.users u ON u.id = au.id
  WHERE au.id = auth.uid()
    AND au.is_active = true
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_admin_role() IN ('super_admin', 'offer_admin', 'analyst');
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_admin_role() = 'super_admin';
$$;

CREATE OR REPLACE FUNCTION public.can_manage_offers()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_admin_role() IN ('super_admin', 'offer_admin');
$$;

-- Trusted SQL-Editor / service_role helper to promote an existing Supabase Auth user.
-- Never callable by anonymous or regular authenticated clients.
CREATE OR REPLACE FUNCTION public.promote_admin_by_email(
  target_email text,
  target_role text DEFAULT 'super_admin',
  display_name text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid;
BEGIN
  IF target_role NOT IN ('super_admin', 'offer_admin', 'analyst') THEN
    RAISE EXCEPTION 'Invalid admin role: %', target_role;
  END IF;

  SELECT id INTO v_uid
  FROM auth.users
  WHERE lower(email) = lower(trim(target_email))
  LIMIT 1;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No Supabase Auth user found for email %. Create the user in Authentication -> Users first.', target_email;
  END IF;

  UPDATE auth.users
  SET email_confirmed_at = COALESCE(email_confirmed_at, now())
  WHERE id = v_uid;

  INSERT INTO public.admin_users (id, email, name, role, is_active)
  VALUES (v_uid, lower(trim(target_email)), COALESCE(display_name, ''), target_role, true)
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE public.admin_users.name END,
        role = EXCLUDED.role,
        is_active = true,
        updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.promote_admin_by_email(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.promote_admin_by_email(text, text, text) FROM anon;
REVOKE ALL ON FUNCTION public.promote_admin_by_email(text, text, text) FROM authenticated;

-- ----------------------------------------------------------------------------
-- 3. Singleton Settings Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY DEFAULT 'default',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotion_settings (
  id text PRIMARY KEY DEFAULT 'default',
  promo_section_enabled boolean NOT NULL DEFAULT true,
  featured_offer_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.scratch_settings (
  id text PRIMARY KEY DEFAULT 'default',
  is_enabled boolean NOT NULL DEFAULT true,
  popup_delay_seconds integer NOT NULL DEFAULT 3 CHECK (popup_delay_seconds BETWEEN 0 AND 60),
  expiry_minutes integer NOT NULL DEFAULT 10 CHECK (expiry_minutes BETWEEN 1 AND 1440),
  daily_scratch_limit integer NOT NULL DEFAULT 1 CHECK (daily_scratch_limit BETWEEN 1 AND 20),
  sound_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_promotion_settings_updated_at ON public.promotion_settings;
CREATE TRIGGER trg_promotion_settings_updated_at
  BEFORE UPDATE ON public.promotion_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_scratch_settings_updated_at ON public.scratch_settings;
CREATE TRIGGER trg_scratch_settings_updated_at
  BEFORE UPDATE ON public.scratch_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Catalog: Packages, Gallery & Testimonials
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.packages (
  id text PRIMARY KEY,
  adult_price numeric(12,2) NOT NULL DEFAULT 100 CHECK (adult_price >= 0),
  selling_price numeric(12,2) CHECK (selling_price IS NULL OR selling_price >= 0),
  private_vehicle_price numeric(12,2) CHECK (private_vehicle_price IS NULL OR private_vehicle_price >= 0),
  availability text NOT NULL DEFAULT 'Daily',
  featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_packages_published_sort ON public.packages (is_published, sort_order);

CREATE TABLE IF NOT EXISTS public.gallery (
  id text PRIMARY KEY,
  src text NOT NULL CHECK (src !~* '^data:'),
  alt text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'landscapes',
  aspect text NOT NULL DEFAULT 'landscape',
  fallback_gradient text NOT NULL DEFAULT 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)',
  sort_order integer NOT NULL DEFAULT 100,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_published_sort ON public.gallery (is_published, sort_order);
CREATE INDEX IF NOT EXISTS idx_gallery_category ON public.gallery (category);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id text PRIMARY KEY,
  customer_name text NOT NULL,
  customer_location text NOT NULL DEFAULT '',
  package_id text,
  package_name text NOT NULL DEFAULT '',
  travel_date text,
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote text NOT NULL,
  sort_order integer NOT NULL DEFAULT 100,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_published_sort ON public.testimonials (is_published, sort_order);

-- ----------------------------------------------------------------------------
-- 5. Offers, Offer Redemptions, Scratch Rewards & Claims
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offers (
  id text PRIMARY KEY,
  slug text,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  is_active boolean NOT NULL DEFAULT true,
  coupon_code text,
  package_id text NOT NULL DEFAULT 'all',
  priority integer NOT NULL DEFAULT 100,
  auto_apply boolean NOT NULL DEFAULT false,
  stackable boolean NOT NULL DEFAULT false,
  discount_type text NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed_amount', 'custom', 'bogo_adults')),
  discount_value numeric(12,2) NOT NULL DEFAULT 0,
  max_total_uses integer,
  current_uses integer NOT NULL DEFAULT 0,
  start_at timestamptz,
  end_at timestamptz,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offers_status_priority ON public.offers (status, priority);
CREATE INDEX IF NOT EXISTS idx_offers_coupon_upper ON public.offers (upper(coupon_code)) WHERE coupon_code IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.offer_redemptions (
  id text PRIMARY KEY,
  offer_id text REFERENCES public.offers(id) ON DELETE SET NULL,
  offer_title text,
  coupon_code text,
  booking_reference text NOT NULL,
  customer_identifier text NOT NULL,
  customer_email text,
  package_id text NOT NULL,
  travel_date text NOT NULL,
  adults integer NOT NULL DEFAULT 1,
  children integer NOT NULL DEFAULT 0,
  original_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  discount_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  final_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'reversed', 'cancelled')),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offer_redemptions_offer ON public.offer_redemptions (offer_id, redeemed_at DESC);
CREATE INDEX IF NOT EXISTS idx_offer_redemptions_booking_ref ON public.offer_redemptions (booking_reference);

CREATE TABLE IF NOT EXISTS public.scratch_rewards (
  id text PRIMARY KEY,
  title text NOT NULL,
  badge text NOT NULL DEFAULT '',
  coupon_code text NOT NULL,
  discount_aed numeric(12,2) NOT NULL CHECK (discount_aed >= 0),
  weight integer NOT NULL DEFAULT 10 CHECK (weight >= 0),
  eligible_package_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  max_total_uses integer,
  current_uses integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scratch_rewards_active_sort ON public.scratch_rewards (is_active, sort_order);

CREATE TABLE IF NOT EXISTS public.scratch_claims (
  id text PRIMARY KEY,
  visitor_key text NOT NULL,
  reward_id text REFERENCES public.scratch_rewards(id) ON DELETE SET NULL,
  title text NOT NULL,
  badge text NOT NULL DEFAULT '',
  base_coupon_code text NOT NULL,
  unique_code text UNIQUE NOT NULL,
  discount_aed numeric(12,2) NOT NULL DEFAULT 0,
  eligible_package_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  dubai_date text NOT NULL,
  revealed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'expired')),
  booking_reference text,
  redeemed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_scratch_claims_visitor_date ON public.scratch_claims (visitor_key, dubai_date);
CREATE INDEX IF NOT EXISTS idx_scratch_claims_status ON public.scratch_claims (status, expires_at);

CREATE TABLE IF NOT EXISTS public.scratch_redemptions (
  id text PRIMARY KEY,
  claim_id text REFERENCES public.scratch_claims(id) ON DELETE SET NULL,
  reward_id text REFERENCES public.scratch_rewards(id) ON DELETE SET NULL,
  reward_title text,
  coupon_code text NOT NULL,
  booking_reference text NOT NULL,
  customer_identifier text NOT NULL,
  customer_email text,
  package_id text NOT NULL,
  travel_date text NOT NULL,
  adults integer NOT NULL DEFAULT 1,
  children integer NOT NULL DEFAULT 0,
  original_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  discount_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  final_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'reversed', 'cancelled')),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scratch_redemptions_reward ON public.scratch_redemptions (reward_id, redeemed_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Customers, Bookings & Payment Records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customers (
  customer_key text PRIMARY KEY,
  customer_name text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  customer_email text NOT NULL DEFAULT '',
  bookings_count integer NOT NULL DEFAULT 0,
  confirmed_bookings_count integer NOT NULL DEFAULT 0,
  total_spent_aed numeric(12,2) NOT NULL DEFAULT 0,
  total_saved_aed numeric(12,2) NOT NULL DEFAULT 0,
  last_tour_date text NOT NULL DEFAULT '',
  last_booked_at timestamptz,
  booking_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customers_email_lower ON public.customers (lower(customer_email)) WHERE customer_email <> '';
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers (customer_phone) WHERE customer_phone <> '';
CREATE INDEX IF NOT EXISTS idx_customers_last_booked ON public.customers (last_booked_at DESC NULLS LAST);

CREATE TABLE IF NOT EXISTS public.bookings (
  id text PRIMARY KEY,
  booking_reference text UNIQUE NOT NULL,
  customer_key text REFERENCES public.customers(customer_key) ON DELETE SET NULL,
  package_id text NOT NULL,
  package_name text NOT NULL,
  travel_date text NOT NULL,
  preferred_time text NOT NULL DEFAULT '',
  adults integer NOT NULL DEFAULT 1 CHECK (adults >= 0),
  small_children integer NOT NULL DEFAULT 0 CHECK (small_children >= 0),
  older_children integer NOT NULL DEFAULT 0 CHECK (older_children >= 0),
  private_vehicle boolean NOT NULL DEFAULT false,
  vehicles_count integer NOT NULL DEFAULT 1 CHECK (vehicles_count >= 1),
  selected_add_ons jsonb NOT NULL DEFAULT '[]'::jsonb,
  pickup_location text NOT NULL DEFAULT '',
  pickup_details text NOT NULL DEFAULT '',
  special_requests text NOT NULL DEFAULT '',
  customer_name text NOT NULL,
  customer_phone text NOT NULL DEFAULT '',
  customer_email text NOT NULL DEFAULT '',
  original_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  package_discount_aed numeric(12,2) NOT NULL DEFAULT 0,
  promo_discount_aed numeric(12,2) NOT NULL DEFAULT 0,
  final_amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  applied_offer_id text,
  applied_offer_title text,
  coupon_code text,
  scratch_claim_id text,
  booking_status text NOT NULL DEFAULT 'pending' CHECK (booking_status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'deposit_paid', 'paid', 'refunded')),
  payment_method text NOT NULL DEFAULT 'pay_on_pickup' CHECK (payment_method IN ('pay_on_pickup', 'card', 'bank_transfer', 'cash')),
  booking_channel text NOT NULL DEFAULT 'direct_request' CHECK (booking_channel IN ('direct_request', 'whatsapp_inquiry')),
  client_request_id text,
  visitor_key text,
  admin_notes text NOT NULL DEFAULT '',
  whatsapp_dispatched boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_created ON public.bookings (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_travel_date ON public.bookings (travel_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (booking_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_key ON public.bookings (customer_key);
CREATE INDEX IF NOT EXISTS idx_bookings_email_lower ON public.bookings (lower(customer_email)) WHERE customer_email <> '';

CREATE TABLE IF NOT EXISTS public.payment_records (
  id text PRIMARY KEY,
  booking_id text REFERENCES public.bookings(id) ON DELETE CASCADE,
  booking_reference text NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL DEFAULT '',
  amount_aed numeric(12,2) NOT NULL DEFAULT 0,
  discount_aed numeric(12,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'pay_on_pickup',
  payment_status text NOT NULL DEFAULT 'unpaid',
  recorded_by text NOT NULL DEFAULT 'server',
  notes text NOT NULL DEFAULT '',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_records_booking ON public.payment_records (booking_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_created ON public.payment_records (created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. Inquiries, Reviews (Public/Private Split), Live Chat & Logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id text PRIMARY KEY,
  inquiry_reference text,
  source text NOT NULL DEFAULT 'support' CHECK (source IN ('support', 'contact')),
  customer_name text NOT NULL,
  customer_email text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT 'General Inquiry',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'in_progress', 'resolved')),
  admin_reply text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status_created ON public.contact_inquiries (status, created_at DESC);

-- Public reviews table: intentionally contains NO booking_reference or client_request_id.
CREATE TABLE IF NOT EXISTS public.reviews (
  id text PRIMARY KEY,
  customer_name text NOT NULL,
  customer_location text,
  source text NOT NULL DEFAULT 'company' CHECK (source IN ('company', 'google')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_featured boolean NOT NULL DEFAULT false,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL,
  package_id text,
  package_name text,
  travel_date text,
  traveler_type text,
  photo_url text CHECK (photo_url IS NULL OR photo_url !~* '^data:'),
  is_verified_booking boolean NOT NULL DEFAULT false,
  imported_by_admin boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_status_created ON public.reviews (status, created_at DESC);

-- Private admin-only table storing sensitive review verification identifiers.
CREATE TABLE IF NOT EXISTS public.review_verifications (
  review_id text PRIMARY KEY REFERENCES public.reviews(id) ON DELETE CASCADE,
  booking_reference text,
  client_request_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_conversations (
  id text PRIMARY KEY,
  owner_uid text,
  visitor_key text NOT NULL DEFAULT '',
  customer_name text NOT NULL DEFAULT 'Guest',
  customer_email text NOT NULL DEFAULT '',
  customer_whatsapp text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT 'Support',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved', 'new', 'read', 'in_progress')),
  last_message_text text NOT NULL DEFAULT '',
  last_sender text NOT NULL DEFAULT 'customer' CHECK (last_sender IN ('customer', 'agent')),
  unread_by_admin boolean NOT NULL DEFAULT false,
  unread_count integer NOT NULL DEFAULT 0,
  ack_sent boolean NOT NULL DEFAULT false,
  customer_typing_at timestamptz,
  agent_typing_at timestamptz,
  customer_last_seen_at timestamptz,
  admin_last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_conv_updated ON public.support_conversations (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_conv_visitor ON public.support_conversations (visitor_key);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id text PRIMARY KEY,
  conversation_id text NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'agent')),
  text text NOT NULL,
  status text NOT NULL DEFAULT 'delivered' CHECK (status IN ('sent', 'delivered', 'seen')),
  delivered_at timestamptz,
  seen_at timestamptz,
  is_auto_ack boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_conv_created ON public.support_messages (conversation_id, created_at ASC);

-- Guardrail trigger: non-admin/non-service callers can never impersonate agents or auto-acks.
CREATE OR REPLACE FUNCTION public.prevent_client_agent_impersonation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.sender <> 'customer' OR NEW.is_auto_ack = true THEN
    RAISE EXCEPTION 'Only server or super_admin may create agent/auto-ack messages';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_support_messages_no_impersonation ON public.support_messages;
CREATE TRIGGER trg_support_messages_no_impersonation
  BEFORE INSERT ON public.support_messages
  FOR EACH ROW EXECUTE FUNCTION public.prevent_client_agent_impersonation();

CREATE TABLE IF NOT EXISTS public.notifications (
  id text PRIMARY KEY,
  type text NOT NULL DEFAULT 'system' CHECK (type IN ('booking', 'support', 'coupon', 'review', 'system')),
  title text NOT NULL,
  message text NOT NULL,
  related_id text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_unread_created ON public.notifications (is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id text PRIMARY KEY,
  actor_uid text NOT NULL DEFAULT '',
  actor_email text NOT NULL DEFAULT '',
  action text NOT NULL,
  target_collection text NOT NULL,
  target_id text,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_created ON public.admin_activity_logs (created_at DESC);

-- Updated_at triggers for remaining mutable tables
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'packages','gallery','testimonials','offers','scratch_rewards',
    'customers','bookings','payment_records','contact_inquiries',
    'reviews','review_verifications','support_conversations'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      t, t
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 8. Reporting View (inherits caller RLS via security_invoker)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.revenue_report_summary
WITH (security_invoker = true) AS
SELECT
  COUNT(*) AS total_bookings,
  COUNT(*) FILTER (WHERE booking_status <> 'cancelled') AS active_bookings,
  COUNT(*) FILTER (WHERE booking_status = 'cancelled') AS cancelled_bookings,
  COALESCE(SUM(final_amount_aed) FILTER (WHERE booking_status <> 'cancelled'), 0) AS gross_revenue_aed,
  COALESCE(SUM(final_amount_aed) FILTER (WHERE payment_status = 'paid' AND booking_status <> 'cancelled'), 0) AS collected_revenue_aed,
  COALESCE(SUM(package_discount_aed) FILTER (WHERE booking_status <> 'cancelled'), 0) AS package_discounts_aed,
  COALESCE(SUM(promo_discount_aed) FILTER (WHERE booking_status <> 'cancelled'), 0) AS coupon_discounts_aed
FROM public.bookings;

-- ----------------------------------------------------------------------------
-- 9. Row Level Security (RLS) — Enabled on EVERY Table
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admin_users','site_settings','promotion_settings','scratch_settings',
    'packages','gallery','testimonials','offers','offer_redemptions',
    'scratch_rewards','scratch_claims','scratch_redemptions',
    'customers','bookings','payment_records','contact_inquiries',
    'reviews','review_verifications','support_conversations','support_messages',
    'notifications','admin_activity_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- admin_users: own read only; mutations strictly super_admin / service_role
DROP POLICY IF EXISTS admin_users_self_read ON public.admin_users;
CREATE POLICY admin_users_self_read ON public.admin_users
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS admin_users_super_manage ON public.admin_users;
CREATE POLICY admin_users_super_manage ON public.admin_users
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Public read catalog & settings tables
DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS site_settings_super_write ON public.site_settings;
CREATE POLICY site_settings_super_write ON public.site_settings
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS promo_settings_public_read ON public.promotion_settings;
CREATE POLICY promo_settings_public_read ON public.promotion_settings
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS promo_settings_offer_write ON public.promotion_settings;
CREATE POLICY promo_settings_offer_write ON public.promotion_settings
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS scratch_settings_public_read ON public.scratch_settings;
CREATE POLICY scratch_settings_public_read ON public.scratch_settings
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS scratch_settings_offer_write ON public.scratch_settings;
CREATE POLICY scratch_settings_offer_write ON public.scratch_settings
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS packages_public_read ON public.packages;
CREATE POLICY packages_public_read ON public.packages
  FOR SELECT TO anon, authenticated USING (is_published = true OR public.is_super_admin());
DROP POLICY IF EXISTS packages_super_write ON public.packages;
CREATE POLICY packages_super_write ON public.packages
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS gallery_public_read ON public.gallery;
CREATE POLICY gallery_public_read ON public.gallery
  FOR SELECT TO anon, authenticated USING (is_published = true OR public.is_super_admin());
DROP POLICY IF EXISTS gallery_super_write ON public.gallery;
CREATE POLICY gallery_super_write ON public.gallery
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS testimonials_public_read ON public.testimonials;
CREATE POLICY testimonials_public_read ON public.testimonials
  FOR SELECT TO anon, authenticated USING (is_published = true OR public.is_super_admin());
DROP POLICY IF EXISTS testimonials_super_write ON public.testimonials;
CREATE POLICY testimonials_super_write ON public.testimonials
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Offers & Scratch: scoped strictly to super_admin + offer_admin (read for analyst)
DROP POLICY IF EXISTS offers_public_read ON public.offers;
CREATE POLICY offers_public_read ON public.offers
  FOR SELECT TO anon, authenticated
  USING (status IN ('active', 'scheduled') OR public.is_admin());
DROP POLICY IF EXISTS offers_admin_write ON public.offers;
CREATE POLICY offers_admin_write ON public.offers
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS offer_redemptions_admin_read ON public.offer_redemptions;
CREATE POLICY offer_redemptions_admin_read ON public.offer_redemptions
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS offer_redemptions_offer_write ON public.offer_redemptions;
CREATE POLICY offer_redemptions_offer_write ON public.offer_redemptions
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS scratch_rewards_public_read ON public.scratch_rewards;
CREATE POLICY scratch_rewards_public_read ON public.scratch_rewards
  FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS scratch_rewards_offer_write ON public.scratch_rewards;
CREATE POLICY scratch_rewards_offer_write ON public.scratch_rewards
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS scratch_claims_admin_read ON public.scratch_claims;
CREATE POLICY scratch_claims_admin_read ON public.scratch_claims
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS scratch_claims_offer_write ON public.scratch_claims;
CREATE POLICY scratch_claims_offer_write ON public.scratch_claims
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

DROP POLICY IF EXISTS scratch_redemptions_admin_read ON public.scratch_redemptions;
CREATE POLICY scratch_redemptions_admin_read ON public.scratch_redemptions
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS scratch_redemptions_offer_write ON public.scratch_redemptions;
CREATE POLICY scratch_redemptions_offer_write ON public.scratch_redemptions
  FOR ALL TO authenticated USING (public.can_manage_offers()) WITH CHECK (public.can_manage_offers());

-- Private business records: NO anon access, NO offer_admin access
DROP POLICY IF EXISTS customers_core_read ON public.customers;
CREATE POLICY customers_core_read ON public.customers
  FOR SELECT TO authenticated USING (public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS customers_super_write ON public.customers;
CREATE POLICY customers_super_write ON public.customers
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS bookings_core_read ON public.bookings;
CREATE POLICY bookings_core_read ON public.bookings
  FOR SELECT TO authenticated USING (public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS bookings_super_write ON public.bookings;
CREATE POLICY bookings_super_write ON public.bookings
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS payment_records_core_read ON public.payment_records;
CREATE POLICY payment_records_core_read ON public.payment_records
  FOR SELECT TO authenticated USING (public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS payment_records_super_write ON public.payment_records;
CREATE POLICY payment_records_super_write ON public.payment_records
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS inquiries_core_read ON public.contact_inquiries;
CREATE POLICY inquiries_core_read ON public.contact_inquiries
  FOR SELECT TO authenticated USING (public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS inquiries_super_write ON public.contact_inquiries;
CREATE POLICY inquiries_super_write ON public.contact_inquiries
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Reviews: approved public read ONLY; private verifications strictly super_admin
DROP POLICY IF EXISTS reviews_public_read ON public.reviews;
CREATE POLICY reviews_public_read ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS reviews_super_write ON public.reviews;
CREATE POLICY reviews_super_write ON public.reviews
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS review_verifications_super_only ON public.review_verifications;
CREATE POLICY review_verifications_super_only ON public.review_verifications
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Live chat: strictly managed through Express backend (service_role) or super_admin
DROP POLICY IF EXISTS support_conv_super_only ON public.support_conversations;
CREATE POLICY support_conv_super_only ON public.support_conversations
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS support_msg_super_only ON public.support_messages;
CREATE POLICY support_msg_super_only ON public.support_messages
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Notifications & immutable activity logs: super_admin (read for analyst on notifications)
DROP POLICY IF EXISTS notifications_core_read ON public.notifications;
CREATE POLICY notifications_core_read ON public.notifications
  FOR SELECT TO authenticated USING (public.current_admin_role() IN ('super_admin', 'analyst'));
DROP POLICY IF EXISTS notifications_super_write ON public.notifications;
CREATE POLICY notifications_super_write ON public.notifications
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS activity_logs_super_read ON public.admin_activity_logs;
CREATE POLICY activity_logs_super_read ON public.admin_activity_logs
  FOR SELECT TO authenticated USING (public.is_super_admin());
DROP POLICY IF EXISTS activity_logs_super_insert ON public.admin_activity_logs;
CREATE POLICY activity_logs_super_insert ON public.admin_activity_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 10. Supabase Realtime Publication (Live Chat & Admin Notifications)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.support_conversations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 11. Bootstrap Singleton Defaults (safe, non-destructive)
-- ----------------------------------------------------------------------------
INSERT INTO public.promotion_settings (id, promo_section_enabled, featured_offer_id)
VALUES ('default', true, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.scratch_settings (id, is_enabled, popup_delay_seconds, expiry_minutes, daily_scratch_limit, sound_enabled)
VALUES ('default', true, 3, 10, 1, true)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 12. AFTER creating your admin user in Authentication -> Users, run:
--     SELECT public.promote_admin_by_email('your-admin-email@example.com', 'super_admin', 'Admin');
-- ----------------------------------------------------------------------------
