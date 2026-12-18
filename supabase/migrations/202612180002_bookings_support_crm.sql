-- ============================================================================
-- Migration: 202612180002_bookings_support_crm.sql
-- Purpose:   Production bookings ledger, customer records view, support/contact
--            inquiries CRM, order/payment tracking, strict RLS policies, and
--            Supabase Realtime synchronization for Admin Panel.
-- Idempotent & non-destructive: preserves all existing tables and rows.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Production Bookings & Orders Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference text NOT NULL UNIQUE CHECK (char_length(trim(booking_reference)) BETWEEN 4 AND 40),
  package_id text NOT NULL,
  package_name text NOT NULL,
  travel_date date NOT NULL,
  preferred_time text NOT NULL DEFAULT '1:30 PM – 2:30 PM',
  adults integer NOT NULL DEFAULT 1 CHECK (adults >= 1 AND adults <= 100),
  small_children integer NOT NULL DEFAULT 0 CHECK (small_children >= 0 AND small_children <= 50),
  older_children integer NOT NULL DEFAULT 0 CHECK (older_children >= 0 AND older_children <= 50),
  private_vehicle boolean NOT NULL DEFAULT false,
  vehicles_count integer NOT NULL DEFAULT 1 CHECK (vehicles_count >= 1 AND vehicles_count <= 30),
  selected_addons jsonb NOT NULL DEFAULT '[]'::jsonb,
  pickup_location text NOT NULL CHECK (char_length(trim(pickup_location)) >= 2),
  pickup_details text NOT NULL DEFAULT '',
  special_requests text NOT NULL DEFAULT '',
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  customer_phone text NOT NULL CHECK (char_length(trim(customer_phone)) >= 6),
  customer_email text NOT NULL DEFAULT '',
  original_amount_aed numeric(10, 2) NOT NULL CHECK (original_amount_aed >= 0),
  package_discount_aed numeric(10, 2) NOT NULL DEFAULT 0 CHECK (package_discount_aed >= 0),
  promo_discount_aed numeric(10, 2) NOT NULL DEFAULT 0 CHECK (promo_discount_aed >= 0),
  final_amount_aed numeric(10, 2) NOT NULL CHECK (final_amount_aed >= 0),
  applied_offer_id text NULL,
  applied_offer_title text NULL,
  coupon_code text NULL,
  scratch_claim_id uuid NULL REFERENCES public.scratch_claims(id) ON DELETE SET NULL,
  booking_status text NOT NULL DEFAULT 'pending'
    CHECK (booking_status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'deposit_paid', 'paid', 'refunded')),
  payment_method text NOT NULL DEFAULT 'pay_on_pickup'
    CHECK (payment_method IN ('pay_on_pickup', 'card', 'bank_transfer', 'cash')),
  visitor_key text NULL,
  admin_notes text NOT NULL DEFAULT '',
  whatsapp_dispatched boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_created_at
  ON public.bookings (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_travel_date
  ON public.bookings (travel_date ASC);

CREATE INDEX IF NOT EXISTS idx_bookings_status_payment
  ON public.bookings (booking_status, payment_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_customer_contact
  ON public.bookings (lower(trim(customer_email)), lower(trim(customer_phone)));

-- Reuse set_row_updated_at or set_updated_at depending on prior migrations
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
    CREATE TRIGGER trg_bookings_updated_at
      BEFORE UPDATE ON public.bookings
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  ELSIF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_row_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
    CREATE TRIGGER trg_bookings_updated_at
      BEFORE UPDATE ON public.bookings
      FOR EACH ROW EXECUTE FUNCTION public.set_row_updated_at();
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Customer Support & Contact Inquiries CRM Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL DEFAULT 'support' CHECK (source IN ('support', 'contact')),
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  customer_email text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT 'General Inquiry',
  message text NOT NULL CHECK (char_length(trim(message)) >= 2 AND char_length(message) <= 4000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
  admin_reply text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_inquiries_status_created
  ON public.support_inquiries (status, created_at DESC);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_support_inquiries_updated_at ON public.support_inquiries;
    CREATE TRIGGER trg_support_inquiries_updated_at
      BEFORE UPDATE ON public.support_inquiries
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  ELSIF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_row_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_support_inquiries_updated_at ON public.support_inquiries;
    CREATE TRIGGER trg_support_inquiries_updated_at
      BEFORE UPDATE ON public.support_inquiries
      FOR EACH ROW EXECUTE FUNCTION public.set_row_updated_at();
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. Strict Row-Level Security Policies (No Public PII Exposure)
-- ----------------------------------------------------------------------------
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage bookings" ON public.bookings;
CREATE POLICY "Admins manage bookings"
  ON public.bookings FOR ALL
  TO authenticated
  USING (public.is_offer_admin())
  WITH CHECK (public.is_offer_editor());

DROP POLICY IF EXISTS "Admins manage support inquiries" ON public.support_inquiries;
CREATE POLICY "Admins manage support inquiries"
  ON public.support_inquiries FOR ALL
  TO authenticated
  USING (public.is_offer_admin())
  WITH CHECK (public.is_offer_editor());

-- Note: Public inserts happen strictly through Express server API routes
-- (/api/bookings and /api/support-inquiries) using service_role after strict
-- server-side validation and pricing verification. Anonymous users cannot
-- SELECT, UPDATE, or DELETE any booking or support record.

-- ----------------------------------------------------------------------------
-- 4. Enable Realtime Publication for Live Admin Console Sync
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.support_inquiries;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
