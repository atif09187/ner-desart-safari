-- ============================================================================
-- Dubai Desert Safari Tours — Dynamic Offers & Discount Management Schema
-- Migration 0001: Tables, Relationships, Indexes, Constraints & Dubai Helpers
-- Non-destructive & idempotent: safe to re-run without dropping existing data.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Dubai Timezone Helpers (Asia/Dubai = UTC+4, no DST)
CREATE OR REPLACE FUNCTION public.dubai_now()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
AS $$
  SELECT timezone('Asia/Dubai', now())::timestamp AT TIME ZONE 'Asia/Dubai';
$$;

CREATE OR REPLACE FUNCTION public.dubai_today()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT timezone('Asia/Dubai', now())::date;
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Admin Users Registry (links Supabase Auth users to Offer Console roles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'offer_admin'
    CHECK (role IN ('super_admin', 'offer_admin', 'analyst')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Offers Master Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offers (
  id TEXT PRIMARY KEY DEFAULT ('offer-' || encode(gen_random_bytes(6), 'hex')),
  slug TEXT UNIQUE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  subtitle TEXT NOT NULL DEFAULT '' CHECK (char_length(subtitle) <= 280),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  badge TEXT NOT NULL DEFAULT '' CHECK (char_length(badge) <= 80),

  -- Discount Mechanics
  discount_type TEXT NOT NULL DEFAULT 'percentage'
    CHECK (discount_type IN ('percentage', 'fixed_amount', 'custom')),
  discount_value NUMERIC(10, 2) NOT NULL DEFAULT 0
    CHECK (
      discount_value >= 0 AND (
        discount_type <> 'percentage' OR discount_value <= 95
      )
    ),
  max_discount_aed NUMERIC(10, 2)
    CHECK (max_discount_aed IS NULL OR max_discount_aed >= 0),
  promo_unit_price_aed NUMERIC(10, 2)
    CHECK (promo_unit_price_aed IS NULL OR promo_unit_price_aed >= 0),

  -- Target Display Reference (optional default package linkage for card CTA)
  target_package_id TEXT NOT NULL DEFAULT 'all',
  target_package_slug TEXT NOT NULL DEFAULT '/packages',
  original_price_aed NUMERIC(10, 2) CHECK (original_price_aed IS NULL OR original_price_aed >= 0),
  discounted_price_aed NUMERIC(10, 2) CHECK (discounted_price_aed IS NULL OR discounted_price_aed >= 0),

  -- Creative & Placement
  banner_image_url TEXT
    CHECK (
      banner_image_url IS NULL
      OR banner_image_url = ''
      OR banner_image_url ~* '^(https?://|/)'
    ),
  cta_label TEXT NOT NULL DEFAULT 'Claim Offer & Book'
    CHECK (char_length(cta_label) <= 60),
  cta_url TEXT,
  display_positions TEXT[] NOT NULL DEFAULT ARRAY['offers_grid']::TEXT[]
    CHECK (
      display_positions <@ ARRAY[
        'announcement_bar',
        'hero_banner',
        'offers_grid',
        'booking_auto',
        'eligibility_checker'
      ]::TEXT[]
    ),

  -- Lifecycle, Priority & Usage Governance
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  priority INTEGER NOT NULL DEFAULT 100 CHECK (priority >= 0 AND priority <= 10000),
  auto_apply BOOLEAN NOT NULL DEFAULT false,
  stackable BOOLEAN NOT NULL DEFAULT false,

  -- Dubai Schedule Window (stored in UTC timestamptz; evaluated against Asia/Dubai)
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  CHECK (start_at IS NULL OR end_at IS NULL OR end_at > start_at),

  -- Atomic Redemption Caps
  max_total_uses INTEGER CHECK (max_total_uses IS NULL OR max_total_uses >= 1),
  current_uses INTEGER NOT NULL DEFAULT 0 CHECK (current_uses >= 0),
  per_customer_limit INTEGER NOT NULL DEFAULT 1 CHECK (per_customer_limit >= 1 AND per_customer_limit <= 50),
  CHECK (max_total_uses IS NULL OR current_uses <= max_total_uses),

  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offers_status_priority
  ON public.offers (status, priority ASC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_offers_schedule_window
  ON public.offers (start_at, end_at)
  WHERE status IN ('active', 'scheduled');

CREATE INDEX IF NOT EXISTS idx_offers_positions_gin
  ON public.offers USING GIN (display_positions);

DROP TRIGGER IF EXISTS trg_offers_updated_at ON public.offers;
CREATE TRIGGER trg_offers_updated_at
  BEFORE UPDATE ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Eligibility Rules Table (1:1 or 1:N rules attached to each offer)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_eligibility_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id TEXT NOT NULL UNIQUE REFERENCES public.offers(id) ON DELETE CASCADE,
  allowed_package_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  excluded_package_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  min_adults INTEGER NOT NULL DEFAULT 1 CHECK (min_adults >= 1 AND min_adults <= 100),
  min_guests INTEGER NOT NULL DEFAULT 1 CHECK (min_guests >= 1 AND min_guests <= 100),
  max_guests INTEGER CHECK (max_guests IS NULL OR max_guests >= min_guests),
  min_booking_amount_aed NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_booking_amount_aed >= 0),
  -- ISO day of week numbers: 1=Mon .. 7=Sun in Asia/Dubai
  applicable_travel_days INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[]
    CHECK (applicable_travel_days <@ ARRAY[1,2,3,4,5,6,7]::INTEGER[]),
  travel_date_start DATE,
  travel_date_end DATE,
  CHECK (travel_date_start IS NULL OR travel_date_end IS NULL OR travel_date_end >= travel_date_start),
  require_private_vehicle BOOLEAN NOT NULL DEFAULT false,
  first_time_only BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_offer_eligibility_rules_updated_at ON public.offer_eligibility_rules;
CREATE TRIGGER trg_offer_eligibility_rules_updated_at
  BEFORE UPDATE ON public.offer_eligibility_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Coupon Codes Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (char_length(trim(code)) BETWEEN 3 AND 40),
  normalized_code TEXT GENERATED ALWAYS AS (upper(trim(code))) STORED,
  is_active BOOLEAN NOT NULL DEFAULT true,
  max_uses INTEGER CHECK (max_uses IS NULL OR max_uses >= 1),
  current_uses INTEGER NOT NULL DEFAULT 0 CHECK (current_uses >= 0),
  CHECK (max_uses IS NULL OR current_uses <= max_uses),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (normalized_code)
);

CREATE INDEX IF NOT EXISTS idx_offer_coupons_offer_id ON public.offer_coupons (offer_id);
CREATE INDEX IF NOT EXISTS idx_offer_coupons_active_code
  ON public.offer_coupons (normalized_code)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_offer_coupons_updated_at ON public.offer_coupons;
CREATE TRIGGER trg_offer_coupons_updated_at
  BEFORE UPDATE ON public.offer_coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Atomic Redemptions Ledger (prevents duplicate booking/customer redemptions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE RESTRICT,
  coupon_id UUID REFERENCES public.offer_coupons(id) ON DELETE SET NULL,
  coupon_code TEXT,
  booking_reference TEXT NOT NULL CHECK (char_length(trim(booking_reference)) >= 4),
  idempotency_key TEXT UNIQUE,
  customer_identifier TEXT NOT NULL CHECK (char_length(trim(customer_identifier)) >= 3),
  customer_email TEXT,
  package_id TEXT NOT NULL,
  travel_date DATE NOT NULL,
  adults INTEGER NOT NULL CHECK (adults >= 1),
  children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
  original_amount_aed NUMERIC(10, 2) NOT NULL CHECK (original_amount_aed >= 0),
  discount_amount_aed NUMERIC(10, 2) NOT NULL CHECK (discount_amount_aed >= 0),
  final_amount_aed NUMERIC(10, 2) NOT NULL CHECK (final_amount_aed >= 0),
  status TEXT NOT NULL DEFAULT 'applied'
    CHECK (status IN ('applied', 'reversed', 'cancelled')),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_offer_booking_ref UNIQUE (offer_id, booking_reference)
);

CREATE INDEX IF NOT EXISTS idx_offer_redemptions_offer_customer
  ON public.offer_redemptions (offer_id, customer_identifier, status);

CREATE INDEX IF NOT EXISTS idx_offer_redemptions_redeemed_at
  ON public.offer_redemptions (redeemed_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Offer Analytics Events (impressions, clicks, eligibility checks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_analytics_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('impression', 'click', 'eligibility_check', 'checkout_apply')),
  position TEXT,
  package_id TEXT,
  session_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offer_analytics_offer_event
  ON public.offer_analytics_events (offer_id, event_type, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. Summary Analytics View for Admin Dashboard
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.offer_analytics_summary AS
SELECT
  o.id AS offer_id,
  o.title,
  o.status,
  o.current_uses,
  o.max_total_uses,
  COALESCE(ev.impressions, 0) AS impressions,
  COALESCE(ev.clicks, 0) AS clicks,
  COALESCE(ev.eligibility_checks, 0) AS eligibility_checks,
  COALESCE(rd.redemption_count, 0) AS redemption_count,
  COALESCE(rd.total_discount_aed, 0)::NUMERIC(12, 2) AS total_discount_aed,
  COALESCE(rd.total_revenue_aed, 0)::NUMERIC(12, 2) AS total_revenue_aed
FROM public.offers o
LEFT JOIN (
  SELECT
    offer_id,
    COUNT(*) FILTER (WHERE event_type = 'impression') AS impressions,
    COUNT(*) FILTER (WHERE event_type = 'click') AS clicks,
    COUNT(*) FILTER (WHERE event_type = 'eligibility_check') AS eligibility_checks
  FROM public.offer_analytics_events
  GROUP BY offer_id
) ev ON ev.offer_id = o.id
LEFT JOIN (
  SELECT
    offer_id,
    COUNT(*) FILTER (WHERE status = 'applied') AS redemption_count,
    COALESCE(SUM(discount_amount_aed) FILTER (WHERE status = 'applied'), 0) AS total_discount_aed,
    COALESCE(SUM(final_amount_aed) FILTER (WHERE status = 'applied'), 0) AS total_revenue_aed
  FROM public.offer_redemptions
  GROUP BY offer_id
) rd ON rd.offer_id = o.id;
