-- ============================================================================
-- Migration: 202612180004_complete_packages_settings_notifications_analytics.sql
-- Purpose:   Completes production Supabase readiness for:
--            - Editable safari packages & live AED pricing overrides
--            - Singleton website & storefront settings (WhatsApp, banner, hero, child age)
--            - Admin notifications feed + automatic PostgreSQL event triggers
--            - Unique coupon code generator helper & atomic booking RPC
--            - Package & daily revenue reporting views + Realtime publication
-- Non-destructive & idempotent: safe to run repeatedly on existing schemas.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Ensure offers.discount_type supports 'bogo_adults' cleanly
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'offers'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%discount_type%'
      AND pg_get_constraintdef(con.oid) NOT ILIKE '%bogo_adults%'
  LOOP
    EXECUTE format('ALTER TABLE public.offers DROP CONSTRAINT %I', v_conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'offers'
      AND con.conname = 'offers_discount_type_check'
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_discount_type_check
      CHECK (discount_type IN ('percentage', 'fixed_amount', 'custom', 'bogo_adults'));
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Editable Safari Packages & Live Pricing Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.safari_packages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
  category TEXT NOT NULL DEFAULT 'safari',
  pricing_mode TEXT NOT NULL DEFAULT 'per_person'
    CHECK (pricing_mode IN ('per_person', 'per_vehicle', 'fixed')),
  adult_price INTEGER NOT NULL CHECK (adult_price >= 1 AND adult_price <= 50000),
  selling_price INTEGER NULL
    CHECK (selling_price IS NULL OR (selling_price >= 1 AND selling_price <= adult_price)),
  private_vehicle_price INTEGER NULL
    CHECK (private_vehicle_price IS NULL OR private_vehicle_price >= 50),
  availability TEXT NOT NULL DEFAULT 'Daily'
    CHECK (availability IN ('Daily', 'Morning Only', 'Seasonal', 'Limited')),
  featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100 CHECK (sort_order >= 0 AND sort_order <= 10000),
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_safari_packages_sort_published
  ON public.safari_packages (is_published, sort_order ASC, id ASC);

DROP TRIGGER IF EXISTS trg_safari_packages_updated_at ON public.safari_packages;
CREATE TRIGGER trg_safari_packages_updated_at
  BEFORE UPDATE ON public.safari_packages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.safari_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS safari_packages_public_read ON public.safari_packages;
CREATE POLICY safari_packages_public_read ON public.safari_packages
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_offer_admin());

DROP POLICY IF EXISTS safari_packages_editor_write ON public.safari_packages;
CREATE POLICY safari_packages_editor_write ON public.safari_packages
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- ----------------------------------------------------------------------------
-- 3. Website & Storefront Configuration Singleton Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  brand_name TEXT NOT NULL DEFAULT 'Dubai Desert Safari Tours',
  business_name TEXT NOT NULL DEFAULT 'Dubai Desert Safari Tours LLC',
  short_brand_name TEXT NOT NULL DEFAULT 'Dubai Desert Safari',
  tagline TEXT NOT NULL DEFAULT 'Licensed Lahbab Red Dunes Safari & Desert Camp Operator',
  whatsapp_number TEXT NOT NULL DEFAULT '971500000000',
  whatsapp_display TEXT NOT NULL DEFAULT '+971 50 000 0000',
  whatsapp_default_message TEXT NOT NULL DEFAULT 'Hello! I would like to book a Dubai Desert Safari package.',
  phone_number TEXT NOT NULL DEFAULT '+971500000000',
  phone_display TEXT NOT NULL DEFAULT '+971 50 000 0000',
  business_email TEXT NOT NULL DEFAULT 'reservations@dubaidesertsafari.example',
  operating_hours TEXT NOT NULL DEFAULT 'Daily: 7:00 AM – 11:00 PM (GST)',
  location_label TEXT NOT NULL DEFAULT 'Lahbab Red Dunes & Al Awir, Dubai, UAE',
  business_address TEXT NOT NULL DEFAULT 'Dubai, United Arab Emirates',
  announcement_enabled BOOLEAN NOT NULL DEFAULT true,
  announcement_text TEXT NOT NULL DEFAULT 'Live Winter Desert Offers · Children Ages 1–5 Ride Free',
  announcement_link TEXT NOT NULL DEFAULT '/packages',
  hero_eyebrow TEXT NOT NULL DEFAULT '',
  hero_headline_line1 TEXT NOT NULL DEFAULT '',
  hero_headline_line2 TEXT NOT NULL DEFAULT '',
  hero_supporting TEXT NOT NULL DEFAULT '',
  child_free_max_age INTEGER NOT NULL DEFAULT 5 CHECK (child_free_max_age BETWEEN 1 AND 12),
  google_review_url TEXT NOT NULL DEFAULT '',
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS site_settings_editor_write ON public.site_settings;
CREATE POLICY site_settings_editor_write ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- ----------------------------------------------------------------------------
-- 4. Admin Notifications Feed & Automatic Activity Triggers
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('booking', 'support', 'coupon', 'system')),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 2 AND 400),
  related_id TEXT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_notifications_unread_created
  ON public.admin_notifications (is_read, created_at DESC);

ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_notifications_admin_read ON public.admin_notifications;
CREATE POLICY admin_notifications_admin_read ON public.admin_notifications
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

DROP POLICY IF EXISTS admin_notifications_editor_write ON public.admin_notifications;
CREATE POLICY admin_notifications_editor_write ON public.admin_notifications
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

CREATE OR REPLACE FUNCTION public.notify_admin_on_booking_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, related_id)
  VALUES (
    'booking',
    'New ' || CASE WHEN NEW.booking_channel = 'whatsapp_inquiry' THEN 'WhatsApp' ELSE 'Direct' END || ' booking ' || NEW.booking_reference,
    left(NEW.customer_name || ' booked ' || NEW.package_name || ' for ' || NEW.travel_date::text || ' (AED ' || round(NEW.final_amount_aed)::text || ').', 390),
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_booking ON public.bookings;
CREATE TRIGGER trg_notify_admin_booking
  AFTER INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_booking_insert();

CREATE OR REPLACE FUNCTION public.notify_admin_on_support_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, related_id)
  VALUES (
    'support',
    left('New ' || NEW.source || ' inquiry from ' || NEW.customer_name, 155),
    left(NEW.topic || ': ' || NEW.message, 390),
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_support ON public.support_inquiries;
CREATE TRIGGER trg_notify_admin_support
  AFTER INSERT ON public.support_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_support_insert();

CREATE OR REPLACE FUNCTION public.notify_admin_on_scratch_redeem()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, related_id)
  VALUES (
    'coupon',
    'Scratch coupon ' || NEW.coupon_code || ' redeemed',
    left('Saved AED ' || round(NEW.discount_amount_aed)::text || ' on booking ' || NEW.booking_reference || '.', 390),
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_scratch_redeem ON public.scratch_redemptions;
CREATE TRIGGER trg_notify_admin_scratch_redeem
  AFTER INSERT ON public.scratch_redemptions
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_scratch_redeem();

-- ----------------------------------------------------------------------------
-- 5. Coupon Code Generator Helper & Atomic Booking RPC
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_unique_coupon_code(p_prefix TEXT DEFAULT 'SAFARI')
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
  v_clean_prefix TEXT := upper(regexp_replace(COALESCE(p_prefix, 'SAFARI'), '[^A-Za-z0-9]', '', 'g'));
  v_candidate TEXT;
BEGIN
  IF char_length(v_clean_prefix) < 2 THEN
    v_clean_prefix := 'SAFARI';
  END IF;
  v_clean_prefix := left(v_clean_prefix, 14);
  v_candidate := v_clean_prefix || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  RETURN v_candidate;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_validated_booking_atomic(
  p_booking_reference TEXT,
  p_package_id TEXT,
  p_package_name TEXT,
  p_travel_date DATE,
  p_preferred_time TEXT,
  p_adults INTEGER,
  p_small_children INTEGER,
  p_private_vehicle BOOLEAN,
  p_vehicles_count INTEGER,
  p_selected_addons JSONB,
  p_pickup_location TEXT,
  p_pickup_details TEXT,
  p_special_requests TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT,
  p_original_amount_aed NUMERIC,
  p_package_discount_aed NUMERIC,
  p_promo_discount_aed NUMERIC,
  p_final_amount_aed NUMERIC,
  p_applied_offer_id TEXT DEFAULT NULL,
  p_applied_offer_title TEXT DEFAULT NULL,
  p_coupon_code TEXT DEFAULT NULL,
  p_scratch_claim_id UUID DEFAULT NULL,
  p_booking_channel TEXT DEFAULT 'direct_request',
  p_client_request_id TEXT DEFAULT NULL,
  p_visitor_key TEXT DEFAULT NULL
)
RETURNS SETOF public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.bookings%ROWTYPE;
  v_inserted public.bookings%ROWTYPE;
  v_clean_req TEXT := NULLIF(trim(COALESCE(p_client_request_id, '')), '');
  v_channel TEXT := CASE
    WHEN p_booking_channel = 'whatsapp_inquiry' THEN 'whatsapp_inquiry'
    ELSE 'direct_request'
  END;
BEGIN
  IF v_clean_req IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.bookings
    WHERE client_request_id = v_clean_req
    LIMIT 1;
    IF FOUND THEN
      RETURN NEXT v_existing;
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.bookings (
    booking_reference,
    package_id,
    package_name,
    travel_date,
    preferred_time,
    adults,
    small_children,
    older_children,
    private_vehicle,
    vehicles_count,
    selected_addons,
    pickup_location,
    pickup_details,
    special_requests,
    customer_name,
    customer_phone,
    customer_email,
    original_amount_aed,
    package_discount_aed,
    promo_discount_aed,
    final_amount_aed,
    applied_offer_id,
    applied_offer_title,
    coupon_code,
    scratch_claim_id,
    booking_status,
    payment_status,
    payment_method,
    booking_channel,
    client_request_id,
    visitor_key,
    admin_notes,
    whatsapp_dispatched
  ) VALUES (
    trim(p_booking_reference),
    p_package_id,
    p_package_name,
    p_travel_date,
    COALESCE(p_preferred_time, ''),
    GREATEST(1, COALESCE(p_adults, 1)),
    GREATEST(0, COALESCE(p_small_children, 0)),
    0,
    COALESCE(p_private_vehicle, false),
    GREATEST(1, COALESCE(p_vehicles_count, 1)),
    COALESCE(p_selected_addons, '[]'::jsonb),
    trim(p_pickup_location),
    COALESCE(p_pickup_details, ''),
    COALESCE(p_special_requests, ''),
    trim(p_customer_name),
    trim(p_customer_phone),
    COALESCE(p_customer_email, ''),
    GREATEST(0, COALESCE(p_original_amount_aed, 0)),
    GREATEST(0, COALESCE(p_package_discount_aed, 0)),
    GREATEST(0, COALESCE(p_promo_discount_aed, 0)),
    GREATEST(0, COALESCE(p_final_amount_aed, 0)),
    p_applied_offer_id,
    p_applied_offer_title,
    NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), ''),
    p_scratch_claim_id,
    'pending',
    'unpaid',
    'pay_on_pickup',
    v_channel,
    v_clean_req,
    NULLIF(trim(COALESCE(p_visitor_key, '')), ''),
    '',
    (v_channel = 'whatsapp_inquiry')
  )
  RETURNING * INTO v_inserted;

  RETURN NEXT v_inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.create_validated_booking_atomic(
  TEXT, TEXT, TEXT, DATE, TEXT, INTEGER, INTEGER, BOOLEAN, INTEGER, JSONB,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC,
  TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_validated_booking_atomic(
  TEXT, TEXT, TEXT, DATE, TEXT, INTEGER, INTEGER, BOOLEAN, INTEGER, JSONB,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC,
  TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TEXT
) TO service_role;

-- ----------------------------------------------------------------------------
-- 6. Revenue & Analytics Reporting Views
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.revenue_report_by_package AS
SELECT
  package_id,
  MAX(package_name) AS package_name,
  COUNT(*) AS bookings_count,
  COALESCE(SUM(adults + older_children + small_children), 0) AS total_guests,
  COALESCE(SUM(package_discount_aed), 0)::NUMERIC(12, 2) AS package_discounts_aed,
  COALESCE(SUM(promo_discount_aed), 0)::NUMERIC(12, 2) AS coupon_discounts_aed,
  COALESCE(SUM(final_amount_aed) FILTER (WHERE payment_status = 'paid'), 0)::NUMERIC(12, 2) AS collected_paid_aed,
  COALESCE(SUM(final_amount_aed), 0)::NUMERIC(12, 2) AS net_revenue_aed
FROM public.bookings
WHERE booking_status <> 'cancelled'
GROUP BY package_id
ORDER BY net_revenue_aed DESC;

CREATE OR REPLACE VIEW public.revenue_report_daily AS
SELECT
  (created_at AT TIME ZONE 'Asia/Dubai')::date AS dubai_date,
  COUNT(*) AS bookings_count,
  COUNT(*) FILTER (WHERE booking_channel = 'direct_request') AS direct_bookings_count,
  COUNT(*) FILTER (WHERE booking_channel = 'whatsapp_inquiry') AS whatsapp_bookings_count,
  COALESCE(SUM(final_amount_aed) FILTER (WHERE payment_status = 'paid'), 0)::NUMERIC(12, 2) AS collected_paid_aed,
  COALESCE(SUM(final_amount_aed), 0)::NUMERIC(12, 2) AS gross_revenue_aed
FROM public.bookings
WHERE booking_status <> 'cancelled'
GROUP BY (created_at AT TIME ZONE 'Asia/Dubai')::date
ORDER BY dubai_date DESC;

-- ----------------------------------------------------------------------------
-- 7. Enable Supabase Realtime on Packages, Site Settings & Notifications
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.safari_packages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
