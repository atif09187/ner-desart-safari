import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminActivityLog,
  AdminNotificationRecord,
  AdminTestimonial,
  BookingAddOnItem,
  BookingRecord,
  CustomerSummaryRecord,
  DynamicOffer,
  OfferRedemptionRecord,
  PackageOverrideRecord,
  PaymentRecord,
  PromotionSettings,
  ScratchClaim,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
  SupportConversationRecord,
  SupportInquiryRecord,
} from '../types/offers.ts';
import type { CustomerReview, SiteSettings, SupportMessage } from '../types/site.ts';

export interface SyncConversation extends SupportConversationRecord {
  messages: SupportMessage[];
}

export interface SyncStoreState {
  offers: DynamicOffer[];
  redemptions: OfferRedemptionRecord[];
  analyticsEvents: unknown[];
  promotionSettings: PromotionSettings;
  visitorTimers: unknown[];
  testimonials: AdminTestimonial[];
  reviews: CustomerReview[];
  scratchSettings: ScratchSettings;
  scratchRewards: ScratchReward[];
  scratchClaims: ScratchClaim[];
  scratchRedemptions: ScratchRedemptionRecord[];
  bookings: BookingRecord[];
  supportInquiries: SupportInquiryRecord[];
  packageOverrides: PackageOverrideRecord[];
  siteSettings: Partial<SiteSettings>;
  notifications: AdminNotificationRecord[];
  paymentRecords: PaymentRecord[];
  galleryItems: Array<Record<string, unknown> & { id: string }>;
  activityLogs: AdminActivityLog[];
  supportConversations: SyncConversation[];
}

export class SupabasePersistenceError extends Error {
  statusCode: number;
  constructor(message = 'Unable to save changes to the database. Please try again.') {
    super(message);
    this.name = 'SupabasePersistenceError';
    this.statusCode = 503;
  }
}

export function sanitizeRowId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 120) || 'doc_invalid';
}

function stableJson(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function safeIsoOrNull(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function stripDataUrl(val?: string | null): string | null {
  if (!val || typeof val !== 'string') return null;
  return val.trim().startsWith('data:') ? null : val.trim();
}

// ----------------------------------------------------------------------------
// Row Mappers: Domain <-> PostgreSQL snake_case
// ----------------------------------------------------------------------------
export function mapOfferToRow(o: DynamicOffer): Record<string, unknown> {
  return {
    id: sanitizeRowId(o.id),
    slug: o.slug || o.id,
    title: o.title,
    status: o.status || 'active',
    is_active: Boolean(o.isActive),
    coupon_code: o.couponCode || null,
    package_id: o.packageId || 'all',
    priority: Number(o.priority) || 100,
    auto_apply: Boolean(o.autoApply),
    stackable: Boolean(o.stackable),
    discount_type: o.discountType || 'percentage',
    discount_value: Number(o.discountValue) || 0,
    max_total_uses: o.maxTotalUses ?? null,
    current_uses: Number(o.currentUses) || 0,
    start_at: safeIsoOrNull(o.startAt),
    end_at: safeIsoOrNull(o.endAt),
    data: o,
    created_at: safeIsoOrNull(o.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(o.updatedAt) || new Date().toISOString(),
  };
}

export function mapCustomerToRow(c: CustomerSummaryRecord): Record<string, unknown> {
  return {
    customer_key: sanitizeRowId(c.key),
    customer_name: c.customerName || '',
    customer_phone: c.customerPhone || '',
    customer_email: c.customerEmail || '',
    bookings_count: Number(c.bookingsCount) || 0,
    confirmed_bookings_count: Number(c.confirmedBookingsCount) || 0,
    total_spent_aed: Number(c.totalSpentAed) || 0,
    total_saved_aed: Number(c.totalSavedAed) || 0,
    last_tour_date: c.lastTourDate || '',
    last_booked_at: safeIsoOrNull(c.lastBookedAt),
    booking_references: Array.isArray(c.bookingReferences) ? c.bookingReferences : [],
    updated_at: new Date().toISOString(),
  };
}

export function mapBookingToRow(
  b: BookingRecord,
  customerKey?: string | null
): Record<string, unknown> {
  return {
    id: sanitizeRowId(b.id),
    booking_reference: b.bookingReference,
    customer_key: customerKey ? sanitizeRowId(customerKey) : null,
    package_id: b.packageId,
    package_name: b.packageName,
    travel_date: b.travelDate,
    preferred_time: b.preferredTime || '',
    adults: Number(b.adults) || 1,
    small_children: Number(b.smallChildren) || 0,
    older_children: Number(b.olderChildren) || 0,
    private_vehicle: Boolean(b.privateVehicle),
    vehicles_count: Math.max(1, Number(b.vehiclesCount) || 1),
    selected_add_ons: Array.isArray(b.selectedAddOns) ? b.selectedAddOns : [],
    pickup_location: b.pickupLocation || '',
    pickup_details: b.pickupDetails || '',
    special_requests: b.specialRequests || '',
    customer_name: b.customerName,
    customer_phone: b.customerPhone || '',
    customer_email: b.customerEmail || '',
    original_amount_aed: Number(b.originalAmountAed) || 0,
    package_discount_aed: Number(b.packageDiscountAed) || 0,
    promo_discount_aed: Number(b.promoDiscountAed) || 0,
    final_amount_aed: Number(b.finalAmountAed) || 0,
    applied_offer_id: b.appliedOfferId || null,
    applied_offer_title: b.appliedOfferTitle || null,
    coupon_code: b.couponCode || null,
    scratch_claim_id: b.scratchClaimId || null,
    booking_status: b.bookingStatus || 'pending',
    payment_status: b.paymentStatus || 'unpaid',
    payment_method: b.paymentMethod || 'pay_on_pickup',
    booking_channel: b.bookingChannel || 'direct_request',
    client_request_id: b.clientRequestId || null,
    visitor_key: b.visitorKey || null,
    admin_notes: b.adminNotes || '',
    whatsapp_dispatched: Boolean(b.whatsappDispatched),
    created_at: safeIsoOrNull(b.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(b.updatedAt) || safeIsoOrNull(b.createdAt) || new Date().toISOString(),
  };
}

export function mapPaymentToRow(p: PaymentRecord): Record<string, unknown> {
  return {
    id: sanitizeRowId(p.id),
    booking_id: p.bookingId ? sanitizeRowId(p.bookingId) : null,
    booking_reference: p.bookingReference,
    customer_name: p.customerName,
    customer_email: p.customerEmail || '',
    amount_aed: Number(p.amountAed) || 0,
    discount_aed: Number(p.discountAed) || 0,
    payment_method: p.paymentMethod || 'pay_on_pickup',
    payment_status: p.paymentStatus || 'unpaid',
    recorded_by: p.recordedBy || 'server',
    notes: p.notes || '',
    paid_at: safeIsoOrNull(p.paidAt),
    created_at: safeIsoOrNull(p.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(p.updatedAt) || safeIsoOrNull(p.createdAt) || new Date().toISOString(),
  };
}

export function mapReviewToRows(
  r: CustomerReview & { clientRequestId?: string }
): {
  publicRow: Record<string, unknown>;
  verificationRow: Record<string, unknown> | null;
} {
  const id = sanitizeRowId(r.id);
  const publicRow: Record<string, unknown> = {
    id,
    customer_name: r.customerName,
    customer_location: r.customerLocation || null,
    source: r.source === 'google' ? 'google' : 'company',
    status: r.status || 'pending',
    is_featured: Boolean(r.isFeatured),
    rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
    review_text: r.reviewText,
    package_id: r.packageId || null,
    package_name: r.packageName || null,
    travel_date: r.travelDate || null,
    traveler_type: r.travelerType || null,
    photo_url: stripDataUrl(r.photoUrl),
    is_verified_booking: Boolean(r.isVerifiedBooking),
    imported_by_admin: Boolean(r.importedByAdmin),
    submitted_at: safeIsoOrNull(r.submittedAt) || safeIsoOrNull(r.createdAt) || new Date().toISOString(),
    created_at: safeIsoOrNull(r.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(r.updatedAt) || safeIsoOrNull(r.createdAt) || new Date().toISOString(),
  };
  const verificationRow =
    r.bookingReference || r.clientRequestId
      ? {
          review_id: id,
          booking_reference: r.bookingReference || null,
          client_request_id: r.clientRequestId || null,
          updated_at: safeIsoOrNull(r.updatedAt) || safeIsoOrNull(r.createdAt) || new Date().toISOString(),
        }
      : null;
  return { publicRow, verificationRow };
}

export function mapConversationHeaderToRow(c: SupportConversationRecord): Record<string, unknown> {
  return {
    id: sanitizeRowId(c.id),
    owner_uid: c.ownerUid || null,
    visitor_key: c.visitorKey || '',
    customer_name: c.customerName || 'Guest',
    customer_email: c.customerEmail || '',
    customer_whatsapp: c.customerWhatsapp || '',
    topic: c.topic || 'Support',
    status: c.status || 'open',
    last_message_text: c.lastMessageText || '',
    last_sender: c.lastSender === 'agent' ? 'agent' : 'customer',
    unread_by_admin: Boolean(c.unreadByAdmin),
    unread_count: Math.max(0, Number(c.unreadCount) || 0),
    ack_sent: Boolean(c.ackSent),
    customer_typing_at: safeIsoOrNull(c.customerTypingAt),
    agent_typing_at: safeIsoOrNull(c.agentTypingAt),
    customer_last_seen_at: safeIsoOrNull(c.customerLastSeenAt),
    admin_last_seen_at: safeIsoOrNull(c.adminLastSeenAt),
    created_at: safeIsoOrNull(c.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(c.updatedAt) || new Date().toISOString(),
  };
}

export function mapMessageToRow(conversationId: string, m: SupportMessage): Record<string, unknown> {
  return {
    id: sanitizeRowId(m.id),
    conversation_id: sanitizeRowId(conversationId),
    sender: m.sender === 'agent' ? 'agent' : 'customer',
    text: m.text,
    status: m.status || 'delivered',
    delivered_at: safeIsoOrNull(m.deliveredAt),
    seen_at: safeIsoOrNull(m.seenAt),
    is_auto_ack: Boolean(m.isAutoAck),
    created_at: safeIsoOrNull(m.timestamp) || new Date().toISOString(),
  };
}

export function mapGalleryToRow(g: Record<string, unknown> & { id: string }): Record<string, unknown> | null {
  const safeSrc = stripDataUrl(typeof g.src === 'string' ? g.src : '');
  if (!safeSrc) return null;
  return {
    id: sanitizeRowId(g.id),
    src: safeSrc,
    alt: String(g.alt || ''),
    caption: String(g.caption || g.title || ''),
    title: String(g.title || g.caption || ''),
    category: String(g.category || 'landscapes'),
    aspect: String(g.aspect || 'landscape'),
    fallback_gradient: String(
      g.fallbackGradient || 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)'
    ),
    sort_order: Number(g.sortOrder) || 100,
    is_published: g.isPublished !== false,
    created_at: safeIsoOrNull(typeof g.createdAt === 'string' ? g.createdAt : null) || new Date().toISOString(),
    updated_at: safeIsoOrNull(typeof g.updatedAt === 'string' ? g.updatedAt : null) || new Date().toISOString(),
  };
}

// ----------------------------------------------------------------------------
// Diff Operation Builder (ordered for foreign-key safety)
// ----------------------------------------------------------------------------
export interface SupabaseSyncOp {
  table: string;
  pkColumn: string;
  upserts: Array<Record<string, unknown>>;
  deletes: string[];
}

function diffTableRows(
  table: string,
  pkColumn: string,
  prevRows: Array<Record<string, unknown>>,
  nextRows: Array<Record<string, unknown>>
): SupabaseSyncOp | null {
  const prevMap = new Map<string, string>();
  for (const row of prevRows) {
    prevMap.set(String(row[pkColumn]), stableJson(row));
  }
  const upserts: Array<Record<string, unknown>> = [];
  const nextKeys = new Set<string>();
  for (const row of nextRows) {
    const key = String(row[pkColumn]);
    nextKeys.add(key);
    if (prevMap.get(key) !== stableJson(row)) {
      upserts.push(row);
    }
  }
  const deletes: string[] = [];
  for (const prevKey of prevMap.keys()) {
    if (!nextKeys.has(prevKey)) {
      deletes.push(prevKey);
    }
  }
  if (upserts.length === 0 && deletes.length === 0) return null;
  return { table, pkColumn, upserts, deletes };
}

export function computeStoreSupabaseDiff(
  prev: SyncStoreState,
  next: SyncStoreState,
  deriveCustomers: (bookings: BookingRecord[]) => CustomerSummaryRecord[]
): SupabaseSyncOp[] {
  const ops: SupabaseSyncOp[] = [];
  const push = (op: SupabaseSyncOp | null) => {
    if (op) ops.push(op);
  };

  // Singletons
  if (stableJson(prev.siteSettings) !== stableJson(next.siteSettings)) {
    ops.push({
      table: 'site_settings',
      pkColumn: 'id',
      upserts: [{ id: 'default', data: next.siteSettings || {}, updated_at: new Date().toISOString() }],
      deletes: [],
    });
  }
  if (stableJson(prev.promotionSettings) !== stableJson(next.promotionSettings)) {
    ops.push({
      table: 'promotion_settings',
      pkColumn: 'id',
      upserts: [{
        id: 'default',
        promo_section_enabled: next.promotionSettings.promoSectionEnabled !== false,
        featured_offer_id: next.promotionSettings.featuredOfferId ?? null,
        updated_at: safeIsoOrNull(next.promotionSettings.updatedAt) || new Date().toISOString(),
      }],
      deletes: [],
    });
  }
  if (stableJson(prev.scratchSettings) !== stableJson(next.scratchSettings)) {
    ops.push({
      table: 'scratch_settings',
      pkColumn: 'id',
      upserts: [{
        id: 'default',
        is_enabled: next.scratchSettings.isEnabled !== false,
        popup_delay_seconds: next.scratchSettings.popupDelaySeconds,
        expiry_minutes: next.scratchSettings.expiryMinutes,
        daily_scratch_limit: next.scratchSettings.dailyScratchLimit,
        sound_enabled: next.scratchSettings.soundEnabled !== false,
        updated_at: safeIsoOrNull(next.scratchSettings.updatedAt) || new Date().toISOString(),
      }],
      deletes: [],
    });
  }

  // Parent tables first (FK safe)
  push(
    diffTableRows(
      'packages',
      'id',
      prev.packageOverrides.map((p) => ({
        id: sanitizeRowId(p.id),
        adult_price: Number(p.adultPrice) || 100,
        selling_price: p.sellingPrice ?? null,
        private_vehicle_price: p.privateVehiclePrice ?? null,
        availability: p.availability || 'Daily',
        featured: Boolean(p.featured),
        is_published: p.isPublished !== false,
        sort_order: Number(p.sortOrder) || 100,
        data: p,
        updated_at: safeIsoOrNull(p.updatedAt) || new Date().toISOString(),
      })),
      next.packageOverrides.map((p) => ({
        id: sanitizeRowId(p.id),
        adult_price: Number(p.adultPrice) || 100,
        selling_price: p.sellingPrice ?? null,
        private_vehicle_price: p.privateVehiclePrice ?? null,
        availability: p.availability || 'Daily',
        featured: Boolean(p.featured),
        is_published: p.isPublished !== false,
        sort_order: Number(p.sortOrder) || 100,
        data: p,
        updated_at: safeIsoOrNull(p.updatedAt) || new Date().toISOString(),
      }))
    )
  );

  push(
    diffTableRows(
      'gallery',
      'id',
      prev.galleryItems.map(mapGalleryToRow).filter(Boolean) as Array<Record<string, unknown>>,
      next.galleryItems.map(mapGalleryToRow).filter(Boolean) as Array<Record<string, unknown>>
    )
  );

  push(
    diffTableRows(
      'testimonials',
      'id',
      prev.testimonials.map((t) => ({
        id: sanitizeRowId(t.id),
        customer_name: t.customerName,
        customer_location: t.customerLocation || '',
        package_id: t.packageId || null,
        package_name: t.packageName || '',
        travel_date: t.travelDate || null,
        rating: Number(t.rating) || 5,
        quote: t.quote,
        sort_order: Number(t.sortOrder) || 100,
        is_published: t.isPublished !== false,
        created_at: safeIsoOrNull(t.createdAt) || new Date().toISOString(),
        updated_at: safeIsoOrNull(t.updatedAt) || new Date().toISOString(),
      })),
      next.testimonials.map((t) => ({
        id: sanitizeRowId(t.id),
        customer_name: t.customerName,
        customer_location: t.customerLocation || '',
        package_id: t.packageId || null,
        package_name: t.packageName || '',
        travel_date: t.travelDate || null,
        rating: Number(t.rating) || 5,
        quote: t.quote,
        sort_order: Number(t.sortOrder) || 100,
        is_published: t.isPublished !== false,
        created_at: safeIsoOrNull(t.createdAt) || new Date().toISOString(),
        updated_at: safeIsoOrNull(t.updatedAt) || new Date().toISOString(),
      }))
    )
  );

  push(diffTableRows('offers', 'id', prev.offers.map(mapOfferToRow), next.offers.map(mapOfferToRow)));

  push(
    diffTableRows(
      'offer_redemptions',
      'id',
      prev.redemptions.map((r) => ({
        id: sanitizeRowId(r.id),
        offer_id: r.offerId ? sanitizeRowId(r.offerId) : null,
        offer_title: r.offerTitle || null,
        coupon_code: r.couponCode || null,
        booking_reference: r.bookingReference,
        customer_identifier: r.customerIdentifier,
        customer_email: r.customerEmail || null,
        package_id: r.packageId,
        travel_date: r.travelDate,
        adults: Number(r.adults) || 1,
        children: Number(r.children) || 0,
        original_amount_aed: Number(r.originalAmountAed) || 0,
        discount_amount_aed: Number(r.discountAmountAed) || 0,
        final_amount_aed: Number(r.finalAmountAed) || 0,
        status: r.status || 'applied',
        redeemed_at: safeIsoOrNull(r.redeemedAt) || new Date().toISOString(),
      })),
      next.redemptions.map((r) => ({
        id: sanitizeRowId(r.id),
        offer_id: r.offerId ? sanitizeRowId(r.offerId) : null,
        offer_title: r.offerTitle || null,
        coupon_code: r.couponCode || null,
        booking_reference: r.bookingReference,
        customer_identifier: r.customerIdentifier,
        customer_email: r.customerEmail || null,
        package_id: r.packageId,
        travel_date: r.travelDate,
        adults: Number(r.adults) || 1,
        children: Number(r.children) || 0,
        original_amount_aed: Number(r.originalAmountAed) || 0,
        discount_amount_aed: Number(r.discountAmountAed) || 0,
        final_amount_aed: Number(r.finalAmountAed) || 0,
        status: r.status || 'applied',
        redeemed_at: safeIsoOrNull(r.redeemedAt) || new Date().toISOString(),
      }))
    )
  );

  const mapScratchReward = (r: ScratchReward) => ({
    id: sanitizeRowId(r.id),
    title: r.title,
    badge: r.badge || '',
    coupon_code: r.couponCode,
    discount_aed: Number(r.discountAed) || 0,
    weight: Number(r.weight) || 10,
    eligible_package_ids: Array.isArray(r.eligiblePackageIds) ? r.eligiblePackageIds : [],
    is_active: r.isActive !== false,
    max_total_uses: r.maxTotalUses ?? null,
    current_uses: Number(r.currentUses) || 0,
    sort_order: Number(r.sortOrder) || 100,
    created_at: safeIsoOrNull(r.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(r.updatedAt) || new Date().toISOString(),
  });
  push(diffTableRows('scratch_rewards', 'id', prev.scratchRewards.map(mapScratchReward), next.scratchRewards.map(mapScratchReward)));

  const mapScratchClaim = (c: ScratchClaim) => ({
    id: sanitizeRowId(c.id),
    visitor_key: c.visitorKey,
    reward_id: c.rewardId ? sanitizeRowId(c.rewardId) : null,
    title: c.title,
    badge: c.badge || '',
    base_coupon_code: c.baseCouponCode,
    unique_code: c.uniqueCode,
    discount_aed: Number(c.discountAed) || 0,
    eligible_package_ids: Array.isArray(c.eligiblePackageIds) ? c.eligiblePackageIds : [],
    dubai_date: c.dubaiDate,
    revealed_at: safeIsoOrNull(c.revealedAt) || new Date().toISOString(),
    expires_at: safeIsoOrNull(c.expiresAt) || new Date().toISOString(),
    status: c.status || 'active',
    booking_reference: c.bookingReference || null,
    redeemed_at: safeIsoOrNull(c.redeemedAt),
  });
  push(diffTableRows('scratch_claims', 'id', prev.scratchClaims.map(mapScratchClaim), next.scratchClaims.map(mapScratchClaim)));

  const mapScratchRedemption = (r: ScratchRedemptionRecord) => ({
    id: sanitizeRowId(r.id),
    claim_id: r.claimId ? sanitizeRowId(r.claimId) : null,
    reward_id: r.rewardId ? sanitizeRowId(r.rewardId) : null,
    reward_title: r.rewardTitle || null,
    coupon_code: r.couponCode,
    booking_reference: r.bookingReference,
    customer_identifier: r.customerIdentifier,
    customer_email: r.customerEmail || null,
    package_id: r.packageId,
    travel_date: r.travelDate,
    adults: Number(r.adults) || 1,
    children: Number(r.children) || 0,
    original_amount_aed: Number(r.originalAmountAed) || 0,
    discount_amount_aed: Number(r.discountAmountAed) || 0,
    final_amount_aed: Number(r.finalAmountAed) || 0,
    status: r.status || 'applied',
    redeemed_at: safeIsoOrNull(r.redeemedAt) || new Date().toISOString(),
  });
  push(
    diffTableRows(
      'scratch_redemptions',
      'id',
      prev.scratchRedemptions.map(mapScratchRedemption),
      next.scratchRedemptions.map(mapScratchRedemption)
    )
  );

  // Customers BEFORE bookings (FK)
  const prevCustomers = deriveCustomers(prev.bookings);
  const nextCustomers = deriveCustomers(next.bookings);
  const refToCustomerKey = (list: CustomerSummaryRecord[]) => {
    const map = new Map<string, string>();
    for (const c of list) {
      for (const ref of c.bookingReferences) map.set(ref, c.key);
    }
    return map;
  };
  const prevRefMap = refToCustomerKey(prevCustomers);
  const nextRefMap = refToCustomerKey(nextCustomers);
  push(diffTableRows('customers', 'customer_key', prevCustomers.map(mapCustomerToRow), nextCustomers.map(mapCustomerToRow)));
  push(
    diffTableRows(
      'bookings',
      'id',
      prev.bookings.map((b) => mapBookingToRow(b, prevRefMap.get(b.bookingReference))),
      next.bookings.map((b) => mapBookingToRow(b, nextRefMap.get(b.bookingReference)))
    )
  );
  push(diffTableRows('payment_records', 'id', prev.paymentRecords.map(mapPaymentToRow), next.paymentRecords.map(mapPaymentToRow)));

  const mapInquiry = (i: SupportInquiryRecord) => ({
    id: sanitizeRowId(i.id),
    inquiry_reference: i.inquiryReference || null,
    source: i.source === 'contact' ? 'contact' : 'support',
    customer_name: i.customerName,
    customer_email: i.customerEmail || '',
    customer_phone: i.customerPhone || '',
    topic: i.topic || 'General Inquiry',
    message: i.message,
    status: i.status || 'new',
    admin_reply: i.adminReply || '',
    created_at: safeIsoOrNull(i.createdAt) || new Date().toISOString(),
    updated_at: safeIsoOrNull(i.updatedAt) || safeIsoOrNull(i.createdAt) || new Date().toISOString(),
  });
  push(diffTableRows('contact_inquiries', 'id', prev.supportInquiries.map(mapInquiry), next.supportInquiries.map(mapInquiry)));

  // Reviews (public fields ONLY) + review_verifications (private fields)
  const prevRevSplit = (prev.reviews as Array<CustomerReview & { clientRequestId?: string }>).map(mapReviewToRows);
  const nextRevSplit = (next.reviews as Array<CustomerReview & { clientRequestId?: string }>).map(mapReviewToRows);
  push(
    diffTableRows(
      'reviews',
      'id',
      prevRevSplit.map((s) => s.publicRow),
      nextRevSplit.map((s) => s.publicRow)
    )
  );
  push(
    diffTableRows(
      'review_verifications',
      'review_id',
      prevRevSplit.map((s) => s.verificationRow).filter(Boolean) as Array<Record<string, unknown>>,
      nextRevSplit.map((s) => s.verificationRow).filter(Boolean) as Array<Record<string, unknown>>
    )
  );

  // Conversations BEFORE messages (FK)
  push(
    diffTableRows(
      'support_conversations',
      'id',
      prev.supportConversations.map(mapConversationHeaderToRow),
      next.supportConversations.map(mapConversationHeaderToRow)
    )
  );
  const flattenMsgs = (convs: SyncConversation[]) =>
    convs.flatMap((c) => (c.messages || []).map((m) => mapMessageToRow(c.id, m)));
  push(diffTableRows('support_messages', 'id', flattenMsgs(prev.supportConversations), flattenMsgs(next.supportConversations)));

  const mapNotification = (n: AdminNotificationRecord) => ({
    id: sanitizeRowId(n.id),
    type: n.type || 'system',
    title: n.title,
    message: n.message,
    related_id: n.relatedId || null,
    is_read: Boolean(n.isRead),
    created_at: safeIsoOrNull(n.createdAt) || new Date().toISOString(),
  });
  push(diffTableRows('notifications', 'id', prev.notifications.map(mapNotification), next.notifications.map(mapNotification)));

  const mapLog = (l: AdminActivityLog) => ({
    id: sanitizeRowId(l.id),
    actor_uid: l.actorUid || '',
    actor_email: l.actorEmail || '',
    action: l.action,
    target_collection: l.targetCollection,
    target_id: l.targetId || null,
    summary: l.summary,
    created_at: safeIsoOrNull(l.createdAt) || new Date().toISOString(),
  });
  push(diffTableRows('admin_activity_logs', 'id', prev.activityLogs.map(mapLog), next.activityLogs.map(mapLog)));

  return ops;
}

export async function commitSupabaseOps(
  client: SupabaseClient,
  ops: SupabaseSyncOp[]
): Promise<void> {
  if (ops.length === 0) return;

  // Phase 1: Upserts in FK parent->child order
  for (const op of ops) {
    if (op.upserts.length === 0) continue;
    const CHUNK = 200;
    for (let i = 0; i < op.upserts.length; i += CHUNK) {
      const slice = op.upserts.slice(i, i + CHUNK);
      const { error } = await client.from(op.table).upsert(slice, { onConflict: op.pkColumn });
      if (error) {
        throw Object.assign(new Error(error.message), { code: error.code || 'supabase_upsert_error' });
      }
    }
  }

  // Phase 2: Deletes in reverse (child->parent) order
  for (let idx = ops.length - 1; idx >= 0; idx -= 1) {
    const op = ops[idx];
    if (op.deletes.length === 0) continue;
    const { error } = await client.from(op.table).delete().in(op.pkColumn, op.deletes);
    if (error) {
      throw Object.assign(new Error(error.message), { code: error.code || 'supabase_delete_error' });
    }
  }
}

export async function hydrateStoreFromSupabase(
  client: SupabaseClient,
  defaults: SyncStoreState
): Promise<SyncStoreState> {
  const selectAll = async (table: string) => {
    const { data, error } = await client.from(table).select('*');
    if (error) {
      throw Object.assign(new Error(`Failed to read ${table}: ${error.message}`), {
        code: error.code || 'supabase_read_error',
      });
    }
    return (data || []) as Array<Record<string, unknown>>;
  };

  const [
    siteSettingsRows,
    promoRows,
    scratchSettingsRows,
    packagesRows,
    galleryRows,
    testimonialRows,
    offerRows,
    redemptionRows,
    scratchRewardRows,
    scratchClaimRows,
    scratchRedemptionRows,
    bookingRows,
    paymentRows,
    inquiryRows,
    reviewRows,
    reviewVerRows,
    convRows,
    msgRows,
    notificationRows,
    activityLogRows,
  ] = await Promise.all([
    selectAll('site_settings'),
    selectAll('promotion_settings'),
    selectAll('scratch_settings'),
    selectAll('packages'),
    selectAll('gallery'),
    selectAll('testimonials'),
    selectAll('offers'),
    selectAll('offer_redemptions'),
    selectAll('scratch_rewards'),
    selectAll('scratch_claims'),
    selectAll('scratch_redemptions'),
    selectAll('bookings'),
    selectAll('payment_records'),
    selectAll('contact_inquiries'),
    selectAll('reviews'),
    selectAll('review_verifications'),
    selectAll('support_conversations'),
    selectAll('support_messages'),
    selectAll('notifications'),
    selectAll('admin_activity_logs'),
  ]);

  const verById = new Map<string, Record<string, unknown>>();
  for (const v of reviewVerRows) {
    verById.set(String(v.review_id), v);
  }

  const msgsByConv = new Map<string, SupportMessage[]>();
  for (const m of msgRows) {
    const convId = String(m.conversation_id);
    const list = msgsByConv.get(convId) || [];
    list.push({
      id: String(m.id),
      conversationId: convId,
      sender: m.sender === 'agent' ? 'agent' : 'customer',
      text: String(m.text || ''),
      timestamp: String(m.created_at || new Date().toISOString()),
      status: (m.status as SupportMessage['status']) || 'delivered',
      deliveredAt: m.delivered_at ? String(m.delivered_at) : undefined,
      seenAt: m.seen_at ? String(m.seen_at) : undefined,
      isAutoAck: Boolean(m.is_auto_ack),
    });
    msgsByConv.set(convId, list);
  }
  for (const list of msgsByConv.values()) {
    list.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  const siteRow = siteSettingsRows.find((r) => r.id === 'default');
  const promoRow = promoRows.find((r) => r.id === 'default');
  const scratchSetRow = scratchSettingsRows.find((r) => r.id === 'default');

  const offers: DynamicOffer[] =
    offerRows.length > 0
      ? offerRows.map((r) => ({
          ...((r.data as DynamicOffer) || ({} as DynamicOffer)),
          id: String(r.id),
          title: String(r.title || ''),
          status: (r.status as DynamicOffer['status']) || 'active',
          isActive: Boolean(r.is_active),
          currentUses: Number(r.current_uses) || 0,
        }))
      : defaults.offers;

  const scratchRewards: ScratchReward[] =
    scratchRewardRows.length > 0
      ? scratchRewardRows.map((r) => ({
          id: String(r.id),
          title: String(r.title || ''),
          badge: String(r.badge || ''),
          couponCode: String(r.coupon_code || ''),
          discountAed: Number(r.discount_aed) || 0,
          weight: Number(r.weight) || 10,
          eligiblePackageIds: Array.isArray(r.eligible_package_ids) ? (r.eligible_package_ids as string[]) : [],
          isActive: r.is_active !== false,
          maxTotalUses: r.max_total_uses !== null && r.max_total_uses !== undefined ? Number(r.max_total_uses) : null,
          currentUses: Number(r.current_uses) || 0,
          sortOrder: Number(r.sort_order) || 100,
          createdAt: r.created_at ? String(r.created_at) : undefined,
          updatedAt: r.updated_at ? String(r.updated_at) : undefined,
        }))
      : defaults.scratchRewards;

  const galleryItems: Array<Record<string, unknown> & { id: string }> =
    galleryRows.length > 0
      ? galleryRows.map((g) => ({
          id: String(g.id),
          src: String(g.src || ''),
          alt: String(g.alt || ''),
          caption: String(g.caption || ''),
          title: String(g.title || g.caption || ''),
          category: String(g.category || 'landscapes'),
          aspect: String(g.aspect || 'landscape'),
          fallbackGradient: String(g.fallback_gradient || ''),
          sortOrder: Number(g.sort_order) || 100,
          isPublished: g.is_published !== false,
          createdAt: g.created_at ? String(g.created_at) : undefined,
          updatedAt: g.updated_at ? String(g.updated_at) : undefined,
        }))
      : defaults.galleryItems;

  return {
    offers,
    redemptions: redemptionRows.map((r) => ({
      id: String(r.id),
      offerId: String(r.offer_id || ''),
      offerTitle: r.offer_title ? String(r.offer_title) : undefined,
      couponCode: r.coupon_code ? String(r.coupon_code) : null,
      bookingReference: String(r.booking_reference || ''),
      customerIdentifier: String(r.customer_identifier || ''),
      customerEmail: r.customer_email ? String(r.customer_email) : null,
      packageId: String(r.package_id || ''),
      travelDate: String(r.travel_date || ''),
      adults: Number(r.adults) || 1,
      children: Number(r.children) || 0,
      originalAmountAed: Number(r.original_amount_aed) || 0,
      discountAmountAed: Number(r.discount_amount_aed) || 0,
      finalAmountAed: Number(r.final_amount_aed) || 0,
      status: (r.status as OfferRedemptionRecord['status']) || 'applied',
      redeemedAt: String(r.redeemed_at || new Date().toISOString()),
    })),
    analyticsEvents: [],
    promotionSettings: promoRow
      ? {
          promoSectionEnabled: promoRow.promo_section_enabled !== false,
          featuredOfferId: promoRow.featured_offer_id ? String(promoRow.featured_offer_id) : null,
          updatedAt: promoRow.updated_at ? String(promoRow.updated_at) : undefined,
        }
      : defaults.promotionSettings,
    visitorTimers: [],
    testimonials: testimonialRows.map((t) => ({
      id: String(t.id),
      customerName: String(t.customer_name || ''),
      customerLocation: String(t.customer_location || ''),
      packageId: t.package_id ? String(t.package_id) : null,
      packageName: String(t.package_name || ''),
      travelDate: t.travel_date ? String(t.travel_date) : null,
      rating: Number(t.rating) || 5,
      quote: String(t.quote || ''),
      sortOrder: Number(t.sort_order) || 100,
      isPublished: t.is_published !== false,
      createdAt: t.created_at ? String(t.created_at) : undefined,
      updatedAt: t.updated_at ? String(t.updated_at) : undefined,
    })) as AdminTestimonial[],
    reviews: reviewRows.map((r) => {
      const priv = verById.get(String(r.id));
      return {
        id: String(r.id),
        customerName: String(r.customer_name || ''),
        customerLocation: r.customer_location ? String(r.customer_location) : undefined,
        source: (r.source as CustomerReview['source']) || 'company',
        status: (r.status as CustomerReview['status']) || 'pending',
        isFeatured: Boolean(r.is_featured),
        rating: Number(r.rating) || 5,
        reviewText: String(r.review_text || ''),
        packageId: r.package_id ? String(r.package_id) : undefined,
        packageName: r.package_name ? String(r.package_name) : undefined,
        travelDate: r.travel_date ? String(r.travel_date) : undefined,
        travelerType: r.traveler_type ? String(r.traveler_type) : undefined,
        photoUrl: r.photo_url ? String(r.photo_url) : undefined,
        isVerifiedBooking: Boolean(r.is_verified_booking),
        importedByAdmin: Boolean(r.imported_by_admin),
        submittedAt: String(r.submitted_at || r.created_at || new Date().toISOString()),
        createdAt: String(r.created_at || new Date().toISOString()),
        updatedAt: r.updated_at ? String(r.updated_at) : undefined,
        ...(priv?.booking_reference ? { bookingReference: String(priv.booking_reference) } : {}),
        ...(priv?.client_request_id ? { clientRequestId: String(priv.client_request_id) } : {}),
      } as CustomerReview;
    }),
    scratchSettings: scratchSetRow
      ? ({
          isEnabled: scratchSetRow.is_enabled !== false,
          popupDelaySeconds: Number(scratchSetRow.popup_delay_seconds ?? 3),
          expiryMinutes: Number(scratchSetRow.expiry_minutes ?? 10),
          dailyScratchLimit: Number(scratchSetRow.daily_scratch_limit ?? 1),
          soundEnabled: scratchSetRow.sound_enabled !== false,
          updatedAt: scratchSetRow.updated_at ? String(scratchSetRow.updated_at) : undefined,
        } as ScratchSettings)
      : defaults.scratchSettings,
    scratchRewards,
    scratchClaims: scratchClaimRows.map((c) => ({
      id: String(c.id),
      visitorKey: String(c.visitor_key || ''),
      rewardId: String(c.reward_id || ''),
      title: String(c.title || ''),
      badge: String(c.badge || ''),
      baseCouponCode: String(c.base_coupon_code || ''),
      uniqueCode: String(c.unique_code || ''),
      discountAed: Number(c.discount_aed) || 0,
      eligiblePackageIds: Array.isArray(c.eligible_package_ids) ? (c.eligible_package_ids as string[]) : [],
      dubaiDate: String(c.dubai_date || ''),
      revealedAt: String(c.revealed_at || new Date().toISOString()),
      expiresAt: String(c.expires_at || new Date().toISOString()),
      status: (c.status as ScratchClaim['status']) || 'active',
      bookingReference: c.booking_reference ? String(c.booking_reference) : null,
      redeemedAt: c.redeemed_at ? String(c.redeemed_at) : null,
    })),
    scratchRedemptions: scratchRedemptionRows.map((r) => ({
      id: String(r.id),
      claimId: r.claim_id ? String(r.claim_id) : null,
      rewardId: String(r.reward_id || ''),
      rewardTitle: r.reward_title ? String(r.reward_title) : undefined,
      couponCode: String(r.coupon_code || ''),
      bookingReference: String(r.booking_reference || ''),
      customerIdentifier: String(r.customer_identifier || ''),
      customerEmail: r.customer_email ? String(r.customer_email) : null,
      packageId: String(r.package_id || ''),
      travelDate: String(r.travel_date || ''),
      adults: Number(r.adults) || 1,
      children: Number(r.children) || 0,
      originalAmountAed: Number(r.original_amount_aed) || 0,
      discountAmountAed: Number(r.discount_amount_aed) || 0,
      finalAmountAed: Number(r.final_amount_aed) || 0,
      status: (r.status as ScratchRedemptionRecord['status']) || 'applied',
      redeemedAt: String(r.redeemed_at || new Date().toISOString()),
    })),
    bookings: bookingRows.map((b) => ({
      id: String(b.id),
      bookingReference: String(b.booking_reference || ''),
      packageId: String(b.package_id || ''),
      packageName: String(b.package_name || ''),
      travelDate: String(b.travel_date || ''),
      preferredTime: String(b.preferred_time || ''),
      adults: Number(b.adults) || 1,
      smallChildren: Number(b.small_children) || 0,
      olderChildren: Number(b.older_children) || 0,
      privateVehicle: Boolean(b.private_vehicle),
      vehiclesCount: Number(b.vehicles_count) || 1,
      selectedAddOns: Array.isArray(b.selected_add_ons) ? (b.selected_add_ons as BookingAddOnItem[]) : [],
      pickupLocation: String(b.pickup_location || ''),
      pickupDetails: String(b.pickup_details || ''),
      specialRequests: String(b.special_requests || ''),
      customerName: String(b.customer_name || ''),
      customerPhone: String(b.customer_phone || ''),
      customerEmail: String(b.customer_email || ''),
      originalAmountAed: Number(b.original_amount_aed) || 0,
      packageDiscountAed: Number(b.package_discount_aed) || 0,
      promoDiscountAed: Number(b.promo_discount_aed) || 0,
      finalAmountAed: Number(b.final_amount_aed) || 0,
      appliedOfferId: b.applied_offer_id ? String(b.applied_offer_id) : null,
      appliedOfferTitle: b.applied_offer_title ? String(b.applied_offer_title) : null,
      couponCode: b.coupon_code ? String(b.coupon_code) : null,
      scratchClaimId: b.scratch_claim_id ? String(b.scratch_claim_id) : null,
      bookingStatus: (b.booking_status as BookingRecord['bookingStatus']) || 'pending',
      paymentStatus: (b.payment_status as BookingRecord['paymentStatus']) || 'unpaid',
      paymentMethod: (b.payment_method as BookingRecord['paymentMethod']) || 'pay_on_pickup',
      bookingChannel: (b.booking_channel as BookingRecord['bookingChannel']) || 'direct_request',
      clientRequestId: b.client_request_id ? String(b.client_request_id) : null,
      visitorKey: b.visitor_key ? String(b.visitor_key) : null,
      adminNotes: String(b.admin_notes || ''),
      whatsappDispatched: Boolean(b.whatsapp_dispatched),
      createdAt: String(b.created_at || new Date().toISOString()),
      updatedAt: b.updated_at ? String(b.updated_at) : undefined,
    })),
    supportInquiries: inquiryRows.map((i) => ({
      id: String(i.id),
      inquiryReference: i.inquiry_reference ? String(i.inquiry_reference) : undefined,
      source: i.source === 'contact' ? 'contact' : 'support',
      customerName: String(i.customer_name || ''),
      customerEmail: String(i.customer_email || ''),
      customerPhone: String(i.customer_phone || ''),
      topic: String(i.topic || 'General Inquiry'),
      message: String(i.message || ''),
      status: (i.status as SupportInquiryRecord['status']) || 'new',
      adminReply: String(i.admin_reply || ''),
      createdAt: String(i.created_at || new Date().toISOString()),
      updatedAt: i.updated_at ? String(i.updated_at) : undefined,
    })),
    packageOverrides: packagesRows.map((p) => ({
      id: String(p.id),
      adultPrice: Number(p.adult_price) || 100,
      sellingPrice: p.selling_price !== null && p.selling_price !== undefined ? Number(p.selling_price) : null,
      privateVehiclePrice:
        p.private_vehicle_price !== null && p.private_vehicle_price !== undefined
          ? Number(p.private_vehicle_price)
          : null,
      availability: (p.availability as PackageOverrideRecord['availability']) || 'Daily',
      featured: Boolean(p.featured),
      isPublished: p.is_published !== false,
      sortOrder: Number(p.sort_order) || 100,
      updatedAt: p.updated_at ? String(p.updated_at) : undefined,
    })),
    siteSettings: siteRow
      ? ((siteRow.data as Partial<SiteSettings>) || defaults.siteSettings)
      : defaults.siteSettings,
    notifications: notificationRows.map((n) => ({
      id: String(n.id),
      type: (n.type as AdminNotificationRecord['type']) || 'system',
      title: String(n.title || ''),
      message: String(n.message || ''),
      relatedId: n.related_id ? String(n.related_id) : null,
      isRead: Boolean(n.is_read),
      createdAt: String(n.created_at || new Date().toISOString()),
    })),
    paymentRecords: paymentRows.map((p) => ({
      id: String(p.id),
      bookingId: String(p.booking_id || ''),
      bookingReference: String(p.booking_reference || ''),
      customerName: String(p.customer_name || ''),
      customerEmail: String(p.customer_email || ''),
      amountAed: Number(p.amount_aed) || 0,
      discountAed: Number(p.discount_aed) || 0,
      paymentMethod: (p.payment_method as PaymentRecord['paymentMethod']) || 'pay_on_pickup',
      paymentStatus: (p.payment_status as PaymentRecord['paymentStatus']) || 'unpaid',
      recordedBy: String(p.recorded_by || 'server'),
      notes: p.notes ? String(p.notes) : undefined,
      paidAt: p.paid_at ? String(p.paid_at) : null,
      createdAt: String(p.created_at || new Date().toISOString()),
      updatedAt: p.updated_at ? String(p.updated_at) : undefined,
    })),
    galleryItems,
    activityLogs: activityLogRows.map((l) => ({
      id: String(l.id),
      actorUid: String(l.actor_uid || ''),
      actorEmail: String(l.actor_email || ''),
      action: String(l.action || ''),
      targetCollection: String(l.target_collection || ''),
      targetId: l.target_id ? String(l.target_id) : null,
      summary: String(l.summary || ''),
      createdAt: String(l.created_at || new Date().toISOString()),
    })),
    supportConversations: convRows.map((c) => ({
      id: String(c.id),
      ownerUid: c.owner_uid ? String(c.owner_uid) : null,
      visitorKey: String(c.visitor_key || ''),
      customerName: String(c.customer_name || 'Guest'),
      customerEmail: String(c.customer_email || ''),
      customerWhatsapp: c.customer_whatsapp ? String(c.customer_whatsapp) : undefined,
      topic: String(c.topic || 'Support'),
      status: (c.status as SupportConversationRecord['status']) || 'open',
      lastMessageText: String(c.last_message_text || ''),
      lastSender: c.last_sender === 'agent' ? 'agent' : 'customer',
      unreadByAdmin: Boolean(c.unread_by_admin),
      unreadCount: Number(c.unread_count) || 0,
      ackSent: Boolean(c.ack_sent),
      customerTypingAt: c.customer_typing_at ? String(c.customer_typing_at) : null,
      agentTypingAt: c.agent_typing_at ? String(c.agent_typing_at) : null,
      customerLastSeenAt: c.customer_last_seen_at ? String(c.customer_last_seen_at) : null,
      adminLastSeenAt: c.admin_last_seen_at ? String(c.admin_last_seen_at) : null,
      createdAt: String(c.created_at || new Date().toISOString()),
      updatedAt: String(c.updated_at || new Date().toISOString()),
      messages: msgsByConv.get(String(c.id)) || [],
    })),
  };
}
