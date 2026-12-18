-- ============================================================================
-- Dubai Desert Safari Tours — Limited-Time Promotion Timers, Settings & Testimonials
-- Migration 0003: Master Visibility Switch, Per-Visitor Countdown Timers,
--                 Admin-Managed Testimonials, RLS, Server Validation & Realtime
-- Non-destructive & idempotent: safe to re-run without dropping existing data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend public.offers with Countdown Mode & Per-Visitor Duration Columns
-- ----------------------------------------------------------------------------
ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS countdown_mode TEXT NOT NULL DEFAULT 'fixed_deadline',
  ADD COLUMN IF NOT EXISTS countdown_duration_value INTEGER,
  ADD COLUMN IF NOT EXISTS countdown_duration_unit TEXT,
  ADD COLUMN IF NOT EXISTS timer_version INTEGER NOT NULL DEFAULT 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'offers_countdown_mode_check' AND conrelid = 'public.offers'::regclass
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_countdown_mode_check
      CHECK (countdown_mode IN ('fixed_deadline', 'evergreen_visitor'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'offers_countdown_duration_value_check' AND conrelid = 'public.offers'::regclass
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_countdown_duration_value_check
      CHECK (countdown_duration_value IS NULL OR countdown_duration_value >= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'offers_countdown_duration_unit_check' AND conrelid = 'public.offers'::regclass
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_countdown_duration_unit_check
      CHECK (countdown_duration_unit IS NULL OR countdown_duration_unit IN ('seconds', 'minutes', 'hours', 'days'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'offers_timer_version_check' AND conrelid = 'public.offers'::regclass
  ) THEN
    ALTER TABLE public.offers
      ADD CONSTRAINT offers_timer_version_check
      CHECK (timer_version >= 1);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Master Promotional Section Visibility Settings (Singleton Row)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promotion_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  promo_section_enabled BOOLEAN NOT NULL DEFAULT true,
  featured_offer_id TEXT REFERENCES public.offers(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_promotion_settings_updated_at ON public.promotion_settings;
CREATE TRIGGER trg_promotion_settings_updated_at
  BEFORE UPDATE ON public.promotion_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.promotion_settings (id, promo_section_enabled)
VALUES ('default', true)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.promotion_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS promotion_settings_public_read ON public.promotion_settings;
CREATE POLICY promotion_settings_public_read ON public.promotion_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS promotion_settings_admin_write ON public.promotion_settings;
CREATE POLICY promotion_settings_admin_write ON public.promotion_settings
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- ----------------------------------------------------------------------------
-- 3. Persistent Per-Visitor Offer Timers (Prevents Reload Reset)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_visitor_timers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_key TEXT NOT NULL CHECK (char_length(trim(visitor_key)) BETWEEN 8 AND 128),
  offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  timer_version INTEGER NOT NULL DEFAULT 1 CHECK (timer_version >= 1),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT uq_visitor_offer_timer UNIQUE (visitor_key, offer_id, timer_version)
);

CREATE INDEX IF NOT EXISTS idx_visitor_timers_lookup
  ON public.offer_visitor_timers (visitor_key, offer_id, timer_version);

CREATE INDEX IF NOT EXISTS idx_visitor_timers_expires
  ON public.offer_visitor_timers (expires_at);

ALTER TABLE public.offer_visitor_timers ENABLE ROW LEVEL SECURITY;

-- Restrict direct table access to admins/service_role; storefront accesses via RPC / Express API
DROP POLICY IF EXISTS visitor_timers_admin_read ON public.offer_visitor_timers;
CREATE POLICY visitor_timers_admin_read ON public.offer_visitor_timers
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

-- Atomic Get-or-Create Per-Visitor Countdown RPC (NEVER resets an existing timer)
CREATE OR REPLACE FUNCTION public.get_or_create_visitor_offer_timer(
  p_visitor_key TEXT,
  p_offer_id TEXT
)
RETURNS TABLE (
  offer_id TEXT,
  timer_version INTEGER,
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  expired BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_offer public.offers%ROWTYPE;
  v_duration INTERVAL;
  v_target_expiry TIMESTAMPTZ;
  v_clean_visitor TEXT := trim(COALESCE(p_visitor_key, ''));
BEGIN
  IF char_length(v_clean_visitor) < 8 THEN
    RAISE EXCEPTION 'Invalid visitor key';
  END IF;

  SELECT * INTO v_offer FROM public.offers o WHERE o.id = p_offer_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_offer.countdown_mode <> 'evergreen_visitor' THEN
    offer_id := v_offer.id;
    timer_version := v_offer.timer_version;
    started_at := COALESCE(v_offer.start_at, v_offer.created_at);
    expires_at := COALESCE(v_offer.end_at, v_now + interval '365 days');
    expired := (v_offer.end_at IS NOT NULL AND v_now >= v_offer.end_at);
    RETURN NEXT;
    RETURN;
  END IF;

  IF v_offer.countdown_duration_value IS NULL OR v_offer.countdown_duration_unit IS NULL THEN
    RETURN;
  END IF;

  v_duration := CASE v_offer.countdown_duration_unit
    WHEN 'seconds' THEN make_interval(secs => v_offer.countdown_duration_value)
    WHEN 'minutes' THEN make_interval(mins => v_offer.countdown_duration_value)
    WHEN 'hours' THEN make_interval(hours => v_offer.countdown_duration_value)
    WHEN 'days' THEN make_interval(days => v_offer.countdown_duration_value)
    ELSE interval '0 seconds'
  END;

  v_target_expiry := v_now + v_duration;
  IF v_offer.end_at IS NOT NULL AND v_offer.end_at < v_target_expiry THEN
    v_target_expiry := v_offer.end_at;
  END IF;

  INSERT INTO public.offer_visitor_timers (
    visitor_key,
    offer_id,
    timer_version,
    started_at,
    expires_at
  ) VALUES (
    v_clean_visitor,
    v_offer.id,
    v_offer.timer_version,
    v_now,
    v_target_expiry
  )
  ON CONFLICT (visitor_key, offer_id, timer_version) DO NOTHING;

  RETURN QUERY
  SELECT
    t.offer_id,
    t.timer_version,
    t.started_at,
    t.expires_at,
    (now() >= t.expires_at) AS expired
  FROM public.offer_visitor_timers t
  WHERE t.visitor_key = v_clean_visitor
    AND t.offer_id = v_offer.id
    AND t.timer_version = v_offer.timer_version;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Update Atomic Redemption RPC to Enforce Per-Visitor Timer Expiry
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redeem_offer_atomic(
  p_offer_id TEXT,
  p_booking_reference TEXT,
  p_customer_identifier TEXT,
  p_package_id TEXT,
  p_travel_date DATE,
  p_adults INTEGER,
  p_children INTEGER,
  p_original_amount_aed NUMERIC,
  p_discount_amount_aed NUMERIC,
  p_final_amount_aed NUMERIC,
  p_coupon_code TEXT DEFAULT NULL,
  p_customer_email TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_visitor_key TEXT DEFAULT NULL
)
RETURNS TABLE (
  redemption_id UUID,
  applied BOOLEAN,
  message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := public.dubai_now();
  v_offer public.offers%ROWTYPE;
  v_coupon public.offer_coupons%ROWTYPE;
  v_timer_expiry TIMESTAMPTZ;
  v_clean_coupon TEXT := NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), '');
  v_clean_visitor TEXT := NULLIF(trim(COALESCE(p_visitor_key, '')), '');
  v_existing_id UUID;
  v_customer_uses INTEGER;
  v_new_id UUID;
BEGIN
  IF p_idempotency_key IS NOT NULL THEN
    SELECT r.id INTO v_existing_id
    FROM public.offer_redemptions r
    WHERE r.idempotency_key = p_idempotency_key;
    IF v_existing_id IS NOT NULL THEN
      redemption_id := v_existing_id;
      applied := true;
      message := 'Idempotent replay returned existing redemption.';
      RETURN NEXT;
      RETURN;
    END IF;
  END IF;

  SELECT * INTO v_offer
  FROM public.offers
  WHERE id = p_offer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer % not found', p_offer_id;
  END IF;

  IF v_offer.status NOT IN ('active', 'scheduled') THEN
    RAISE EXCEPTION 'Offer is not active (status: %)', v_offer.status;
  END IF;

  IF (v_offer.start_at IS NOT NULL AND v_offer.start_at > v_now)
     OR (v_offer.end_at IS NOT NULL AND v_offer.end_at <= v_now) THEN
    RAISE EXCEPTION 'Offer is outside its Asia/Dubai schedule window';
  END IF;

  IF v_offer.countdown_mode = 'evergreen_visitor' THEN
    IF v_clean_visitor IS NULL THEN
      RAISE EXCEPTION 'Visitor countdown session is required for this timed offer';
    END IF;
    SELECT vt.expires_at INTO v_timer_expiry
    FROM public.offer_visitor_timers vt
    WHERE vt.visitor_key = v_clean_visitor
      AND vt.offer_id = v_offer.id
      AND vt.timer_version = v_offer.timer_version;

    IF v_timer_expiry IS NULL OR now() >= v_timer_expiry THEN
      RAISE EXCEPTION 'Limited-time personal offer countdown has expired';
    END IF;
  END IF;

  IF v_offer.max_total_uses IS NOT NULL AND v_offer.current_uses >= v_offer.max_total_uses THEN
    RAISE EXCEPTION 'Offer total redemption limit reached';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.offer_redemptions r
    WHERE r.offer_id = p_offer_id AND r.booking_reference = p_booking_reference
  ) THEN
    RAISE EXCEPTION 'Duplicate redemption rejected for booking reference %', p_booking_reference;
  END IF;

  SELECT COUNT(*) INTO v_customer_uses
  FROM public.offer_redemptions r
  WHERE r.offer_id = p_offer_id
    AND r.customer_identifier = lower(trim(p_customer_identifier))
    AND r.status = 'applied';

  IF v_customer_uses >= v_offer.per_customer_limit THEN
    RAISE EXCEPTION 'Per-customer redemption limit (%) reached for this offer', v_offer.per_customer_limit;
  END IF;

  IF v_clean_coupon IS NOT NULL THEN
    SELECT * INTO v_coupon
    FROM public.offer_coupons c
    WHERE c.offer_id = p_offer_id AND c.normalized_code = v_clean_coupon
    FOR UPDATE;

    IF NOT FOUND OR NOT v_coupon.is_active THEN
      RAISE EXCEPTION 'Coupon code % is invalid or inactive', v_clean_coupon;
    END IF;
    IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= v_now THEN
      RAISE EXCEPTION 'Coupon code % has expired', v_clean_coupon;
    END IF;
    IF v_coupon.max_uses IS NOT NULL AND v_coupon.current_uses >= v_coupon.max_uses THEN
      RAISE EXCEPTION 'Coupon code % usage limit reached', v_clean_coupon;
    END IF;

    UPDATE public.offer_coupons
    SET current_uses = current_uses + 1
    WHERE id = v_coupon.id;
  END IF;

  UPDATE public.offers
  SET current_uses = current_uses + 1
  WHERE id = p_offer_id;

  INSERT INTO public.offer_redemptions (
    offer_id,
    coupon_id,
    coupon_code,
    booking_reference,
    idempotency_key,
    customer_identifier,
    customer_email,
    package_id,
    travel_date,
    adults,
    children,
    original_amount_aed,
    discount_amount_aed,
    final_amount_aed,
    status
  ) VALUES (
    p_offer_id,
    v_coupon.id,
    v_clean_coupon,
    trim(p_booking_reference),
    p_idempotency_key,
    lower(trim(p_customer_identifier)),
    NULLIF(lower(trim(COALESCE(p_customer_email, ''))), ''),
    p_package_id,
    p_travel_date,
    GREATEST(1, p_adults),
    GREATEST(0, p_children),
    p_original_amount_aed,
    p_discount_amount_aed,
    p_final_amount_aed,
    'applied'
  )
  RETURNING id INTO v_new_id;

  redemption_id := v_new_id;
  applied := true;
  message := 'Offer redeemed atomically';
  RETURN NEXT;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Admin-Managed Testimonials Table & RLS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.testimonials (
  id TEXT PRIMARY KEY DEFAULT ('testi-' || encode(gen_random_bytes(5), 'hex')),
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 2 AND 100),
  customer_location TEXT NOT NULL DEFAULT '' CHECK (char_length(customer_location) <= 120),
  package_id TEXT,
  package_name TEXT NOT NULL DEFAULT '' CHECK (char_length(package_name) <= 160),
  travel_date TEXT NOT NULL DEFAULT '' CHECK (char_length(travel_date) <= 40),
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote TEXT NOT NULL CHECK (char_length(trim(quote)) BETWEEN 10 AND 1200),
  sort_order INTEGER NOT NULL DEFAULT 10,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_published_order
  ON public.testimonials (is_published, sort_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_testimonials_updated_at ON public.testimonials;
CREATE TRIGGER trg_testimonials_updated_at
  BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS testimonials_public_read ON public.testimonials;
CREATE POLICY testimonials_public_read ON public.testimonials
  FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS testimonials_admin_read ON public.testimonials;
CREATE POLICY testimonials_admin_read ON public.testimonials
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

DROP POLICY IF EXISTS testimonials_admin_write ON public.testimonials;
CREATE POLICY testimonials_admin_write ON public.testimonials
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- ----------------------------------------------------------------------------
-- 6. Add promotion_settings and testimonials to Supabase Realtime Publication
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'promotion_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.promotion_settings;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'testimonials'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.testimonials;
    END IF;
  END IF;
END $$;
