-- ============================================================================
-- Migration: 202612180001_scratch_coupons_system.sql
-- Purpose:   Scratch & Win single-guest fixed AED coupon system, genuine
--            10-minute server-enforced countdowns, daily scratch limits,
--            admin configuration, atomic redemption, and strict RLS policies.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Singleton Scratch & Win Settings Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scratch_settings (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  is_enabled boolean NOT NULL DEFAULT true,
  popup_delay_seconds integer NOT NULL DEFAULT 3 CHECK (popup_delay_seconds >= 0 AND popup_delay_seconds <= 60),
  expiry_minutes integer NOT NULL DEFAULT 10 CHECK (expiry_minutes >= 1 AND expiry_minutes <= 1440),
  daily_scratch_limit integer NOT NULL DEFAULT 1 CHECK (daily_scratch_limit >= 1 AND daily_scratch_limit <= 20),
  sound_enabled boolean NOT NULL DEFAULT true,
  updated_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.scratch_settings (
  id, is_enabled, popup_delay_seconds, expiry_minutes, daily_scratch_limit, sound_enabled
)
VALUES ('default', true, 3, 10, 1, true)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Admin-Configurable Scratch Coupon Rewards Pool
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scratch_rewards (
  id text PRIMARY KEY,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  badge text NOT NULL DEFAULT 'Desert Safari Reward',
  coupon_code text NOT NULL CHECK (char_length(trim(coupon_code)) BETWEEN 3 AND 40),
  normalized_code text GENERATED ALWAYS AS (upper(trim(coupon_code))) STORED,
  discount_aed integer NOT NULL CHECK (discount_aed >= 1 AND discount_aed <= 5000),
  weight integer NOT NULL DEFAULT 25 CHECK (weight >= 1 AND weight <= 1000),
  eligible_package_ids text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  max_total_uses integer NULL CHECK (max_total_uses IS NULL OR max_total_uses >= 1),
  current_uses integer NOT NULL DEFAULT 0 CHECK (current_uses >= 0),
  sort_order integer NOT NULL DEFAULT 100,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_scratch_rewards_normalized_code
  ON public.scratch_rewards (normalized_code);

CREATE INDEX IF NOT EXISTS idx_scratch_rewards_active
  ON public.scratch_rewards (is_active, sort_order);

-- Seed default single-guest AED coupon tiers (idempotent)
INSERT INTO public.scratch_rewards (
  id, title, badge, coupon_code, discount_aed, weight, eligible_package_ids, is_active, sort_order
)
VALUES
  ('scr-aed10', 'AED 10 Off Any Safari', 'Welcome Gift', 'LAHBAB10', 10, 40, '{}', true, 10),
  ('scr-aed20', 'AED 20 Off Red Dunes', 'Golden Bonus', 'DUNES20', 20, 30, '{}', true, 20),
  ('scr-aed35', 'AED 35 Off Safari Fare', 'Explorer Pass', 'SAFARI35', 35, 20, '{}', true, 30),
  ('scr-aed50', 'AED 50 VIP Desert Treat', 'Grand Jackpot', 'GOLD50', 50, 10, '{}', true, 40)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Server-Recorded Visitor Scratch Claims (10-Min Server Countdown)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scratch_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_key text NOT NULL CHECK (char_length(trim(visitor_key)) BETWEEN 8 AND 96),
  reward_id text NOT NULL REFERENCES public.scratch_rewards(id) ON DELETE CASCADE,
  title text NOT NULL,
  badge text NOT NULL,
  base_coupon_code text NOT NULL,
  unique_code text NOT NULL UNIQUE,
  normalized_unique_code text GENERATED ALWAYS AS (upper(trim(unique_code))) STORED,
  discount_aed integer NOT NULL CHECK (discount_aed >= 1),
  eligible_package_ids text[] NOT NULL DEFAULT '{}',
  dubai_date text NOT NULL,
  revealed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'expired')),
  booking_reference text NULL,
  redeemed_at timestamptz NULL
);

CREATE INDEX IF NOT EXISTS idx_scratch_claims_visitor_date
  ON public.scratch_claims (visitor_key, dubai_date, revealed_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_scratch_claims_unique_code
  ON public.scratch_claims (normalized_unique_code);

-- ----------------------------------------------------------------------------
-- 4. Atomic Scratch Coupon Redemption Ledger (Zero Duplicate Redemption)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scratch_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NULL REFERENCES public.scratch_claims(id) ON DELETE SET NULL,
  reward_id text NOT NULL REFERENCES public.scratch_rewards(id) ON DELETE RESTRICT,
  coupon_code text NOT NULL,
  booking_reference text NOT NULL UNIQUE,
  customer_identifier text NOT NULL,
  customer_email text NULL,
  package_id text NOT NULL,
  travel_date date NOT NULL,
  adults integer NOT NULL DEFAULT 1 CHECK (adults >= 1),
  children integer NOT NULL DEFAULT 0 CHECK (children >= 0),
  original_amount_aed numeric(10, 2) NOT NULL CHECK (original_amount_aed >= 0),
  discount_amount_aed numeric(10, 2) NOT NULL CHECK (discount_amount_aed >= 0),
  final_amount_aed numeric(10, 2) NOT NULL CHECK (final_amount_aed >= 0),
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'reversed', 'cancelled')),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_scratch_redemptions_claim_id
  ON public.scratch_redemptions (claim_id)
  WHERE claim_id IS NOT NULL AND status = 'applied';

CREATE UNIQUE INDEX IF NOT EXISTS uq_scratch_redemptions_customer_reward
  ON public.scratch_redemptions (reward_id, lower(trim(customer_identifier)))
  WHERE status = 'applied';

-- ----------------------------------------------------------------------------
-- 5. Updated-at Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_scratch_settings_updated_at ON public.scratch_settings;
CREATE TRIGGER trg_scratch_settings_updated_at
  BEFORE UPDATE ON public.scratch_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_scratch_rewards_updated_at ON public.scratch_rewards;
CREATE TRIGGER trg_scratch_rewards_updated_at
  BEFORE UPDATE ON public.scratch_rewards
  FOR EACH ROW EXECUTE FUNCTION public.set_row_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Strict Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.scratch_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scratch_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scratch_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scratch_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read scratch settings" ON public.scratch_settings;
CREATE POLICY "Public can read scratch settings"
  ON public.scratch_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Editors manage scratch settings" ON public.scratch_settings;
CREATE POLICY "Editors manage scratch settings"
  ON public.scratch_settings FOR ALL
  TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

DROP POLICY IF EXISTS "Admins manage scratch rewards" ON public.scratch_rewards;
CREATE POLICY "Admins manage scratch rewards"
  ON public.scratch_rewards FOR ALL
  TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

DROP POLICY IF EXISTS "Admins read scratch claims" ON public.scratch_claims;
CREATE POLICY "Admins read scratch claims"
  ON public.scratch_claims FOR SELECT
  TO authenticated
  USING (public.is_offer_admin());

DROP POLICY IF EXISTS "Admins read scratch redemptions" ON public.scratch_redemptions;
CREATE POLICY "Admins read scratch redemptions"
  ON public.scratch_redemptions FOR SELECT
  TO authenticated
  USING (public.is_offer_admin());

-- ----------------------------------------------------------------------------
-- 7. Atomic SECURITY DEFINER RPC Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reveal_scratch_reward_atomic(p_visitor_key text)
RETURNS SETOF public.scratch_claims
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_key text := trim(coalesce(p_visitor_key, ''));
  v_dubai_date text := to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD');
  v_settings public.scratch_settings%ROWTYPE;
  v_existing public.scratch_claims%ROWTYPE;
  v_today_count integer := 0;
  v_total_weight integer := 0;
  v_pick integer := 0;
  v_running integer := 0;
  v_chosen public.scratch_rewards%ROWTYPE;
  v_rec public.scratch_rewards%ROWTYPE;
  v_unique_code text;
  v_claim public.scratch_claims%ROWTYPE;
BEGIN
  IF char_length(v_clean_key) < 8 OR char_length(v_clean_key) > 96 THEN
    RAISE EXCEPTION 'Invalid visitor key.';
  END IF;

  SELECT * INTO v_settings FROM public.scratch_settings WHERE id = 'default';
  IF NOT FOUND OR v_settings.is_enabled = false THEN
    RAISE EXCEPTION 'Scratch & Win rewards are currently paused.';
  END IF;

  -- Serialize per-visitor requests to guarantee strict daily limit adherence
  PERFORM pg_advisory_xact_lock(hashtext('scratch_visitor:' || v_clean_key));

  -- Return active unexpired claim if one already exists for this visitor
  SELECT * INTO v_existing
  FROM public.scratch_claims
  WHERE visitor_key = v_clean_key
    AND status = 'active'
    AND expires_at > now()
  ORDER BY revealed_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN NEXT v_existing;
    RETURN;
  END IF;

  -- Enforce daily scratch limit in Asia/Dubai date
  SELECT count(*) INTO v_today_count
  FROM public.scratch_claims
  WHERE visitor_key = v_clean_key
    AND dubai_date = v_dubai_date;

  IF v_today_count >= v_settings.daily_scratch_limit THEN
    RAISE EXCEPTION 'Daily scratch limit (%) reached for today.', v_settings.daily_scratch_limit;
  END IF;

  -- Calculate weighted pool of active eligible rewards
  SELECT coalesce(sum(weight), 0) INTO v_total_weight
  FROM public.scratch_rewards
  WHERE is_active = true
    AND (max_total_uses IS NULL OR current_uses < max_total_uses);

  IF v_total_weight <= 0 THEN
    RAISE EXCEPTION 'No active scratch rewards are available at the moment.';
  END IF;

  v_pick := floor(random() * v_total_weight)::integer + 1;
  FOR v_rec IN
    SELECT *
    FROM public.scratch_rewards
    WHERE is_active = true
      AND (max_total_uses IS NULL OR current_uses < max_total_uses)
    ORDER BY sort_order ASC, id ASC
  LOOP
    v_running := v_running + v_rec.weight;
    IF v_running >= v_pick THEN
      v_chosen := v_rec;
      EXIT;
    END IF;
  END LOOP;

  IF v_chosen.id IS NULL THEN
    RAISE EXCEPTION 'Could not select a scratch reward.';
  END IF;

  v_unique_code := upper(v_chosen.coupon_code) || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.scratch_claims (
    visitor_key,
    reward_id,
    title,
    badge,
    base_coupon_code,
    unique_code,
    discount_aed,
    eligible_package_ids,
    dubai_date,
    revealed_at,
    expires_at,
    status
  )
  VALUES (
    v_clean_key,
    v_chosen.id,
    v_chosen.title,
    v_chosen.badge,
    upper(v_chosen.coupon_code),
    v_unique_code,
    v_chosen.discount_aed,
    v_chosen.eligible_package_ids,
    v_dubai_date,
    now(),
    now() + make_interval(mins => v_settings.expiry_minutes),
    'active'
  )
  RETURNING * INTO v_claim;

  RETURN NEXT v_claim;
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_scratch_coupon_atomic(
  p_claim_id uuid,
  p_reward_id text,
  p_coupon_code text,
  p_booking_reference text,
  p_customer_identifier text,
  p_customer_email text,
  p_package_id text,
  p_travel_date date,
  p_adults integer,
  p_children integer,
  p_original_amount_aed numeric,
  p_discount_amount_aed numeric,
  p_final_amount_aed numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reward public.scratch_rewards%ROWTYPE;
  v_claim public.scratch_claims%ROWTYPE;
  v_redemption_id uuid;
  v_clean_customer text := lower(trim(coalesce(p_customer_identifier, '')));
BEGIN
  IF char_length(trim(coalesce(p_booking_reference, ''))) < 4 THEN
    RAISE EXCEPTION 'Valid booking reference is required.';
  END IF;
  IF char_length(v_clean_customer) < 3 THEN
    RAISE EXCEPTION 'Customer identifier is required.';
  END IF;

  SELECT * INTO v_reward
  FROM public.scratch_rewards
  WHERE id = p_reward_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Scratch reward not found.';
  END IF;

  IF v_reward.is_active = false THEN
    RAISE EXCEPTION 'This scratch reward is no longer active.';
  END IF;

  IF v_reward.max_total_uses IS NOT NULL AND v_reward.current_uses >= v_reward.max_total_uses THEN
    RAISE EXCEPTION 'This scratch reward has reached its maximum redemption limit.';
  END IF;

  IF p_claim_id IS NOT NULL THEN
    SELECT * INTO v_claim
    FROM public.scratch_claims
    WHERE id = p_claim_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Scratch coupon claim was not found.';
    END IF;
    IF v_claim.status <> 'active' THEN
      RAISE EXCEPTION 'This scratch coupon has already been redeemed or expired.';
    END IF;
    IF v_claim.expires_at <= now() THEN
      UPDATE public.scratch_claims SET status = 'expired' WHERE id = v_claim.id;
      RAISE EXCEPTION 'Your 10-minute scratch coupon has expired.';
    END IF;
  END IF;

  INSERT INTO public.scratch_redemptions (
    claim_id,
    reward_id,
    coupon_code,
    booking_reference,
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
  )
  VALUES (
    p_claim_id,
    v_reward.id,
    upper(trim(p_coupon_code)),
    trim(p_booking_reference),
    v_clean_customer,
    nullif(lower(trim(coalesce(p_customer_email, ''))), ''),
    p_package_id,
    p_travel_date,
    greatest(1, p_adults),
    greatest(0, p_children),
    greatest(0, p_original_amount_aed),
    greatest(0, p_discount_amount_aed),
    greatest(0, p_final_amount_aed),
    'applied'
  )
  RETURNING id INTO v_redemption_id;

  IF p_claim_id IS NOT NULL THEN
    UPDATE public.scratch_claims
    SET status = 'redeemed',
        booking_reference = trim(p_booking_reference),
        redeemed_at = now()
    WHERE id = p_claim_id;
  END IF;

  UPDATE public.scratch_rewards
  SET current_uses = current_uses + 1
  WHERE id = v_reward.id;

  RETURN v_redemption_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reveal_scratch_reward_atomic(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.redeem_scratch_coupon_atomic(uuid, text, text, text, text, text, text, date, integer, integer, numeric, numeric, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reveal_scratch_reward_atomic(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.redeem_scratch_coupon_atomic(uuid, text, text, text, text, text, text, date, integer, integer, numeric, numeric, numeric) TO service_role;

-- Realtime publication for live Admin -> Storefront sync
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.scratch_settings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.scratch_rewards;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
