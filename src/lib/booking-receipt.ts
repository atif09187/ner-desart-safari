import type { BookingRecord } from '../types/offers';

export function getConfirmedBooking(data: unknown): BookingRecord | null {
  if (!data || typeof data !== 'object' || !('booking' in data)) return null;
  const b = (data as { booking?: Partial<BookingRecord> }).booking;
  if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !b.id ||
      typeof b.bookingReference !== 'string' || !b.bookingReference ||
      typeof b.finalAmountAed !== 'number' || !Number.isFinite(b.finalAmountAed) || b.finalAmountAed < 0 ||
      typeof b.originalAmountAed !== 'number' || !Number.isFinite(b.originalAmountAed) ||
      typeof b.promoDiscountAed !== 'number' || !Number.isFinite(b.promoDiscountAed) ||
      !Array.isArray(b.selectedAddOns)) return null;
  return b as BookingRecord;
}
