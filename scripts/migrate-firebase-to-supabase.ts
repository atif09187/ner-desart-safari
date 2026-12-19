import fs from 'fs';
import path from 'path';
import { getFirebaseAdminFirestore } from '../src/server/firebase-admin.ts';
import { hydrateStoreFromFirestore, type FirestoreSyncStoreState } from '../src/server/firestore-store.ts';
import { getSupabaseAdminClient } from '../src/server/supabase-admin.ts';
import { commitSupabaseOps, computeStoreSupabaseDiff } from '../src/server/supabase-store.ts';
import { aggregateCustomersFromBookings } from '../src/server/offers-service.ts';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';
import { GALLERY_LIST } from '../src/config/image-config.ts';
import { CONFIGURED_OFFERS } from '../src/config/website-config.ts';

const IS_DRY_RUN = process.argv.includes('--dry-run');

function emptyState(): FirestoreSyncStoreState {
  return {
    offers: [],
    redemptions: [],
    analyticsEvents: [],
    promotionSettings: { promoSectionEnabled: true, featuredOfferId: null },
    visitorTimers: [],
    testimonials: [],
    reviews: [],
    scratchSettings: {
      isEnabled: true,
      popupDelaySeconds: 3,
      expiryMinutes: 10,
      dailyScratchLimit: 1,
      soundEnabled: true,
    },
    scratchRewards: [],
    scratchClaims: [],
    scratchRedemptions: [],
    bookings: [],
    supportInquiries: [],
    packageOverrides: [],
    siteSettings: {},
    notifications: [],
    paymentRecords: [],
    galleryItems: [],
    activityLogs: [],
    supportConversations: [],
  };
}

function buildDefaultsFallback(): FirestoreSyncStoreState {
  const nowIso = new Date().toISOString();
  return {
    ...emptyState(),
    offers: CONFIGURED_OFFERS.map((o, idx) => ({
      ...o,
      slug: o.id,
      description: o.subtitle,
      packageId: o.packageId || 'all',
      discountType: o.offerType || 'percentage',
      discountValue: o.discountPercentage || 0,
      maxDiscountAed: o.maxDiscountAed ?? null,
      displayPositions: o.displayPositions ?? ['offers_grid', 'booking_auto', 'eligibility_checker'],
      status: o.isActive ? 'active' : 'paused',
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
    })),
    packageOverrides: SAFARI_PACKAGES.map((pkg, idx) => ({
      id: pkg.id,
      adultPrice: pkg.adultPrice,
      sellingPrice: pkg.sellingPrice ?? null,
      privateVehiclePrice: pkg.privateVehiclePrice ?? null,
      availability: pkg.availability,
      featured: Boolean(pkg.featured),
      isPublished: true,
      sortOrder: (idx + 1) * 10,
      updatedAt: nowIso,
    })),
    galleryItems: GALLERY_LIST.map((g, idx) => ({
      ...g,
      sortOrder: (idx + 1) * 10,
      isPublished: true,
    })),
  };
}

async function loadSourceState(): Promise<{ source: string; state: FirestoreSyncStoreState }> {
  const defaults = buildDefaultsFallback();
  const fsDb = getFirebaseAdminFirestore();
  if (fsDb) {
    console.log('Reading source data from Firebase Cloud Firestore (READ-ONLY — backup preserved)...');
    const state = await hydrateStoreFromFirestore(fsDb, defaults);
    return { source: 'firebase_firestore', state };
  }

  const localPath = path.resolve(process.cwd(), '.data', 'offers-store.json');
  if (fs.existsSync(localPath)) {
    console.log(`Reading source data from local backup: ${localPath}`);
    const parsed = JSON.parse(fs.readFileSync(localPath, 'utf-8')) as Partial<FirestoreSyncStoreState>;
    const state: FirestoreSyncStoreState = {
      ...defaults,
      ...parsed,
      promotionSettings: parsed.promotionSettings || defaults.promotionSettings,
      scratchSettings: parsed.scratchSettings || defaults.scratchSettings,
      siteSettings: parsed.siteSettings || defaults.siteSettings,
      offers: Array.isArray(parsed.offers) && parsed.offers.length > 0 ? parsed.offers : defaults.offers,
      galleryItems:
        Array.isArray(parsed.galleryItems) && parsed.galleryItems.length > 0
          ? parsed.galleryItems
          : defaults.galleryItems,
      packageOverrides:
        Array.isArray(parsed.packageOverrides) && parsed.packageOverrides.length > 0
          ? parsed.packageOverrides
          : defaults.packageOverrides,
    };
    return { source: 'local_backup_json', state };
  }

  throw new Error('No source data found. Provide Firebase credentials or ensure .data/offers-store.json exists.');
}

async function main() {
  console.log(
    `\n=== Firebase -> Supabase Migration ${IS_DRY_RUN ? '(DRY RUN — NO WRITES)' : '(LIVE)'} ===`
  );
  const { source, state } = await loadSourceState();
  console.log(`Source     : ${source}`);

  // Compute full ordered upsert plan (singletons -> parents -> children)
  const baseline = emptyState();
  // Force singleton sync even when identical to defaults
  baseline.siteSettings = { id: '__diff_marker__' } as FirestoreSyncStoreState['siteSettings'];
  baseline.promotionSettings = { promoSectionEnabled: false, featuredOfferId: '__diff_marker__' };
  baseline.scratchSettings = {
    isEnabled: false,
    popupDelaySeconds: -1,
    expiryMinutes: -1,
    dailyScratchLimit: -1,
    soundEnabled: false,
  };

  const ops = computeStoreSupabaseDiff(baseline, state, aggregateCustomersFromBookings);

  console.log('\nTable                                | Rows to Upsert');
  console.log('-------------------------------------+---------------');
  let totalRows = 0;
  for (const op of ops) {
    totalRows += op.upserts.length;
    console.log(`${op.table.padEnd(36)} | ${String(op.upserts.length).padStart(14)}`);
  }
  console.log('-------------------------------------+---------------');
  console.log(`${IS_DRY_RUN ? 'WOULD UPSERT' : 'TOTAL UPSERT'}                         | ${String(totalRows).padStart(14)}`);

  if (IS_DRY_RUN) {
    console.log('\nDry run finished — Firebase backup untouched and Supabase untouched.\n');
    return;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new Error(
      'Missing Supabase server credentials. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running live migration.'
    );
  }

  // Save timestamped pre-migration backup snapshot
  const backupsDir = path.resolve(process.cwd(), '.data', 'backups');
  fs.mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupsDir, `pre-supabase-migration-${stamp}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ source, exportedAt: new Date().toISOString(), state }, null, 2), 'utf-8');
  console.log(`\nBackup saved: ${backupPath}`);

  await commitSupabaseOps(supabase, ops);

  console.log('\n--- Post-Migration Verification (Live Supabase Row Counts) ---');
  for (const op of ops) {
    const { count, error } = await supabase
      .from(op.table)
      .select('*', { count: 'exact', head: true });
    if (error) {
      throw new Error(`Verification failed on ${op.table}: ${error.message}`);
    }
    console.log(`${op.table.padEnd(36)} | ${String(count ?? 0).padStart(6)} rows`);
  }

  console.log('\nMigration & count verification complete! Firebase cloud project was NOT deleted or modified.\n');
}

main().catch((err) => {
  console.error('\nMigration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
