-- ============================================================================
-- Dubai Desert Safari Tours — Dynamic Offers Security, RLS, Functions & Realtime
-- Migration 0002: Admin RLS Policies, Storage Bucket, Atomic RPCs, Realtime
-- Non-destructive & idempotent.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Admin Authorization Helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_offer_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND au.role IN ('super_admin', 'offer_admin', 'analyst')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_offer_editor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND au.role IN ('super_admin', 'offer_admin')
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Enable Row Level Security & Define Least-Privilege Policies
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_analytics_events ENABLE ROW LEVEL SECURITY;

-- admin_users: users can read their own row; super_admin manages all
DROP POLICY IF EXISTS admin_users_self_read ON public.admin_users;
CREATE POLICY admin_users_self_read ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_offer_admin());

-- offers: public reads strictly active, Dubai-scheduled, non-exhausted offers; editors write
DROP POLICY IF EXISTS offers_public_active_read ON public.offers;
CREATE POLICY offers_public_active_read ON public.offers
  FOR SELECT TO anon, authenticated
  USING (
    status IN ('active', 'scheduled')
    AND (start_at IS NULL OR start_at <= public.dubai_now())
    AND (end_at IS NULL OR end_at > public.dubai_now())
    AND (max_total_uses IS NULL OR current_uses < max_total_uses)
  );

DROP POLICY IF EXISTS offers_admin_all_read ON public.offers;
CREATE POLICY offers_admin_all_read ON public.offers
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

DROP POLICY IF EXISTS offers_admin_insert ON public.offers;
CREATE POLICY offers_admin_insert ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_offer_editor());

DROP POLICY IF EXISTS offers_admin_update ON public.offers;
CREATE POLICY offers_admin_update ON public.offers
  FOR UPDATE TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

DROP POLICY IF EXISTS offers_admin_delete ON public.offers;
CREATE POLICY offers_admin_delete ON public.offers
  FOR DELETE TO authenticated
  USING (public.is_offer_editor());

-- offer_eligibility_rules
DROP POLICY IF EXISTS rules_public_active_read ON public.offer_eligibility_rules;
CREATE POLICY rules_public_active_read ON public.offer_eligibility_rules
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = offer_id
        AND o.status IN ('active', 'scheduled')
        AND (o.start_at IS NULL OR o.start_at <= public.dubai_now())
        AND (o.end_at IS NULL OR o.end_at > public.dubai_now())
        AND (o.max_total_uses IS NULL OR o.current_uses < o.max_total_uses)
    )
  );

DROP POLICY IF EXISTS rules_admin_all ON public.offer_eligibility_rules;
CREATE POLICY rules_admin_all ON public.offer_eligibility_rules
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- offer_coupons
DROP POLICY IF EXISTS coupons_public_active_read ON public.offer_coupons;
CREATE POLICY coupons_public_active_read ON public.offer_coupons
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    AND (max_uses IS NULL OR current_uses < max_uses)
    AND (expires_at IS NULL OR expires_at > public.dubai_now())
    AND EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = offer_id
        AND o.status IN ('active', 'scheduled')
        AND (o.start_at IS NULL OR o.start_at <= public.dubai_now())
        AND (o.end_at IS NULL OR o.end_at > public.dubai_now())
    )
  );

DROP POLICY IF EXISTS coupons_admin_all ON public.offer_coupons;
CREATE POLICY coupons_admin_all ON public.offer_coupons
  FOR ALL TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

-- offer_redemptions: admins read only; mutations happen via service_role / atomic RPC
DROP POLICY IF EXISTS redemptions_admin_read ON public.offer_redemptions;
CREATE POLICY redemptions_admin_read ON public.offer_redemptions
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

-- offer_analytics_events: public insert only for active offers; admin reads
DROP POLICY IF EXISTS analytics_public_insert ON public.offer_analytics_events;
CREATE POLICY analytics_public_insert ON public.offer_analytics_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    event_type IN ('impression', 'click', 'eligibility_check', 'checkout_apply')
    AND EXISTS (SELECT 1 FROM public.offers o WHERE o.id = offer_id)
  );

DROP POLICY IF EXISTS analytics_admin_read ON public.offer_analytics_events;
CREATE POLICY analytics_admin_read ON public.offer_analytics_events
  FOR SELECT TO authenticated
  USING (public.is_offer_admin());

-- ----------------------------------------------------------------------------
-- 3. Storage Bucket & Admin Upload Policies ('offer-banners')
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'offer-banners',
  'offer-banners',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

DROP POLICY IF EXISTS offer_banners_public_read ON storage.objects;
CREATE POLICY offer_banners_public_read ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'offer-banners');

DROP POLICY IF EXISTS offer_banners_admin_insert ON storage.objects;
CREATE POLICY offer_banners_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'offer-banners' AND public.is_offer_editor());

DROP POLICY IF EXISTS offer_banners_admin_update ON storage.objects;
CREATE POLICY offer_banners_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'offer-banners' AND public.is_offer_editor());

DROP POLICY IF EXISTS offer_banners_admin_delete ON storage.objects;
CREATE POLICY offer_banners_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'offer-banners' AND public.is_offer_editor());

-- ----------------------------------------------------------------------------
-- 4. Server-Side Eligibility Evaluation & Atomic Redemption RPC Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.evaluate_offer_eligibility(
  p_package_id TEXT,
  p_travel_date DATE,
  p_adults INTEGER,
  p_children INTEGER,
  p_base_amount_aed NUMERIC,
  p_private_vehicle BOOLEAN DEFAULT false,
  p_coupon_code TEXT DEFAULT NULL,
  p_offer_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  offer_id TEXT,
  title TEXT,
  discount_type TEXT,
  discount_value NUMERIC,
  savings_aed NUMERIC,
  final_amount_aed NUMERIC,
  coupon_code TEXT,
  reason TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := public.dubai_now();
  v_clean_coupon TEXT := NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), '');
  v_total_guests INTEGER := GREATEST(1, COALESCE(p_adults, 1)) + GREATEST(0, COALESCE(p_children, 0));
  v_dow INTEGER := EXTRACT(ISODOW FROM COALESCE(p_travel_date, public.dubai_today()))::INTEGER;
  rec RECORD;
  v_savings NUMERIC;
  v_best_savings NUMERIC := -1;
  v_best RECORD;
  v_found BOOLEAN := false;
BEGIN
  FOR rec IN
    SELECT
      o.*,
      r.allowed_package_ids,
      r.excluded_package_ids,
      r.min_adults,
      r.min_guests,
      r.max_guests,
      r.min_booking_amount_aed,
      r.applicable_travel_days,
      r.travel_date_start,
      r.travel_date_end,
      r.require_private_vehicle,
      c.normalized_code AS matched_coupon
    FROM public.offers o
    LEFT JOIN public.offer_eligibility_rules r ON r.offer_id = o.id
    LEFT JOIN public.offer_coupons c
      ON c.offer_id = o.id
      AND c.is_active = true
      AND (c.max_uses IS NULL OR c.current_uses < c.max_uses)
      AND (c.expires_at IS NULL OR c.expires_at > v_now)
      AND (v_clean_coupon IS NOT NULL AND c.normalized_code = v_clean_coupon)
    WHERE o.status IN ('active', 'scheduled')
      AND (o.start_at IS NULL OR o.start_at <= v_now)
      AND (o.end_at IS NULL OR o.end_at > v_now)
      AND (o.max_total_uses IS NULL OR o.current_uses < o.max_total_uses)
      AND (p_offer_id IS NULL OR o.id = p_offer_id)
      AND (
        v_clean_coupon IS NULL
        OR c.normalized_code = v_clean_coupon
      )
      AND (
        v_clean_coupon IS NOT NULL
        OR p_offer_id IS NOT NULL
        OR (
          o.auto_apply = true
          AND NOT EXISTS (
            SELECT 1 FROM public.offer_coupons oc
            WHERE oc.offer_id = o.id AND oc.is_active = true
          )
        )
      )
    ORDER BY o.priority ASC, o.created_at DESC
  LOOP
    -- Package eligibility
    IF COALESCE(array_length(rec.allowed_package_ids, 1), 0) > 0
       AND NOT (p_package_id = ANY(rec.allowed_package_ids))
       AND NOT ('all' = ANY(rec.allowed_package_ids)) THEN
      CONTINUE;
    END IF;
    IF COALESCE(array_length(rec.excluded_package_ids, 1), 0) > 0
       AND (p_package_id = ANY(rec.excluded_package_ids)) THEN
      CONTINUE;
    END IF;

    -- Guest counts & booking minimum
    IF COALESCE(p_adults, 1) < COALESCE(rec.min_adults, 1) THEN CONTINUE; END IF;
    IF v_total_guests < COALESCE(rec.min_guests, 1) THEN CONTINUE; END IF;
    IF rec.max_guests IS NOT NULL AND v_total_guests > rec.max_guests THEN CONTINUE; END IF;
    IF COALESCE(p_base_amount_aed, 0) < COALESCE(rec.min_booking_amount_aed, 0) THEN CONTINUE; END IF;
    IF COALESCE(rec.require_private_vehicle, false) AND NOT COALESCE(p_private_vehicle, false) THEN CONTINUE; END IF;

    -- Travel date constraints
    IF rec.travel_date_start IS NOT NULL AND p_travel_date < rec.travel_date_start THEN CONTINUE; END IF;
    IF rec.travel_date_end IS NOT NULL AND p_travel_date > rec.travel_date_end THEN CONTINUE; END IF;
    IF COALESCE(array_length(rec.applicable_travel_days, 1), 0) > 0
       AND NOT (v_dow = ANY(rec.applicable_travel_days)) THEN
      CONTINUE;
    END IF;

    -- Calculate non-stacking discount
    IF rec.discount_type = 'percentage' THEN
      v_savings := ROUND(GREATEST(0, p_base_amount_aed) * LEAST(95, rec.discount_value) / 100.0);
    ELSIF rec.discount_type = 'fixed_amount' THEN
      v_savings := ROUND(LEAST(GREATEST(0, p_base_amount_aed), rec.discount_value));
    ELSE
      v_savings := ROUND(GREATEST(0, COALESCE(p_base_amount_aed - COALESCE(rec.promo_unit_price_aed, p_base_amount_aed), 0)));
    END IF;

    IF rec.max_discount_aed IS NOT NULL THEN
      v_savings := LEAST(v_savings, rec.max_discount_aed);
    END IF;
    v_savings := GREATEST(0, LEAST(p_base_amount_aed, v_savings));

    IF NOT v_found OR v_savings > v_best_savings THEN
      v_found := true;
      v_best_savings := v_savings;
      v_best := rec;
    END IF;
  END LOOP;

  IF v_found THEN
    offer_id := v_best.id;
    title := v_best.title;
    discount_type := v_best.discount_type;
    discount_value := v_best.discount_value;
    savings_aed := v_best_savings;
    final_amount_aed := GREATEST(0, p_base_amount_aed - v_best_savings);
    coupon_code := v_best.matched_coupon;
    reason := 'Eligible in Asia/Dubai schedule';
    RETURN NEXT;
  END IF;
END;
$$;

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
  p_idempotency_key TEXT DEFAULT NULL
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
  v_clean_coupon TEXT := NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), '');
  v_existing_id UUID;
  v_customer_uses INTEGER;
  v_new_id UUID;
BEGIN
  -- 1. Idempotency fast-path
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

  -- 2. Lock offer row FOR UPDATE to prevent race conditions on usage limits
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

  IF v_offer.max_total_uses IS NOT NULL AND v_offer.current_uses >= v_offer.max_total_uses THEN
    RAISE EXCEPTION 'Offer total redemption limit reached';
  END IF;

  -- 3. Duplicate booking reference guard
  IF EXISTS (
    SELECT 1 FROM public.offer_redemptions r
    WHERE r.offer_id = p_offer_id AND r.booking_reference = p_booking_reference
  ) THEN
    RAISE EXCEPTION 'Duplicate redemption rejected for booking reference %', p_booking_reference;
  END IF;

  -- 4. Per-customer limit guard
  SELECT COUNT(*) INTO v_customer_uses
  FROM public.offer_redemptions r
  WHERE r.offer_id = p_offer_id
    AND r.customer_identifier = lower(trim(p_customer_identifier))
    AND r.status = 'applied';

  IF v_customer_uses >= v_offer.per_customer_limit THEN
    RAISE EXCEPTION 'Per-customer redemption limit (%) reached for this offer', v_offer.per_customer_limit;
  END IF;

  -- 5. Optional Coupon Lock & Validation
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

  -- 6. Increment offer usage atomically & record ledger entry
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
-- 5. Enable Supabase Realtime Publication for Instant Website Updates
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'offers'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.offers;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'offer_eligibility_rules'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.offer_eligibility_rules;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'offer_coupons'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.offer_coupons;
    END IF;
  END IF;
END $$;
