import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { initializeApp, cert, applicationDefault, getApps, getApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';
import { GALLERY_LIST } from '../src/config/image-config.ts';
import { CONFIGURED_OFFERS } from '../src/config/website-config.ts';
import { CONTACT_CONFIG } from '../src/config/contact-config.ts';
import { BUSINESS_CONFIG } from '../src/config/business.js';

const require = createRequire(import.meta.url);
const firebaseConfig = require('../firebase-applet-config.json');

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

function sanitizeId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned.slice(0, 120) || `doc-${Date.now()}`;
}

async function main() {
  console.log(`\nInitializing Cloud Firestore for project: ${firebaseConfig.projectId}`);
  const app = initAdminApp();
  const db = getFirestore(app);
  const nowIso = new Date().toISOString();

  let writtenCount = 0;

  // 1. Health-check doc (/test/connection)
  await db.doc('test/connection').set(
    {
      status: 'ok',
      projectId: firebaseConfig.projectId,
      initializedAt: nowIso,
    },
    { merge: true }
  );
  writtenCount += 1;

  // 2. Site Settings (/site_settings/default) — create only if missing so admin edits are never overwritten
  const siteSettingsRef = db.doc('site_settings/default');
  const siteSettingsSnap = await siteSettingsRef.get();
  if (!siteSettingsSnap.exists) {
    await siteSettingsRef.set({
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
      updatedAt: nowIso,
    });
    writtenCount += 1;
    console.log('✓ Created site_settings/default');
  }

  // 3. Promotion Settings (/promotion_settings/default)
  const promoRef = db.doc('promotion_settings/default');
  if (!(await promoRef.get()).exists) {
    await promoRef.set({
      promoSectionEnabled: true,
      featuredOfferId: null,
      updatedAt: nowIso,
    });
    writtenCount += 1;
    console.log('✓ Created promotion_settings/default');
  }

  // 4. Scratch Settings (/scratch_settings/default)
  const scratchSettingsRef = db.doc('scratch_settings/default');
  if (!(await scratchSettingsRef.get()).exists) {
    await scratchSettingsRef.set({
      isEnabled: true,
      popupDelaySeconds: 3,
      expiryMinutes: 10,
      dailyScratchLimit: 1,
      soundEnabled: true,
      updatedAt: nowIso,
    });
    writtenCount += 1;
    console.log('✓ Created scratch_settings/default');
  }

  // 5. Packages (/packages/{id}) — non-destructive merge if doc doesn't exist yet
  for (let idx = 0; idx < SAFARI_PACKAGES.length; idx += 1) {
    const pkg = SAFARI_PACKAGES[idx];
    const docRef = db.collection('packages').doc(sanitizeId(pkg.id));
    if (!(await docRef.get()).exists) {
      await docRef.set({
        id: pkg.id,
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
      });
      writtenCount += 1;
    }
  }
  console.log(`✓ Verified ${SAFARI_PACKAGES.length} safari packages`);

  // 6. Gallery (/gallery/{id})
  for (let idx = 0; idx < GALLERY_LIST.length; idx += 1) {
    const item = GALLERY_LIST[idx];
    const docRef = db.collection('gallery').doc(sanitizeId(item.id));
    if (!(await docRef.get()).exists) {
      await docRef.set({
        id: sanitizeId(item.id),
        src: item.src,
        alt: item.alt,
        caption: item.caption || item.title,
        category: item.category,
        sortOrder: (idx + 1) * 10,
        isPublished: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      writtenCount += 1;
    }
  }
  console.log(`✓ Verified ${GALLERY_LIST.length} gallery items`);

  // 7. Offers (/offers/{id})
  for (let idx = 0; idx < CONFIGURED_OFFERS.length; idx += 1) {
    const o = CONFIGURED_OFFERS[idx];
    const docRef = db.collection('offers').doc(sanitizeId(o.id));
    if (!(await docRef.get()).exists) {
      await docRef.set({
        id: sanitizeId(o.id),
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
      });
      writtenCount += 1;
    }
  }
  console.log(`✓ Verified ${CONFIGURED_OFFERS.length} promotional offers`);

  // 8. Scratch Rewards (/scratch_rewards/{id})
  const defaultRewards = [
    {
      id: 'scr-aed10',
      title: 'AED 10 Off Any Safari',
      badge: 'Welcome Gift',
      couponCode: 'LAHBAB10',
      discountAed: 10,
      weight: 40,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 10,
    },
    {
      id: 'scr-aed20',
      title: 'AED 20 Off Red Dunes',
      badge: 'Golden Bonus',
      couponCode: 'DUNES20',
      discountAed: 20,
      weight: 30,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 20,
    },
    {
      id: 'scr-aed35',
      title: 'AED 35 Off Safari Fare',
      badge: 'Explorer Pass',
      couponCode: 'SAFARI35',
      discountAed: 35,
      weight: 20,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 30,
    },
    {
      id: 'scr-aed50',
      title: 'AED 50 VIP Desert Treat',
      badge: 'Grand Jackpot',
      couponCode: 'GOLD50',
      discountAed: 50,
      weight: 10,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 40,
    },
  ];
  for (const reward of defaultRewards) {
    const ref = db.collection('scratch_rewards').doc(reward.id);
    if (!(await ref.get()).exists) {
      await ref.set({ ...reward, createdAt: nowIso, updatedAt: nowIso });
      writtenCount += 1;
    }
  }
  console.log('✓ Verified scratch reward tiers');

  // 9. Safely migrate ALL existing local .data/offers-store.json records (never overwriting)
  const localStorePath = path.resolve(process.cwd(), '.data', 'offers-store.json');
  if (fs.existsSync(localStorePath)) {
    const localStore = JSON.parse(fs.readFileSync(localStorePath, 'utf-8')) as Record<string, unknown>;

    // Local offers (preserve custom admin offers)
    const localOffers = Array.isArray(localStore.offers) ? localStore.offers : [];
    for (const o of localOffers as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(o.id || o.slug || ''));
      const ref = db.collection('offers').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...o, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local scratch rewards (preserve weights/usage)
    const localRewards = Array.isArray(localStore.scratchRewards) ? localStore.scratchRewards : [];
    for (const r of localRewards as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(r.id || ''));
      const ref = db.collection('scratch_rewards').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...r, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local scratch claims
    const scratchClaims = Array.isArray(localStore.scratchClaims) ? localStore.scratchClaims : [];
    for (const c of scratchClaims as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(c.id || ''));
      const ref = db.collection('scratch_claims').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...c, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local gallery items
    const localGallery = Array.isArray(localStore.galleryItems) ? localStore.galleryItems : [];
    for (const g of localGallery as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(g.id || ''));
      const srcStr = String(g.src || '');
      if (srcStr.startsWith('data:')) continue; // Never migrate Base64 files
      const ref = db.collection('gallery').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...g, id, isPublished: g.isPublished !== false, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local bookings
    const bookings = Array.isArray(localStore.bookings) ? localStore.bookings : [];
    for (const b of bookings as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(b.id || b.bookingReference || ''));
      const ref = db.collection('bookings').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...b, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local payment records
    const paymentRecords = Array.isArray(localStore.paymentRecords) ? localStore.paymentRecords : [];
    for (const p of paymentRecords as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(p.id || ''));
      const ref = db.collection('payment_records').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...p, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local reviews (strip private bookingReference/clientRequestId from public /reviews doc)
    const reviews = Array.isArray(localStore.reviews) ? localStore.reviews : [];
    for (const r of reviews as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(r.id || ''));
      const { bookingReference, clientRequestId, ...publicReview } = r;
      const photoUrl = typeof r.photoUrl === 'string' && r.photoUrl.startsWith('data:') ? null : (r.photoUrl ?? null);
      const ref = db.collection('reviews').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...publicReview, id, photoUrl, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
      if (bookingReference || clientRequestId) {
        await db.collection('review_verifications').doc(id).set(
          {
            reviewId: id,
            ...(bookingReference ? { bookingReference } : {}),
            ...(clientRequestId ? { clientRequestId } : {}),
            migratedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }
    }

    // Local contact/support inquiries
    const inquiries = Array.isArray(localStore.supportInquiries) ? localStore.supportInquiries : [];
    for (const inq of inquiries as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(inq.id || ''));
      const ref = db.collection('contact_inquiries').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...inq, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    // Local support conversations + nested messages subcollection
    const conversations = Array.isArray(localStore.supportConversations)
      ? localStore.supportConversations
      : [];
    let migratedMsgCount = 0;
    for (const conv of conversations as Array<Record<string, unknown>>) {
      const convId = sanitizeId(String(conv.id || ''));
      const { messages, ...header } = conv;
      const convRef = db.collection('support_conversations').doc(convId);
      if (!(await convRef.get()).exists) {
        await convRef.set(
          {
            ...header,
            id: convId,
            ownerUid: typeof header.ownerUid === 'string' && header.ownerUid ? header.ownerUid : 'migrated_legacy',
            migratedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        writtenCount += 1;
      }
      if (Array.isArray(messages)) {
        for (const msg of messages as Array<Record<string, unknown>>) {
          const msgId = sanitizeId(String(msg.id || ''));
          const msgRef = convRef.collection('messages').doc(msgId);
          if (!(await msgRef.get()).exists) {
            await msgRef.set(
              {
                ...msg,
                id: msgId,
                conversationId: convId,
                createdAt: msg.createdAt || msg.timestamp || nowIso,
                migratedAt: FieldValue.serverTimestamp(),
              },
              { merge: true }
            );
            migratedMsgCount += 1;
            writtenCount += 1;
          }
        }
      }
    }

    // Local notifications
    const notifications = Array.isArray(localStore.notifications) ? localStore.notifications : [];
    for (const n of notifications as Array<Record<string, unknown>>) {
      const id = sanitizeId(String(n.id || ''));
      const ref = db.collection('notifications').doc(id);
      if (!(await ref.get()).exists) {
        await ref.set({ ...n, id, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        writtenCount += 1;
      }
    }

    console.log(
      `✓ Migrated local store records (offers: ${localOffers.length}, scratchRewards: ${localRewards.length}, scratchClaims: ${scratchClaims.length}, gallery: ${localGallery.length}, bookings: ${bookings.length}, payments: ${paymentRecords.length}, reviews: ${reviews.length}, inquiries: ${inquiries.length}, conversations: ${conversations.length}, messages: ${migratedMsgCount}, notifications: ${notifications.length})`
    );
  }

  console.log(`\nDone! ${writtenCount} new documents created (existing data preserved).\n`);
}

main().catch((err) => {
  console.error('Firestore initialization failed:', err);
  process.exit(1);
});
