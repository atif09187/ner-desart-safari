-- ============================================================================
-- Migration: 202612180005_contact_inquiries_and_reviews.sql
-- Purpose:   1. Upgrade support_inquiries with unique inquiry_reference,
--               duplicate submission prevention (client_request_id, submitted_hash),
--               and 'new' / 'read' / 'in_progress' / 'resolved' statuses.
--            2. Upgrade admin_notifications to allow 'review' alerts and store
--               complete inquiry details cleanly.
--            3. Create public.customer_reviews with moderation status
--               ('pending', 'approved', 'rejected'), strict source separation
--               ('company' vs 'google'), compact featured flag, original
--               submitted_at date preservation, RLS, Realtime & notifications.
-- Idempotent & non-destructive: preserves all existing rows.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Upgrade support_inquiries for Reference IDs, Deduplication & Read Status
-- ----------------------------------------------------------------------------
ALTER TABLE public.support_inquiries
  ADD COLUMN IF NOT EXISTS inquiry_reference text NULL,
  ADD COLUMN IF NOT EXISTS submitted_hash text NULL,
  ADD COLUMN IF NOT EXISTS client_request_id text NULL;

UPDATE public.support_inquiries
SET inquiry_reference =
  'INQ-' ||
  to_char(created_at AT TIME ZONE 'Asia/Dubai', 'YYMMDD') || '-' ||
  upper(substring(replace(id::text, '-', ''), 1, 6))
WHERE inquiry_reference IS NULL OR trim(inquiry_reference) = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_support_inquiries_reference
  ON public.support_inquiries (inquiry_reference)
  WHERE inquiry_reference IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_support_inquiries_client_request
  ON public.support_inquiries (client_request_id)
  WHERE client_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_support_inquiries_submitted_hash
  ON public.support_inquiries (submitted_hash, created_at DESC)
  WHERE submitted_hash IS NOT NULL;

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
      AND rel.relname = 'support_inquiries'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.support_inquiries DROP CONSTRAINT %I', v_conname);
  END LOOP;

  ALTER TABLE public.support_inquiries
    ADD CONSTRAINT support_inquiries_status_check
    CHECK (status IN ('new', 'read', 'in_progress', 'resolved'));
END $$;

-- ----------------------------------------------------------------------------
-- 2. Upgrade admin_notifications for Review Alerts & Complete Inquiry Copy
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
      AND rel.relname = 'admin_notifications'
      AND con.contype = 'c'
      AND (
        pg_get_constraintdef(con.oid) ILIKE '%type%'
        OR pg_get_constraintdef(con.oid) ILIKE '%message%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.admin_notifications DROP CONSTRAINT %I', v_conname);
  END LOOP;

  ALTER TABLE public.admin_notifications
    ADD CONSTRAINT admin_notifications_type_check
    CHECK (type IN ('booking', 'support', 'coupon', 'review', 'system'));

  ALTER TABLE public.admin_notifications
    ADD CONSTRAINT admin_notifications_message_check
    CHECK (char_length(trim(message)) BETWEEN 2 AND 2000);
END $$;

CREATE OR REPLACE FUNCTION public.notify_admin_on_support_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref text := COALESCE(
    NULLIF(trim(NEW.inquiry_reference), ''),
    'INQ-' || to_char(NEW.created_at AT TIME ZONE 'Asia/Dubai', 'YYMMDD') || '-' || upper(substring(replace(NEW.id::text, '-', ''), 1, 6))
  );
  v_email text := COALESCE(NULLIF(trim(NEW.customer_email), ''), 'No email provided');
  v_ts text := to_char(NEW.created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') || ' GST';
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, related_id)
  VALUES (
    'support',
    left(v_ref || ' · ' || NEW.customer_name || ' (' || v_email || ')', 160),
    left('[' || v_ref || '] ' || NEW.customer_name || ' <' || v_email || '> · ' || v_ts || E'\n' || NEW.message, 1950),
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_support ON public.support_inquiries;
CREATE TRIGGER trg_notify_admin_support
  AFTER INSERT ON public.support_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_support_insert();

-- ----------------------------------------------------------------------------
-- 3. Customer Reviews Table (Moderation, Company vs Google Separation, Dates)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 2 AND 120),
  customer_location text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'company' CHECK (source IN ('company', 'google')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_featured boolean NOT NULL DEFAULT false,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL CHECK (char_length(trim(review_text)) BETWEEN 10 AND 1200),
  booking_reference text NULL,
  package_id text NULL,
  package_name text NULL,
  travel_date text NULL,
  traveler_type text NULL,
  photo_url text NULL,
  is_verified_booking boolean NOT NULL DEFAULT false,
  imported_by_admin boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  client_request_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_reviews_public_featured
  ON public.customer_reviews (status, is_featured DESC, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_reviews_source_status
  ON public.customer_reviews (source, status, submitted_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_reviews_client_request
  ON public.customer_reviews (client_request_id)
  WHERE client_request_id IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_customer_reviews_updated_at ON public.customer_reviews;
    CREATE TRIGGER trg_customer_reviews_updated_at
      BEFORE UPDATE ON public.customer_reviews
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  ELSIF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_row_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_customer_reviews_updated_at ON public.customer_reviews;
    CREATE TRIGGER trg_customer_reviews_updated_at
      BEFORE UPDATE ON public.customer_reviews
      FOR EACH ROW EXECUTE FUNCTION public.set_row_updated_at();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.notify_admin_on_review_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    INSERT INTO public.admin_notifications (type, title, message, related_id)
    VALUES (
      'review',
      left('New review pending approval · ' || NEW.customer_name || ' (' || NEW.rating::text || '/5)', 160),
      left('Source: ' || upper(NEW.source) || ' | ' || NEW.review_text, 400),
      NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_customer_review ON public.customer_reviews;
CREATE TRIGGER trg_notify_admin_customer_review
  AFTER INSERT ON public.customer_reviews
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_review_insert();

ALTER TABLE public.customer_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS customer_reviews_public_read ON public.customer_reviews;
CREATE POLICY customer_reviews_public_read
  ON public.customer_reviews FOR SELECT
  TO anon, authenticated
  USING (status = 'approved' OR public.is_offer_admin());

DROP POLICY IF EXISTS customer_reviews_editor_write ON public.customer_reviews;
CREATE POLICY customer_reviews_editor_write
  ON public.customer_reviews FOR ALL
  TO authenticated
  USING (public.is_offer_editor())
  WITH CHECK (public.is_offer_editor());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_reviews;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
