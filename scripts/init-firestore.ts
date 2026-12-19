import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { initializeApp, cert, applicationDefault, getApps, getApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, type Firestore } from 'firebase-admin/firestore';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';
import { GALLERY_LIST } from '../src/config/image-config.ts';
import { CONFIGURED_OFFERS } from '../src/config/website-config.ts';
import { CONTACT_CONFIG } from '../src/config/contact-config.ts';
import { BUSINESS_CONFIG } from '../src/config/business.js';
import { sanitizeFirestoreDocId, stripUndefinedDeep } from '../src/server/firestore-store.ts';
import type { BookingRecord, CustomerSummaryRecord } from '../src/types/offers.ts';

const require = createRequire(import.meta.url);
const firebaseConfig = require('../firebase-applet-config.json');

const IS_DRY_RUN = process.argv.includes('--dry-run');

interface CollectionReport {
  collection: string;
  total: number;
  created: number;
  skipped: number;
}

function initAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath && fs.existsSync(credPath)) {
    const parsed = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || firebaseConfig.projectId,
    });
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  });
}

function normalizeCustomerPhoneKey(rawPhone: string): string {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith('05')) digits = `971${digits.slice(1)}`;
  return digits.length >= 6 ? digits : '';
}

function normalizeCustomerEmailKey(rawEmail: string): string {
  const clean = String(rawEmail || '').trim().toLowerCase();
  return clean && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) ? clean : '';
}

function deriveCustomersForMigration(bookings: BookingRecord[]): CustomerSummaryRecord[] {
  const byKey = new Map<string, CustomerSummaryRecord>();
  const phoneToKey = new Map<string, string>();
  const emailToKey = new Map<string, string>();
  const chronological = [...bookings].sort((a, b) =>
    String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
  );

  for (const b of chronological) {
    const phoneKey = normalizeCustomerPhoneKey(b.customerPhone);
    const emailKey = normalizeCustomerEmailKey(b.customerEmail);
    const existingKey =
      (phoneKey && phoneToKey.get(phoneKey)) || (emailKey && emailToKey.get(emailKey)) || null;
    const key =
      existingKey || (phoneKey ? `tel:${phoneKey}` : emailKey ? `mail:${emailKey}` : `booking:${b.id}`);

    if (phoneKey && !phoneToKey.has(phoneKey)) phoneToKey.set(phoneKey, key);
    if (emailKey && !emailToKey.has(emailKey)) emailToKey.set(emailKey, key);

    const isCancelled = b.bookingStatus === 'cancelled';
    const isConfirmedOrDone = b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed';
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        key,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        customerEmail: b.customerEmail,
        bookingsCount: 1,
        confirmedBookingsCount: isConfirmedOrDone ? 1 : 0,
        totalSpentAed: isCancelled ? 0 : b.finalAmountAed,
        totalSavedAed: isCancelled ? 0 : b.packageDiscountAed + b.promoDiscountAed,
        lastTourDate: b.travelDate,
        lastBookedAt: b.createdAt,
        bookingReferences: [b.bookingReference],
      });
    } else {
      existing.bookingsCount += 1;
      if (isConfirmedOrDone) existing.confirmedBookingsCount += 1;
      if (!isCancelled) {
        existing.totalSpentAed += b.finalAmountAed;
        existing.totalSavedAed += b.packageDiscountAed + b.promoDiscountAed;
      }
      if (b.travelDate > existing.lastTourDate) existing.lastTourDate = b.travelDate;
      if (b.createdAt > existing.lastBookedAt) {
        existing.lastBookedAt = b.createdAt;
        if (b.customerName) existing.customerName = b.customerName;
      }
      if (!existing.customerEmail && b.customerEmail) existing.customerEmail = b.customerEmail;
      if (!existing.customerPhone && b.customerPhone) existing.customerPhone = b.customerPhone;
      if (!existing.bookingReferences.includes(b.bookingReference)) {
        existing.bookingReferences.push(b.bookingReference);
      }
    }
  }
  return Array.from(byKey.values()).sort((a, b) => b.lastBookedAt.localeCompare(a.lastBookedAt));
}

function createTimestampedBackup(localStorePath: string): string | null {
  if (!fs.existsSync(localStorePath)) return null;
  const backupsDir = path.resolve(process.cwd(), '.data', 'backups');
  fs.mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupsDir, `offers-store-backup-${stamp}.json`);
  fs.copyFileSync(localStorePath, backupPath);
  return backupPath;
}

async function migrateIfMissing(
  db: Firestore | null,
  collectionPath: string,
  docId: string,
  payload: Record<string, unknown>,
  stats: CollectionReport
): Promise<'created' | 'skipped'> {
  stats.total += 1;
  if (!db) {
    stats.created += 1;
    return 'created';
  }
  const ref = db.doc(`${collectionPath}/${docId}`);
  const snap = await ref.get();
  if (snap.exists) {
    stats.skipped += 1;
    return 'skipped';
  }
  await ref.set(
    stripUndefinedDeep({
      ...payload,
      migratedAt: FieldValue.serverTimestamp(),
    }) as Record<string, unknown>,
    { merge: false }
  );
  stats.created += 1;
  return 'created';
}

function makeReport(collection: string): CollectionReport {
  return { collection, total: 0, created: 0, skipped: 0 };
}

async function main() {
  const projectId = (process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || '').trim();
  const localStorePath = path.resolve(process.cwd(), '.data', 'offers-store.json');
  const hasLocalStore = fs.existsSync(localStorePath);
  const localStore = hasLocalStore
    ? (JSON.parse(fs.readFileSync(localStorePath, 'utf-8')) as Record<string, unknown>)
    : {};

  console.log(
    `\n=== Cloud Firestore Migration ${IS_DRY_RUN ? '(DRY RUN — NO WRITES)' : '(LIVE)'} ===`
  );
  console.log(`Project ID : ${projectId}`);
  console.log(`Local Store: ${hasLocalStore ? localStorePath : 'Not found (defaults only)'}`);

  let db: Firestore | null = null;
  if (!IS_DRY_RUN) {
    const app = initAdminApp();
    db = getFirestore(app);
    const backupPath = createTimestampedBackup(localStorePath);
    if (backupPath) {
      console.log(`Backup     : ${backupPath}`);
    }
  }

  const nowIso = new Date().toISOString();
  const reports: CollectionReport[] = [];
  const getReport = (name: string) => {
    let r = reports.find((item) => item.collection === name);
    if (!r) {
      r = makeReport(name);
      reports.push(r);
    }
    return r;
  };

  // 1. Singletons (site_settings, promotion_settings, scratch_settings)
  const localSiteSettings =
    localStore.siteSettings && typeof localStore.siteSettings === 'object'
      ? (localStore.siteSettings as Record<string, unknown>)
      : {};
  await migrateIfMissing(
    db,
    'site_settings',
    'default',
    {
      id: 'default',
      ...CONTACT_CONFIG,
      logoUrl: '',
      announcementEnabled: Boolean(BUSINESS_CONFIG.announcementEnabled),
      announcementText: BUSINESS_CONFIG.announcementText || '',
      announcementLink: BUSINESS_CONFIG.announcementLink || '/packages',
      heroEyebrow: '',
      heroHeadlineLine1: '',
      heroHeadlineLine2: '',
      heroSupporting: '',
      childMinAge: BUSINESS_CONFIG.childPricing?.childMinAge ?? 1,
      childFreeMaxAge: BUSINESS_CONFIG.childPricing?.childFreeMaxAge ?? 5,
      childMaxAge: BUSINESS_CONFIG.childPricing?.childMaxAge ?? 5,
      childDiscountPercentage: BUSINESS_CONFIG.childPricing?.childDiscountPercentage ?? 0,
      googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || '',
      ...localSiteSettings,
      updatedAt: String(localSiteSettings.updatedAt || nowIso),
    },
    getReport('site_settings')
  );

  const localPromo =
    localStore.promotionSettings && typeof localStore.promotionSettings === 'object'
      ? (localStore.promotionSettings as Record<string, unknown>)
      : {};
  await migrateIfMissing(
    db,
    'promotion_settings',
    'default',
    {
      promoSectionEnabled: localPromo.promoSectionEnabled !== false,
      featuredOfferId: localPromo.featuredOfferId ?? null,
      updatedAt: String(localPromo.updatedAt || nowIso),
    },
    getReport('promotion_settings')
  );

  const localScratchSettings =
    localStore.scratchSettings && typeof localStore.scratchSettings === 'object'
      ? (localStore.scratchSettings as Record<string, unknown>)
      : {};
  await migrateIfMissing(
    db,
    'scratch_settings',
    'default',
    {
      isEnabled: localScratchSettings.isEnabled !== false,
      popupDelaySeconds: Math.min(60, Math.max(0, Number(localScratchSettings.popupDelaySeconds ?? 3))),
      expiryMinutes: Math.min(1440, Math.max(1, Number(localScratchSettings.expiryMinutes ?? 10))),
      dailyScratchLimit: Math.min(20, Math.max(1, Number(localScratchSettings.dailyScratchLimit ?? 1))),
      soundEnabled: localScratchSettings.soundEnabled !== false,
      updatedAt: String(localScratchSettings.updatedAt || nowIso),
    },
    getReport('scratch_settings')
  );

  // 2. Packages (local overrides take precedence over static defaults)
  const packagesReport = getReport('packages');
  const seenPkgIds = new Set<string>();
  const localOverrides = Array.isArray(localStore.packageOverrides)
    ? (localStore.packageOverrides as Array<Record<string, unknown>>)
    : [];
  for (const ov of localOverrides) {
    const rawId = String(ov.packageId || ov.id || '');
    if (!rawId) continue;
    const id = sanitizeFirestoreDocId(rawId);
    seenPkgIds.add(id);
    await migrateIfMissing(db, 'packages', id, { ...ov, id, packageId: rawId }, packagesReport);
  }
  for (let idx = 0; idx < SAFARI_PACKAGES.length; idx += 1) {
    const pkg = SAFARI_PACKAGES[idx];
    const id = sanitizeFirestoreDocId(pkg.id);
    if (seenPkgIds.has(id)) continue;
    await migrateIfMissing(
      db,
      'packages',
      id,
      {
        id: pkg.id,
        packageId: pkg.id,
        slug: pkg.slug,
        routePath: pkg.routePath,
        name: pkg.name,
        title: pkg.name,
        category: pkg.category,
        duration: pkg.duration,
        pickupTiming: pkg.pickupTiming,
        shortDescription: pkg.shortDescription,
        adultPrice: pkg.adultPrice,
        sellingPrice: pkg.sellingPrice ?? null,
        privateVehiclePrice: pkg.privateVehiclePrice ?? null,
        discountPercentage: pkg.discountPercentage ?? 0,
        availability: pkg.availability,
        featured: Boolean(pkg.featured),
        isPublished: true,
        sortOrder: (idx + 1) * 10,
        coverImage: pkg.coverImage,
        ogImage: pkg.coverImage,
        updatedAt: nowIso,
      },
      packagesReport
    );
  }

  // 3. Gallery (local first, then defaults; strictly skip any Base64 data: URLs)
  const galleryReport = getReport('gallery');
  const seenGalleryIds = new Set<string>();
  const localGallery = Array.isArray(localStore.galleryItems)
    ? (localStore.galleryItems as Array<Record<string, unknown>>)
    : [];
  for (const g of localGallery) {
    if (String(g.src || '').startsWith('data:')) continue;
    const id = sanitizeFirestoreDocId(String(g.id || ''));
    if (!id || seenGalleryIds.has(id)) continue;
    seenGalleryIds.add(id);
    await migrateIfMissing(
      db,
      'gallery',
      id,
      { ...g, id, isPublished: g.isPublished !== false },
      galleryReport
    );
  }
  for (let idx = 0; idx < GALLERY_LIST.length; idx += 1) {
    const item = GALLERY_LIST[idx];
    const id = sanitizeFirestoreDocId(item.id);
    if (seenGalleryIds.has(id)) continue;
    await migrateIfMissing(
      db,
      'gallery',
      id,
      {
        id,
        src: item.src,
        alt: item.alt,
        caption: item.caption || item.title,
        category: item.category,
        sortOrder: (idx + 1) * 10,
        isPublished: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      galleryReport
    );
  }

  // 4. Offers (local first, then defaults)
  const offersReport = getReport('offers');
  const seenOfferIds = new Set<string>();
  const localOffers = Array.isArray(localStore.offers)
    ? (localStore.offers as Array<Record<string, unknown>>)
    : [];
  for (const o of localOffers) {
    const id = sanitizeFirestoreDocId(String(o.id || o.slug || ''));
    if (!id || seenOfferIds.has(id)) continue;
    seenOfferIds.add(id);
    await migrateIfMissing(db, 'offers', id, { ...o, id }, offersReport);
  }
  for (let idx = 0; idx < CONFIGURED_OFFERS.length; idx += 1) {
    const o = CONFIGURED_OFFERS[idx];
    const id = sanitizeFirestoreDocId(o.id);
    if (seenOfferIds.has(id)) continue;
    await migrateIfMissing(
      db,
      'offers',
      id,
      {
        id,
        slug: o.id,
        badge: o.badge,
        title: o.title,
        subtitle: o.subtitle,
        description: o.subtitle,
        packageId: o.packageId || 'all',
        packageSlug: o.packageSlug || '/packages',
        discountPercentage: o.discountPercentage,
        discountValue:
          o.offerType === 'fixed_amount'
            ? o.fixedDiscountAed ?? 0
            : o.offerType === 'custom'
            ? o.promoUnitPriceAed ?? o.discountedPriceAed
            : o.discountPercentage,
        discountType: o.offerType || 'percentage',
        maxDiscountAed: o.maxDiscountAed ?? null,
        originalPriceAed: o.originalPriceAed,
        discountedPriceAed: o.discountedPriceAed,
        couponCode: o.couponCode || null,
        bannerImageUrl: o.bannerImageUrl ?? null,
        ctaLabel: 'Claim Offer & Book',
        ctaUrl: null,
        displayPositions: o.displayPositions ?? ['offers_grid', 'booking_auto', 'eligibility_checker'],
        status: o.isActive ? 'active' : 'paused',
        isActive: Boolean(o.isActive),
        priority: (idx + 1) * 10,
        autoApply: Boolean(!o.couponCode),
        stackable: false,
        startAt: o.startDate ? `${o.startDate}T00:00:00+04:00` : null,
        endAt: o.expiryDate ? `${o.expiryDate}T23:59:59+04:00` : null,
        countdownMode: o.countdownMode || 'fixed_deadline',
        countdownDurationValue: o.countdownDurationValue ?? null,
        countdownDurationUnit: o.countdownDurationUnit ?? null,
        timerVersion: o.timerVersion ?? 1,
        maxTotalUses: null,
        currentUses: 0,
        perCustomerLimit: 1,
        rules: {
          allowedPackageIds: o.packageId && o.packageId !== 'all' ? [o.packageId] : [],
          excludedPackageIds: [],
          minAdults: o.minAdults ?? 1,
          minGuests: o.minGuests ?? 1,
          maxGuests: o.maxGuests ?? null,
          minBookingAmountAed: o.minBookingAmountAed ?? 0,
          applicableTravelDays: o.applicableTravelDays ?? [],
          travelDateStart: o.travelDateStart ?? null,
          travelDateEnd: o.travelDateEnd ?? null,
          requirePrivateVehicle: Boolean(o.requirePrivateVehicle),
        },
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      offersReport
    );
  }

  // 5. Offer Redemptions & Testimonials
  const offerRedemptions = Array.isArray(localStore.redemptions)
    ? (localStore.redemptions as Array<Record<string, unknown>>)
    : [];
  const offerRedemptionsReport = getReport('offer_redemptions');
  for (const r of offerRedemptions) {
    const id = sanitizeFirestoreDocId(String(r.id || ''));
    await migrateIfMissing(db, 'offer_redemptions', id, { ...r, id }, offerRedemptionsReport);
  }

  const testimonials = Array.isArray(localStore.testimonials)
    ? (localStore.testimonials as Array<Record<string, unknown>>)
    : [];
  const testimonialsReport = getReport('testimonials');
  for (const t of testimonials) {
    const id = sanitizeFirestoreDocId(String(t.id || ''));
    await migrateIfMissing(db, 'testimonials', id, { ...t, id }, testimonialsReport);
  }

  // 6. Scratch Rewards, Claims & Redemptions
  const scratchRewardsReport = getReport('scratch_rewards');
  const seenRewardIds = new Set<string>();
  const localRewards = Array.isArray(localStore.scratchRewards)
    ? (localStore.scratchRewards as Array<Record<string, unknown>>)
    : [];
  for (const r of localRewards) {
    const id = sanitizeFirestoreDocId(String(r.id || ''));
    if (!id || seenRewardIds.has(id)) continue;
    seenRewardIds.add(id);
    await migrateIfMissing(db, 'scratch_rewards', id, { ...r, id }, scratchRewardsReport);
  }
  const defaultRewards = [
    { id: 'scr-aed10', title: 'AED 10 Off Any Safari', badge: 'Welcome Gift', couponCode: 'LAHBAB10', discountAed: 10, weight: 40, sortOrder: 10 },
    { id: 'scr-aed20', title: 'AED 20 Off Red Dunes', badge: 'Golden Bonus', couponCode: 'DUNES20', discountAed: 20, weight: 30, sortOrder: 20 },
    { id: 'scr-aed35', title: 'AED 35 Off Safari Fare', badge: 'Explorer Pass', couponCode: 'SAFARI35', discountAed: 35, weight: 20, sortOrder: 30 },
    { id: 'scr-aed50', title: 'AED 50 VIP Desert Treat', badge: 'Grand Jackpot', couponCode: 'GOLD50', discountAed: 50, weight: 10, sortOrder: 40 },
  ];
  for (const reward of defaultRewards) {
    const id = sanitizeFirestoreDocId(reward.id);
    if (seenRewardIds.has(id)) continue;
    await migrateIfMissing(
      db,
      'scratch_rewards',
      id,
      { ...reward, id, eligiblePackageIds: [], isActive: true, maxTotalUses: null, currentUses: 0, createdAt: nowIso, updatedAt: nowIso },
      scratchRewardsReport
    );
  }

  const scratchClaims = Array.isArray(localStore.scratchClaims)
    ? (localStore.scratchClaims as Array<Record<string, unknown>>)
    : [];
  const scratchClaimsReport = getReport('scratch_claims');
  for (const c of scratchClaims) {
    const id = sanitizeFirestoreDocId(String(c.id || ''));
    await migrateIfMissing(db, 'scratch_claims', id, { ...c, id }, scratchClaimsReport);
  }

  const scratchRedemptions = Array.isArray(localStore.scratchRedemptions)
    ? (localStore.scratchRedemptions as Array<Record<string, unknown>>)
    : [];
  const scratchRedemptionsReport = getReport('scratch_redemptions');
  for (const r of scratchRedemptions) {
    const id = sanitizeFirestoreDocId(String(r.id || ''));
    await migrateIfMissing(db, 'scratch_redemptions', id, { ...r, id }, scratchRedemptionsReport);
  }

  // 7. Bookings, Derived Customers (deduplicated), Payment Records
  const bookings = Array.isArray(localStore.bookings)
    ? (localStore.bookings as BookingRecord[])
    : [];
  const bookingsReport = getReport('bookings');
  for (const b of bookings) {
    const id = sanitizeFirestoreDocId(String(b.id || b.bookingReference || ''));
    await migrateIfMissing(
      db,
      'bookings',
      id,
      { ...(b as unknown as Record<string, unknown>), id },
      bookingsReport
    );
  }

  const customers = deriveCustomersForMigration(bookings);
  const customersReport = getReport('customers');
  for (const c of customers) {
    const id = sanitizeFirestoreDocId(c.key);
    await migrateIfMissing(
      db,
      'customers',
      id,
      { ...(c as unknown as Record<string, unknown>), updatedAt: nowIso },
      customersReport
    );
  }

  const paymentRecords = Array.isArray(localStore.paymentRecords)
    ? (localStore.paymentRecords as Array<Record<string, unknown>>)
    : [];
  const paymentsReport = getReport('payment_records');
  for (const p of paymentRecords) {
    const id = sanitizeFirestoreDocId(String(p.id || ''));
    await migrateIfMissing(db, 'payment_records', id, { ...p, id }, paymentsReport);
  }

  // 8. Contact Inquiries
  const inquiries = Array.isArray(localStore.supportInquiries)
    ? (localStore.supportInquiries as Array<Record<string, unknown>>)
    : [];
  const inquiriesReport = getReport('contact_inquiries');
  for (const inq of inquiries) {
    const id = sanitizeFirestoreDocId(String(inq.id || ''));
    await migrateIfMissing(db, 'contact_inquiries', id, { ...inq, id }, inquiriesReport);
  }

  // 9. Reviews (strict public/private split)
  const reviews = Array.isArray(localStore.reviews)
    ? (localStore.reviews as Array<Record<string, unknown>>)
    : [];
  const reviewsReport = getReport('reviews');
  const verificationsReport = getReport('review_verifications');
  for (const r of reviews) {
    const id = sanitizeFirestoreDocId(String(r.id || ''));
    const { bookingReference, clientRequestId, ...publicReview } = r;
    const photoUrl =
      typeof r.photoUrl === 'string' && r.photoUrl.startsWith('data:') ? null : (r.photoUrl ?? null);
    await migrateIfMissing(
      db,
      'reviews',
      id,
      { ...publicReview, id, photoUrl },
      reviewsReport
    );
    if (bookingReference || clientRequestId) {
      await migrateIfMissing(
        db,
        'review_verifications',
        id,
        {
          reviewId: id,
          ...(bookingReference ? { bookingReference } : {}),
          ...(clientRequestId ? { clientRequestId } : {}),
          updatedAt: String(r.updatedAt || r.createdAt || nowIso),
        },
        verificationsReport
      );
    }
  }

  // 10. Support Conversations + nested messages
  const conversations = Array.isArray(localStore.supportConversations)
    ? (localStore.supportConversations as Array<Record<string, unknown>>)
    : [];
  const convReport = getReport('support_conversations');
  const msgReport = getReport('support_conversations/*/messages');
  for (const conv of conversations) {
    const convId = sanitizeFirestoreDocId(String(conv.id || ''));
    const { messages, ...header } = conv;
    await migrateIfMissing(
      db,
      'support_conversations',
      convId,
      {
        ...header,
        id: convId,
        ownerUid: typeof header.ownerUid === 'string' && header.ownerUid ? header.ownerUid : 'migrated_legacy',
      },
      convReport
    );
    if (Array.isArray(messages)) {
      for (const msg of messages as Array<Record<string, unknown>>) {
        const msgId = sanitizeFirestoreDocId(String(msg.id || ''));
        await migrateIfMissing(
          db,
          `support_conversations/${convId}/messages`,
          msgId,
          {
            ...msg,
            id: msgId,
            conversationId: convId,
            createdAt: msg.createdAt || msg.timestamp || nowIso,
          },
          msgReport
        );
      }
    }
  }

  // 11. Notifications & Admin Activity Logs
  const notifications = Array.isArray(localStore.notifications)
    ? (localStore.notifications as Array<Record<string, unknown>>)
    : [];
  const notificationsReport = getReport('notifications');
  for (const n of notifications) {
    const id = sanitizeFirestoreDocId(String(n.id || ''));
    await migrateIfMissing(db, 'notifications', id, { ...n, id }, notificationsReport);
  }

  const activityLogs = Array.isArray(localStore.activityLogs)
    ? (localStore.activityLogs as Array<Record<string, unknown>>)
    : [];
  const activityLogsReport = getReport('admin_activity_logs');
  for (const log of activityLogs) {
    const id = sanitizeFirestoreDocId(String(log.id || ''));
    await migrateIfMissing(db, 'admin_activity_logs', id, { ...log, id }, activityLogsReport);
  }

  // Print concise report table
  console.log('\nCollection                           | Total | Created | Skipped');
  console.log('-------------------------------------+-------+---------+--------');
  let totalCreated = 0;
  let totalSkipped = 0;
  for (const row of reports) {
    totalCreated += row.created;
    totalSkipped += row.skipped;
    console.log(
      `${row.collection.padEnd(36)} | ${String(row.total).padStart(5)} | ${String(row.created).padStart(7)} | ${String(row.skipped).padStart(7)}`
    );
  }
  console.log('-------------------------------------+-------+---------+--------');
  console.log(
    `${IS_DRY_RUN ? 'WOULD CREATE' : 'DONE'}`.padEnd(36) +
      ` | ${String(totalCreated + totalSkipped).padStart(5)} | ${String(totalCreated).padStart(7)} | ${String(totalSkipped).padStart(7)}`
  );
  console.log(
    IS_DRY_RUN
      ? '\nDry run finished — no database documents were modified.\n'
      : '\nMigration complete! Existing documents were preserved without duplication.\n'
  );
}

main().catch((err) => {
  console.error('Firestore migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
