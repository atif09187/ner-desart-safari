import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

const ADD_ON_CATALOG: Record<string, { name: string; priceAed: number; perGuest?: boolean }> = {
  'quad-30': { name: '30-Minute Quad Bike Session', priceAed: 160, perGuest: true },
  'buggy-60': { name: '60-Minute 2-Seater Dune Buggy', priceAed: 550, perGuest: false },
  'vip-table': { name: 'VIP Majlis Table Service', priceAed: 110, perGuest: true },
  'private-hotel-transfer': { name: 'Luxury 4x4 Private Hotel Pickup & Drop-Off', priceAed: 180, perGuest: false },
  'private-transfer': { name: 'Upgrade to Private 4x4 Vehicle', priceAed: 480, perGuest: false },
};

function sanitizeId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned.slice(0, 120) || `doc-${Date.now()}`;
}

function getDubaiDateIso(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function normalizePhoneKey(phone?: string, email?: string): string {
  const cleanPhone = String(phone || '').replace(/[^\d]/g, '');
  if (cleanPhone.length >= 6) return `cust-${cleanPhone}`;
  const cleanEmail = String(email || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
  return cleanEmail ? `cust-${cleanEmail.slice(0, 80)}` : `cust-${Date.now()}`;
}

interface BookingInput {
  packageId: string;
  travelDate: string;
  preferredTime?: string;
  adults: number;
  smallChildren?: number;
  olderChildren?: number;
  privateVehicle?: boolean;
  selectedAddOns?: { id: string; quantity: number }[];
  couponCode?: string;
  scratchClaimId?: string;
  selectedOfferId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pickupLocation?: string;
  pickupDetails?: string;
  specialRequests?: string;
  paymentMethod?: 'pay_on_pickup' | 'card' | 'bank_transfer' | 'cash';
  visitorKey?: string;
  clientRequestId?: string;
}

export const validateAndCreateBooking = onCall(
  { region: 'us-central1', cors: true },
  async (request) => {
    const data = (request.data || {}) as BookingInput;

    const packageId = String(data.packageId || '').trim();
    const travelDate = String(data.travelDate || '').trim();
    const customerName = String(data.customerName || '').trim();
    const customerPhone = String(data.customerPhone || '').trim();
    const adults = Math.max(1, Math.min(100, Math.floor(Number(data.adults || 1))));
    const smallChildren = Math.max(0, Math.min(100, Math.floor(Number(data.smallChildren || 0))));
    const olderChildren = Math.max(0, Math.min(100, Math.floor(Number(data.olderChildren || 0))));

    if (!packageId || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
      throw new HttpsError('invalid-argument', 'Valid packageId and YYYY-MM-DD travelDate are required.');
    }
    if (customerName.length < 2 || customerPhone.length < 5) {
      throw new HttpsError('invalid-argument', 'Valid customerName and customerPhone are required.');
    }

    const result = await db.runTransaction(async (tx) => {
      const pkgRef = db.collection('packages').doc(sanitizeId(packageId));
      const pkgSnap = await tx.get(pkgRef);
      if (!pkgSnap.exists) {
        throw new HttpsError('not-found', `Package "${packageId}" does not exist.`);
      }
      const pkg = pkgSnap.data()!;
      if (pkg.isPublished === false) {
        throw new HttpsError('failed-precondition', 'Selected package is currently unavailable.');
      }

      const settingsSnap = await tx.get(db.doc('site_settings/default'));
      const settings = settingsSnap.exists ? settingsSnap.data()! : {};
      const childDiscountPct = Math.max(0, Math.min(100, Number(settings.childDiscountPercentage ?? 0)));

      const baseOriginalUnit = Number(pkg.adultPrice ?? 0);
      const baseSellingUnit =
        pkg.sellingPrice !== null && pkg.sellingPrice !== undefined
          ? Number(pkg.sellingPrice)
          : Math.round(baseOriginalUnit * (1 - Math.max(0, Math.min(90, Number(pkg.discountPercentage ?? 0))) / 100));

      const isPrivate = Boolean(data.privateVehicle);
      const payingGuests = adults + olderChildren;
      const vehiclesCount = isPrivate ? Math.max(1, Math.ceil((adults + olderChildren + smallChildren) / 6)) : 1;

      let baselineAmountAed = 0;
      let originalAmountAed = 0;

      if (isPrivate && typeof pkg.privateVehiclePrice === 'number' && pkg.privateVehiclePrice > 0) {
        baselineAmountAed = pkg.privateVehiclePrice * vehiclesCount;
        originalAmountAed = Math.max(baselineAmountAed, baseOriginalUnit * Math.max(1, payingGuests));
      } else {
        const adultTotal = baseSellingUnit * adults;
        const olderChildUnit = Math.round(baseSellingUnit * (1 - childDiscountPct / 100));
        const olderChildTotal = olderChildUnit * olderChildren;
        baselineAmountAed = adultTotal + olderChildTotal;
        originalAmountAed = baseOriginalUnit * payingGuests;
      }

      let addOnsTotal = 0;
      const normalizedAddOns: { id: string; name: string; priceAed: number; quantity: number }[] = [];
      if (Array.isArray(data.selectedAddOns)) {
        for (const item of data.selectedAddOns.slice(0, 20)) {
          const def = ADD_ON_CATALOG[item.id];
          const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity || 1))));
          if (def) {
            addOnsTotal += def.priceAed * qty;
            normalizedAddOns.push({
              id: item.id,
              name: def.name,
              priceAed: def.priceAed,
              quantity: qty,
            });
          }
        }
      }

      const prePromoTotal = baselineAmountAed + addOnsTotal;
      let promoDiscountAed = 0;
      let appliedOfferId: string | null = null;
      let appliedOfferTitle: string | null = null;
      let appliedCouponCode: string | null = null;
      let appliedScratchClaimId: string | null = null;

      const requestedCode = String(data.couponCode || '').trim().toUpperCase();
      const nowMs = Date.now();

      // Check scratch claim redemption first if claimId or unique scratch code provided
      if (data.scratchClaimId) {
        const claimRef = db.collection('scratch_claims').doc(sanitizeId(data.scratchClaimId));
        const claimSnap = await tx.get(claimRef);
        if (!claimSnap.exists) {
          throw new HttpsError('not-found', 'Scratch reward claim not found.');
        }
        const claim = claimSnap.data()!;
        if (claim.status !== 'active') {
          throw new HttpsError('failed-precondition', 'Scratch reward has already been redeemed or expired.');
        }
        const expiresMs = Date.parse(String(claim.expiresAt || ''));
        if (!Number.isNaN(expiresMs) && nowMs > expiresMs) {
          tx.update(claimRef, { status: 'expired' });
          throw new HttpsError('deadline-exceeded', 'Scratch reward has expired.');
        }
        const eligibleIds: string[] = Array.isArray(claim.eligiblePackageIds) ? claim.eligiblePackageIds : [];
        if (eligibleIds.length > 0 && !eligibleIds.includes(packageId)) {
          throw new HttpsError('failed-precondition', 'Scratch reward does not apply to this package.');
        }
        promoDiscountAed = Math.min(prePromoTotal, Math.max(0, Number(claim.discountAed || 0)));
        appliedCouponCode = String(claim.uniqueCode || requestedCode || '');
        appliedOfferTitle = String(claim.title || 'Scratch Card Bonus');
        appliedScratchClaimId = claimRef.id;

        tx.update(claimRef, {
          status: 'redeemed',
          redeemedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else if (requestedCode || data.selectedOfferId) {
        const offersSnap = await tx.get(db.collection('offers').where('status', '==', 'active'));
        const matchedDoc = offersSnap.docs.find((d) => {
          const o = d.data();
          if (data.selectedOfferId && d.id === data.selectedOfferId) return true;
          if (requestedCode && String(o.couponCode || '').trim().toUpperCase() === requestedCode) return true;
          return false;
        });

        if (matchedDoc) {
          const offer = matchedDoc.data();
          const maxUses = typeof offer.maxTotalUses === 'number' ? offer.maxTotalUses : null;
          const currentUses = Number(offer.currentUses || 0);
          if (maxUses !== null && maxUses > 0 && currentUses >= maxUses) {
            throw new HttpsError('resource-exhausted', 'Offer redemption limit has been reached.');
          }
          const minGuests = Number(offer.rules?.minGuests || 1);
          if (adults + smallChildren + olderChildren < minGuests) {
            throw new HttpsError('failed-precondition', `Offer requires at least ${minGuests} guests.`);
          }

          if (offer.discountType === 'fixed_amount') {
            promoDiscountAed = Math.min(prePromoTotal, Math.max(0, Number(offer.discountValue || 0)));
          } else {
            const pct = Math.max(0, Math.min(90, Number(offer.discountPercentage || 0)));
            const rawPctDiscount = Math.round((baselineAmountAed * pct) / 100);
            const cap = typeof offer.maxDiscountAed === 'number' ? offer.maxDiscountAed : rawPctDiscount;
            promoDiscountAed = Math.min(prePromoTotal, rawPctDiscount, cap);
          }
          appliedOfferId = matchedDoc.id;
          appliedOfferTitle = String(offer.title || 'Special Offer');
          appliedCouponCode = offer.couponCode ? String(offer.couponCode) : requestedCode || null;

          tx.update(matchedDoc.ref, {
            currentUses: admin.firestore.FieldValue.increment(1),
            updatedAt: new Date().toISOString(),
          });
        } else if (requestedCode) {
          throw new HttpsError('not-found', `Coupon code "${requestedCode}" is invalid or expired.`);
        }
      }

      const finalAmountAed = Math.max(0, prePromoTotal - promoDiscountAed);
      const packageDiscountAed = Math.max(0, originalAmountAed - baselineAmountAed);

      const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const bookingReference = `DDS-${getDubaiDateIso().replace(/-/g, '').slice(2)}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

      const bookingDoc = {
        id: bookingId,
        bookingReference,
        packageId,
        packageName: String(pkg.name || pkg.title || packageId),
        travelDate,
        preferredTime: data.preferredTime || null,
        adults,
        smallChildren,
        olderChildren,
        privateVehicle: isPrivate,
        vehiclesCount,
        selectedAddOns: normalizedAddOns,
        pickupLocation: String(data.pickupLocation || ''),
        pickupDetails: String(data.pickupDetails || ''),
        specialRequests: String(data.specialRequests || ''),
        customerName,
        customerPhone,
        customerEmail: String(data.customerEmail || ''),
        originalAmountAed,
        packageDiscountAed,
        promoDiscountAed,
        finalAmountAed,
        appliedOfferId,
        appliedOfferTitle,
        couponCode: appliedCouponCode,
        scratchClaimId: appliedScratchClaimId,
        bookingStatus: 'pending',
        paymentStatus: 'unpaid',
        paymentMethod: data.paymentMethod || 'pay_on_pickup',
        bookingChannel: 'direct_request',
        clientRequestId: data.clientRequestId || null,
        visitorKey: data.visitorKey || null,
        adminNotes: '',
        whatsappDispatched: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      tx.set(db.collection('bookings').doc(bookingId), bookingDoc);

      const customerId = normalizePhoneKey(customerPhone, data.customerEmail);
      tx.set(
        db.collection('customers').doc(customerId),
        {
          id: customerId,
          customerName,
          customerPhone,
          customerEmail: String(data.customerEmail || ''),
          lastPackageName: bookingDoc.packageName,
          lastTravelDate: travelDate,
          bookingsCount: admin.firestore.FieldValue.increment(1),
          totalSpentAed: admin.firestore.FieldValue.increment(finalAmountAed),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(db.collection('payment_records').doc(`pay_${bookingId}`), {
        id: `pay_${bookingId}`,
        bookingId,
        bookingReference,
        customerName,
        amountAed: finalAmountAed,
        paymentMethod: bookingDoc.paymentMethod,
        paymentStatus: 'unpaid',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const notifId = `notif_${bookingId}`;
      tx.set(db.collection('notifications').doc(notifId), {
        id: notifId,
        type: 'new_booking',
        title: `New Booking ${bookingReference}`,
        message: `${customerName} booked ${bookingDoc.packageName} for ${travelDate} (AED ${finalAmountAed}).`,
        targetTab: 'bookings',
        targetId: bookingId,
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      return {
        bookingId,
        bookingReference,
        finalAmountAed,
        promoDiscountAed,
        packageDiscountAed,
        appliedOfferTitle,
      };
    });

    return { ok: true, ...result };
  }
);

export const validateOfferCoupon = onCall(
  { region: 'us-central1', cors: true },
  async (request) => {
    const { code, packageId, guests = 1 } = (request.data || {}) as {
      code?: string;
      packageId?: string;
      guests?: number;
    };

    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) {
      throw new HttpsError('invalid-argument', 'Coupon code is required.');
    }

    const offersSnap = await db
      .collection('offers')
      .where('couponCode', '==', normalized)
      .where('status', '==', 'active')
      .limit(1)
      .get();

    if (!offersSnap.empty) {
      const offer = offersSnap.docs[0].data();
      const allowed: string[] = Array.isArray(offer.rules?.allowedPackageIds)
        ? offer.rules.allowedPackageIds
        : [];
      if (packageId && allowed.length > 0 && !allowed.includes('all') && !allowed.includes(packageId)) {
        return { valid: false, reason: 'Coupon is not valid for the selected safari package.' };
      }
      if (offer.rules?.minGuests && guests < Number(offer.rules.minGuests)) {
        return { valid: false, reason: `Minimum ${offer.rules.minGuests} guests required.` };
      }
      return {
        valid: true,
        source: 'offer',
        offerId: offersSnap.docs[0].id,
        title: offer.title,
        discountType: offer.discountType,
        discountPercentage: offer.discountPercentage ?? 0,
        discountValue: offer.discountValue ?? 0,
      };
    }

    const scratchSnap = await db
      .collection('scratch_claims')
      .where('uniqueCode', '==', normalized)
      .where('status', '==', 'active')
      .limit(1)
      .get();

    if (!scratchSnap.empty) {
      const claim = scratchSnap.docs[0].data();
      const expMs = Date.parse(String(claim.expiresAt || ''));
      if (!Number.isNaN(expMs) && Date.now() > expMs) {
        return { valid: false, reason: 'Scratch reward code has expired.' };
      }
      return {
        valid: true,
        source: 'scratch',
        scratchClaimId: scratchSnap.docs[0].id,
        title: claim.title || 'Scratch Card Bonus',
        discountType: 'fixed_amount',
        discountValue: Number(claim.discountAed || 0),
      };
    }

    return { valid: false, reason: 'Invalid or expired coupon code.' };
  }
);

export const revealScratchCard = onCall(
  { region: 'us-central1', cors: true },
  async (request) => {
    const visitorKey = String(request.data?.visitorKey || '').trim();
    if (visitorKey.length < 8) {
      throw new HttpsError('invalid-argument', 'Valid visitorKey is required.');
    }

    const dubaiDate = getDubaiDateIso();
    const settingsSnap = await db.doc('scratch_settings/default').get();
    const settings = settingsSnap.exists ? settingsSnap.data()! : { isEnabled: true, dailyScratchLimit: 1, expiryMinutes: 10 };
    if (settings.isEnabled === false) {
      throw new HttpsError('failed-precondition', 'Scratch reward promotion is currently paused.');
    }

    const dailyLimit = Math.max(1, Number(settings.dailyScratchLimit || 1));
    const existingClaims = await db
      .collection('scratch_claims')
      .where('visitorKey', '==', visitorKey)
      .where('dubaiDate', '==', dubaiDate)
      .get();

    if (existingClaims.size >= dailyLimit) {
      const first = existingClaims.docs[0].data();
      return { alreadyClaimed: true, claim: first };
    }

    const rewardsSnap = await db.collection('scratch_rewards').where('isActive', '==', true).get();
    const rewards = rewardsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
      id: string;
      title?: string;
      badge?: string;
      couponCode?: string;
      discountAed?: number;
      weight?: number;
      eligiblePackageIds?: string[];
    }>;

    if (rewards.length === 0) {
      throw new HttpsError('failed-precondition', 'No active scratch rewards are configured.');
    }

    const totalWeight = rewards.reduce((sum, r) => sum + Math.max(1, Number(r.weight || 1)), 0);
    let pick = Math.random() * totalWeight;
    let chosen = rewards[0];
    for (const r of rewards) {
      pick -= Math.max(1, Number(r.weight || 1));
      if (pick <= 0) {
        chosen = r;
        break;
      }
    }

    const claimId = `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    const expiryMinutes = Math.max(5, Number(settings.expiryMinutes || 10));
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + expiryMinutes * 60_000).toISOString();
    const uniqueCode = `${String(chosen.couponCode || 'DESERT').toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const claimDoc = {
      id: claimId,
      visitorKey,
      rewardId: chosen.id,
      title: chosen.title || 'Desert Bonus',
      badge: chosen.badge || 'Bonus Gift',
      baseCouponCode: chosen.couponCode || 'DESERT',
      uniqueCode,
      discountAed: Number(chosen.discountAed || 10),
      eligiblePackageIds: chosen.eligiblePackageIds || [],
      dubaiDate,
      revealedAt: nowIso,
      expiresAt,
      status: 'active',
    };

    await db.collection('scratch_claims').doc(claimId).set(claimDoc);
    return { alreadyClaimed: false, claim: claimDoc };
  }
);

export const setAdminRole = onCall(
  { region: 'us-central1', cors: true },
  async (request) => {
    if (!request.auth || request.auth.token.email_verified !== true || request.auth.token.role !== 'super_admin') {
      throw new HttpsError('permission-denied', 'Only verified super_admin accounts can assign admin roles.');
    }

    const targetEmail = String(request.data?.email || '').trim().toLowerCase();
    const role = String(request.data?.role || 'offer_admin').trim();

    if (!targetEmail || !['super_admin', 'offer_admin', 'analyst', 'revoke'].includes(role)) {
      throw new HttpsError('invalid-argument', 'Valid email and role (super_admin | offer_admin | analyst | revoke) required.');
    }

    const userRecord = await auth.getUserByEmail(targetEmail);
    const isRevoke = role === 'revoke';

    await auth.setCustomUserClaims(
      userRecord.uid,
      isRevoke ? {} : { admin: true, role }
    );

    if (isRevoke) {
      await db.collection('admins').doc(userRecord.uid).set(
        { isActive: false, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    } else {
      await db.collection('admins').doc(userRecord.uid).set(
        {
          uid: userRecord.uid,
          email: targetEmail,
          role,
          isActive: true,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    const logId = `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    await db.collection('admin_activity_logs').doc(logId).set({
      id: logId,
      actorUid: request.auth.uid,
      actorEmail: request.auth.token.email || '',
      action: isRevoke ? 'REVOKE_ADMIN' : 'ASSIGN_ADMIN_ROLE',
      targetCollection: 'admins',
      targetId: userRecord.uid,
      summary: `${isRevoke ? 'Revoked' : `Assigned ${role} to`} ${targetEmail}`,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { ok: true, uid: userRecord.uid, email: targetEmail, role };
  }
);

// Keep Customers, Payment Records & Notifications synchronized when records arrive via client SDK
export const onBookingCreated = onDocumentCreated(
  { document: 'bookings/{bookingId}', region: 'us-central1' },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    const bookingId = event.params.bookingId;

    const payRef = db.collection('payment_records').doc(`pay_${bookingId}`);
    const paySnap = await payRef.get();
    if (!paySnap.exists) {
      await payRef.set({
        id: `pay_${bookingId}`,
        bookingId,
        bookingReference: data.bookingReference || bookingId,
        customerName: data.customerName || 'Guest',
        amountAed: Number(data.finalAmountAed || 0),
        paymentMethod: data.paymentMethod || 'pay_on_pickup',
        paymentStatus: data.paymentStatus || 'unpaid',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    const notifRef = db.collection('notifications').doc(`notif_${bookingId}`);
    if (!(await notifRef.get()).exists) {
      await notifRef.set({
        id: `notif_${bookingId}`,
        type: 'new_booking',
        title: `New Booking ${data.bookingReference || bookingId}`,
        message: `${data.customerName || 'Guest'} requested ${data.packageName || 'Desert Safari'} for ${data.travelDate || ''}.`,
        targetTab: 'bookings',
        targetId: bookingId,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  }
);

export const onInquiryCreated = onDocumentCreated(
  { document: 'contact_inquiries/{inquiryId}', region: 'us-central1' },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    const inquiryId = event.params.inquiryId;
    const notifRef = db.collection('notifications').doc(`notif_inq_${inquiryId}`);
    if (!(await notifRef.get()).exists) {
      await notifRef.set({
        id: `notif_inq_${inquiryId}`,
        type: 'new_inquiry',
        title: `New ${data.source === 'support' ? 'Support' : 'Contact'} Inquiry`,
        message: `${data.customerName || 'Visitor'}: ${String(data.message || '').slice(0, 120)}`,
        targetTab: 'support',
        targetId: inquiryId,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  }
);

export const onReviewCreated = onDocumentCreated(
  { document: 'reviews/{reviewId}', region: 'us-central1' },
  async (event) => {
    const data = event.data?.data();
    if (!data || data.status !== 'pending') return;
    const reviewId = event.params.reviewId;
    const notifRef = db.collection('notifications').doc(`notif_rev_${reviewId}`);
    if (!(await notifRef.get()).exists) {
      await notifRef.set({
        id: `notif_rev_${reviewId}`,
        type: 'new_review',
        title: 'New Customer Review Pending Moderation',
        message: `${data.customerName || 'Guest'} submitted a ${data.rating || 5}-star review.`,
        targetTab: 'reviews',
        targetId: reviewId,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }
  }
);
