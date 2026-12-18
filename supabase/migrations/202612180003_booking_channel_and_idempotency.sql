-- Add booking channel differentiation (direct booking request vs WhatsApp inquiry)
-- and optional idempotency key to prevent duplicate bookings.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS booking_channel text NOT NULL DEFAULT 'direct_request'
    CHECK (booking_channel IN ('direct_request', 'whatsapp_inquiry')),
  ADD COLUMN IF NOT EXISTS client_request_id text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_client_request_id
  ON public.bookings (client_request_id)
  WHERE client_request_id IS NOT NULL;
