import crypto from 'crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { getDubaiDateIso } from '../lib/dubai-time.ts';
import type {
  ScratchAdminOverview,
  ScratchClaim,
  ScratchPublicState,
  ScratchRedemptionRecord,
  ScratchReward,
  ScratchSettings,
} from '../types/offers.ts';

export class ScratchServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'scratch_error') {
    super(message);
    this.name = 'ScratchServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function isAlreadyExistsError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  if (code === 6 || code === '6' || code === 'already-exists' || code === 'ALREADY_EXISTS') {
    return true;
  }
  const msg = String((err as { message?: unknown }).message || '');
  return /already.?exists/i.test(msg);
}

/**
 * Safely converts Firestore Timestamps, Date objects, epoch ms, or strings into valid ISO-8601 strings.
 */
export function safeToIsoString(value: unknown, fallbackIso: string): string {
  if (typeof value === 'string') {
    const ms = Date.parse(value);
    if (!Number.isNaN(ms)) return new Date(ms).toISOString();
    return fallbackIso;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
    return fallbackIso;
  }
  if (value && typeof value === 'object') {
    const maybeTs = value as { toDate?: () => Date; _seconds?: number; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      try {
        const d = maybeTs.toDate();
        if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
      } catch {
        return fallbackIso;
      }
    }
    const secs =
      typeof maybeTs._seconds === 'number'
        ? maybeTs._seconds
        : typeof maybeTs.seconds === 'number'
          ? maybeTs.seconds
          : null;
    if (secs !== null && Number.isFinite(secs)) {
      const d = new Date(secs * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
  }
  return fallbackIso;
}

export function safeParseMs(value: unknown): number {
  if (typeof value === 'string') {
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1000;
  }
  const iso = safeToIsoString(value, '');
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function normalizeScratchSettings(
  raw: Record<string, unknown> | null | undefined,
  defaults: ScratchSettings
): ScratchSettings {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallbackIso = defaults.updatedAt || new Date().toISOString();
  return {
    isEnabled: typeof src.isEnabled === 'boolean' ? src.isEnabled : defaults.isEnabled !== false,
    popupDelaySeconds: clampInt(
      src.popupDelaySeconds,
      0,
      60,
      clampInt(defaults.popupDelaySeconds, 0, 60, 3)
    ),
    expiryMinutes: clampInt(
      src.expiryMinutes,
      1,
      1440,
      clampInt(defaults.expiryMinutes, 1, 1440, 10)
    ),
    dailyScratchLimit: clampInt(
      src.dailyScratchLimit,
      1,
      20,
      clampInt(defaults.dailyScratchLimit, 1, 20, 1)
    ),
    soundEnabled:
      typeof src.soundEnabled === 'boolean' ? src.soundEnabled : defaults.soundEnabled !== false,
    updatedAt: safeToIsoString(src.updatedAt, fallbackIso),
  };
}

export function normalizeScratchReward(
  id: string,
  raw: Record<string, unknown> | null | undefined
): ScratchReward | null {
  if (!raw || typeof raw !== 'object') return null;
  const nowIso = new Date().toISOString();
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '';
  const couponCode =
    typeof raw.couponCode === 'string'
      ? raw.couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      : '';
  const discountAed = clampInt(raw.discountAed, 0, 5000, 0);
  if (!title || !couponCode || discountAed < 1) {
    return null;
  }

  const maxUsesRaw = raw.maxTotalUses;
  const maxTotalUses =
    maxUsesRaw === null || maxUsesRaw === undefined || maxUsesRaw === ''
      ? null
      : clampInt(maxUsesRaw, 1, 1_000_000, 1);

  return {
    id,
    title: title.slice(0, 120),
    badge:
      typeof raw.badge === 'string' && raw.badge.trim()
        ? raw.badge.trim().slice(0, 60)
        : 'Desert Reward',
    couponCode,
    discountAed,
    weight: clampInt(raw.weight, 1, 1000, 25),
    eligiblePackageIds: Array.isArray(raw.eligiblePackageIds)
      ? raw.eligiblePackageIds.map(String).filter(Boolean)
      : [],
    isActive: raw.isActive !== false,
    maxTotalUses,
    currentUses: clampInt(raw.currentUses, 0, 10_000_000, 0),
    sortOrder: clampInt(raw.sortOrder, 0, 100_000, 100),
    createdAt: safeToIsoString(raw.createdAt, nowIso),
    updatedAt: safeToIsoString(raw.updatedAt, nowIso),
  };
}

export function normalizeScratchClaim(
  id: string,
  raw: Record<string, unknown> | null | undefined
): ScratchClaim | null {
  if (!raw || typeof raw !== 'object') return null;
  const nowIso = new Date().toISOString();
  const statusRaw = String(raw.status || 'active');
  const status: ScratchClaim['status'] =
    statusRaw === 'redeemed' || statusRaw === 'expired' ? statusRaw : 'active';
  const revealedAt = safeToIsoString(raw.revealedAt, nowIso);
  const expiresAt = safeToIsoString(raw.expiresAt, revealedAt);
  const redeemedAt = raw.redeemedAt ? safeToIsoString(raw.redeemedAt, revealedAt) : null;

  return {
    id,
    visitorKey: String(raw.visitorKey || ''),
    rewardId: String(raw.rewardId || ''),
    title: String(raw.title || 'Desert Reward'),
    badge: String(raw.badge || 'Desert Reward'),
    baseCouponCode: String(raw.baseCouponCode || '').toUpperCase(),
    uniqueCode: String(raw.uniqueCode || '').toUpperCase(),
    discountAed: clampInt(raw.discountAed, 0, 5000, 0),
    eligiblePackageIds: Array.isArray(raw.eligiblePackageIds)
      ? raw.eligiblePackageIds.map(String).filter(Boolean)
      : [],
    dubaiDate:
      typeof raw.dubaiDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dubaiDate)
        ? raw.dubaiDate
        : getDubaiDateIso(new Date(safeParseMs(revealedAt) || Date.now())),
    revealedAt,
    expiresAt,
    status,
    bookingReference: raw.bookingReference ? String(raw.bookingReference) : null,
    redeemedAt,
  };
}

function normalizeScratchRedemption(
  id: string,
  raw: Record<string, unknown> | null | undefined
): ScratchRedemptionRecord {
  const src = raw && typeof raw === 'object' ? raw : {};
  const nowIso = new Date().toISOString();
  return {
    id,
    claimId: src.claimId ? String(src.claimId) : null,
    rewardId: String(src.rewardId || ''),
    rewardTitle: String(src.rewardTitle || ''),
    couponCode: String(src.couponCode || '').toUpperCase(),
    bookingReference: String(src.bookingReference || ''),
    customerIdentifier: String(src.customerIdentifier || ''),
    customerEmail: src.customerEmail ? String(src.customerEmail) : null,
    packageId: String(src.packageId || ''),
    travelDate: String(src.travelDate || ''),
    adults: clampInt(src.adults, 1, 500, 1),
    children: clampInt(src.children, 0, 500, 0),
    originalAmountAed: Number(src.originalAmountAed) || 0,
    discountAmountAed: Number(src.discountAmountAed) || 0,
    finalAmountAed: Number(src.finalAmountAed) || 0,
    status:
      src.status === 'cancelled' || src.status === 'reversed' ? src.status : 'applied',
    redeemedAt: safeToIsoString(src.redeemedAt, nowIso),
  };
}

// Track initialized state per Firestore instance so we only check once per warm Lambda.
const initializedDbKeys = new WeakSet<Firestore>();
const initializingDbPromises = new WeakMap<Firestore, Promise<void>>();

/**
 * Safely and idempotently initializes missing scratch_settings/default and scratch_rewards
 * (only when completely empty). Uses atomic create() semantics so existing records are NEVER overwritten.
 */
export async function ensureScratchDefaultsInFirestore(
  db: Firestore,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<void> {
  if (initializedDbKeys.has(db)) return;

  const existingPromise = initializingDbPromises.get(db);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async () => {
    const settingsRef = db.collection('scratch_settings').doc('default');
    const rewardsCol = db.collection('scratch_rewards');
    // Initialize only once, atomically. An empty catalog with existing settings
    // is intentional and must not recreate deleted rewards.
    await db.runTransaction(async (tx) => {
      const [settingsSnap, rewardsProbeSnap] = await Promise.all([
        tx.get(settingsRef), tx.get(rewardsCol.limit(1)),
      ]);
      if (settingsSnap.exists) return;
      const nowIso = new Date().toISOString();
      tx.create(settingsRef, {
        isEnabled: defaultSettings.isEnabled !== false,
        popupDelaySeconds: clampInt(defaultSettings.popupDelaySeconds, 0, 60, 3),
        expiryMinutes: clampInt(defaultSettings.expiryMinutes, 1, 1440, 10),
        dailyScratchLimit: clampInt(defaultSettings.dailyScratchLimit, 1, 20, 1),
        soundEnabled: defaultSettings.soundEnabled !== false,
        updatedAt: nowIso,
      });
      if (rewardsProbeSnap.empty) {
        for (const reward of defaultRewards) {
          tx.create(rewardsCol.doc(reward.id), {
            ...reward, eligiblePackageIds: reward.eligiblePackageIds || [],
            createdAt: reward.createdAt || nowIso, updatedAt: reward.updatedAt || nowIso,
          });
        }
      }
    });
    initializedDbKeys.add(db);
  })();

  initializingDbPromises.set(db, run);
  try {
    await run;
  } finally {
    initializingDbPromises.delete(db);
  }
}

export async function getScratchSettingsFromFirestore(
  db: Firestore,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<ScratchSettings> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const snap = await db.collection('scratch_settings').doc('default').get();
  if (!snap.exists) {
    return normalizeScratchSettings(null, defaultSettings);
  }
  return normalizeScratchSettings(snap.data() as Record<string, unknown>, defaultSettings);
}

export async function updateScratchSettingsInFirestore(
  db: Firestore,
  payload: Partial<ScratchSettings>,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<ScratchSettings> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const settingsRef = db.collection('scratch_settings').doc('default');
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(settingsRef);
    const current = normalizeScratchSettings(
      snap.exists ? (snap.data() as Record<string, unknown>) : null,
      defaultSettings
    );
    const next: ScratchSettings = {
      isEnabled:
        typeof payload.isEnabled === 'boolean' ? payload.isEnabled : current.isEnabled,
      popupDelaySeconds:
        payload.popupDelaySeconds !== undefined
          ? clampInt(payload.popupDelaySeconds, 0, 60, current.popupDelaySeconds)
          : current.popupDelaySeconds,
      expiryMinutes:
        payload.expiryMinutes !== undefined
          ? clampInt(payload.expiryMinutes, 1, 1440, current.expiryMinutes)
          : current.expiryMinutes,
      dailyScratchLimit:
        payload.dailyScratchLimit !== undefined
          ? clampInt(payload.dailyScratchLimit, 1, 20, current.dailyScratchLimit)
          : current.dailyScratchLimit,
      soundEnabled:
        typeof payload.soundEnabled === 'boolean' ? payload.soundEnabled : current.soundEnabled,
      updatedAt: new Date().toISOString(),
    };
    tx.set(settingsRef, next, { merge: true });
    return next;
  });
}

export async function getScratchRewardsFromFirestore(
  db: Firestore,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<ScratchReward[]> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const snap = await db.collection('scratch_rewards').get();
  const rewards: ScratchReward[] = [];
  for (const docSnap of snap.docs) {
    const normalized = normalizeScratchReward(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (normalized) rewards.push(normalized);
  }
  return rewards.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export async function upsertScratchRewardInFirestore(
  db: Firestore,
  validated: ScratchReward,
  existingId?: string
): Promise<ScratchReward> {
  return db.runTransaction(async (tx) => {
    const rewardsCol = db.collection('scratch_rewards');
    const allSnap = await tx.get(rewardsCol);
    const targetRef = rewardsCol.doc(existingId || validated.id);
    const existingDoc = allSnap.docs.find((d) => d.id === (existingId || validated.id));

    if (existingId && !existingDoc) {
      throw new ScratchServiceError('Scratch reward not found.', 404, 'reward_not_found');
    }

    const collision = allSnap.docs.find((d) => {
      if (d.id === targetRef.id) return false;
      const code = String((d.data() as { couponCode?: unknown }).couponCode || '')
        .trim()
        .toUpperCase();
      return code === validated.couponCode.toUpperCase();
    });
    if (collision) {
      const colTitle = String((collision.data() as { title?: unknown }).title || 'another reward');
      throw new ScratchServiceError(
        `Coupon code "${validated.couponCode}" is already used by "${colTitle}".`,
        409,
        'coupon_code_collision'
      );
    }

    const existingData = existingDoc
      ? normalizeScratchReward(existingDoc.id, existingDoc.data() as Record<string, unknown>)
      : null;

    const record: ScratchReward = {
      ...validated,
      id: targetRef.id,
      currentUses: existingData ? existingData.currentUses : validated.currentUses ?? 0,
      createdAt: existingData ? existingData.createdAt : validated.createdAt,
      updatedAt: new Date().toISOString(),
    };

    tx.set(targetRef, record, { merge: false });
    return record;
  });
}

export async function deleteScratchRewardInFirestore(
  db: Firestore,
  rewardId: string
): Promise<void> {
  const redemptionsSnap = await db
    .collection('scratch_redemptions')
    .where('rewardId', '==', rewardId)
    .limit(1)
    .get();
  const rewardRef = db.collection('scratch_rewards').doc(rewardId);

  if (!redemptionsSnap.empty) {
    await rewardRef.set(
      { isActive: false, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } else {
    await rewardRef.delete();
  }
}

/**
 * Pure read-only public state lookup directly from Firestore (ZERO writes on GET, zero composite indexes).
 */
export async function getScratchPublicStateFromFirestore(
  db: Firestore,
  visitorKey: string,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<ScratchPublicState> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);

  const nowMs = Date.now();
  const dubaiDate = getDubaiDateIso(new Date(nowMs));

  const [settingsSnap, rewardsSnap, claimsSnap] = await Promise.all([
    db.collection('scratch_settings').doc('default').get(),
    db.collection('scratch_rewards').get(),
    db.collection('scratch_claims').where('visitorKey', '==', visitorKey).get(),
  ]);

  const settings = normalizeScratchSettings(
    settingsSnap.exists ? (settingsSnap.data() as Record<string, unknown>) : null,
    defaultSettings
  );

  let hasActiveReward = false;
  for (const docSnap of rewardsSnap.docs) {
    const reward = normalizeScratchReward(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (reward && reward.isActive && (reward.maxTotalUses === null || reward.currentUses < reward.maxTotalUses)) {
      hasActiveReward = true;
      break;
    }
  }

  let activeClaim: ScratchClaim | null = null;
  let scratchesToday = 0;

  for (const docSnap of claimsSnap.docs) {
    const claim = normalizeScratchClaim(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (!claim) continue;
    if (claim.dubaiDate === dubaiDate) {
      scratchesToday += 1;
    }
    if (claim.status === 'active' && safeParseMs(claim.expiresAt) > nowMs) {
      if (!activeClaim || safeParseMs(claim.revealedAt) > safeParseMs(activeClaim.revealedAt)) {
        activeClaim = claim;
      }
    }
  }

  const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);

  return {
    settings,
    activeClaim,
    scratchesToday,
    remainingScratchesToday,
    canScratch: Boolean(
      settings.isEnabled && !activeClaim && remainingScratchesToday > 0 && hasActiveReward
    ),
    serverNowMs: nowMs,
    dubaiDate,
  };
}

/**
 * Atomic, transaction-safe scratch reveal directly against Cloud Firestore.
 * Guarantees duplicate-claim prevention, eligibility, expiry, and daily limit enforcement
 * across ALL concurrent Vercel serverless instances.
 */
export async function revealScratchRewardInFirestore(
  db: Firestore,
  visitorKey: string,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[]
): Promise<ScratchPublicState> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);

  const settingsRef = db.collection('scratch_settings').doc('default');
  const rewardsCol = db.collection('scratch_rewards');
  const claimsCol = db.collection('scratch_claims');

  return db.runTransaction(async (tx) => {
    const nowMs = Date.now();
    const dubaiDate = getDubaiDateIso(new Date(nowMs));

    // All reads MUST precede writes inside a Firestore transaction
    const [settingsSnap, rewardsSnap, claimsSnap] = await Promise.all([
      tx.get(settingsRef),
      tx.get(rewardsCol),
      tx.get(claimsCol.where('visitorKey', '==', visitorKey)),
    ]);

    const settings = normalizeScratchSettings(
      settingsSnap.exists ? (settingsSnap.data() as Record<string, unknown>) : null,
      defaultSettings
    );

    if (!settings.isEnabled) {
      throw new ScratchServiceError(
        'Scratch & Win rewards are currently paused.',
        409,
        'scratch_disabled'
      );
    }

    const pool: ScratchReward[] = [];
    for (const docSnap of rewardsSnap.docs) {
      const reward = normalizeScratchReward(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (
        reward &&
        reward.isActive &&
        (reward.maxTotalUses === null || reward.currentUses < reward.maxTotalUses)
      ) {
        pool.push(reward);
      }
    }

    const expiredClaimRefs: Array<{ ref: FirebaseFirestore.DocumentReference }> = [];
    let existingActive: ScratchClaim | null = null;
    let scratchesToday = 0;

    for (const docSnap of claimsSnap.docs) {
      const claim = normalizeScratchClaim(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (!claim) continue;
      if (claim.dubaiDate === dubaiDate) {
        scratchesToday += 1;
      }
      if (claim.status === 'active') {
        const expMs = safeParseMs(claim.expiresAt);
        if (expMs <= nowMs) {
          expiredClaimRefs.push({ ref: docSnap.ref });
        } else if (
          !existingActive ||
          safeParseMs(claim.revealedAt) > safeParseMs(existingActive.revealedAt)
        ) {
          existingActive = claim;
        }
      }
    }

    // Lazily expire overdue active claims for this visitor atomically
    for (const item of expiredClaimRefs) {
      tx.update(item.ref, { status: 'expired' });
    }

    // Idempotent duplicate-claim prevention: return existing active claim if still valid
    if (existingActive) {
      const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);
      return {
        settings,
        activeClaim: existingActive,
        scratchesToday,
        remainingScratchesToday,
        canScratch: false,
        serverNowMs: nowMs,
        dubaiDate,
      };
    }

    if (scratchesToday >= settings.dailyScratchLimit) {
      throw new ScratchServiceError(
        `Daily scratch limit (${settings.dailyScratchLimit}) reached for today. Come back tomorrow!`,
        429,
        'daily_limit_reached'
      );
    }

    if (pool.length === 0) {
      throw new ScratchServiceError(
        'No active scratch rewards are available right now.',
        409,
        'no_active_rewards'
      );
    }

    const totalWeight = pool.reduce((sum, r) => sum + Math.max(1, Math.round(r.weight || 1)), 0);
    let pick = crypto.randomInt(1, Math.max(1, totalWeight) + 1);
    let chosen = pool[0];
    for (const candidate of pool) {
      pick -= Math.max(1, Math.round(candidate.weight || 1));
      if (pick <= 0) {
        chosen = candidate;
        break;
      }
    }

    const uniqueSuffix = crypto.randomBytes(8).toString('hex').toUpperCase();
    const uniqueCode = `${chosen.couponCode.toUpperCase()}-${uniqueSuffix}`;
    const revealedAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + settings.expiryMinutes * 60_000).toISOString();
    const claimId = crypto.randomUUID();

    const newClaim: ScratchClaim = {
      id: claimId,
      visitorKey,
      rewardId: chosen.id,
      title: chosen.title,
      badge: chosen.badge,
      baseCouponCode: chosen.couponCode.toUpperCase(),
      uniqueCode,
      discountAed: chosen.discountAed,
      eligiblePackageIds: Array.isArray(chosen.eligiblePackageIds)
        ? [...chosen.eligiblePackageIds]
        : [],
      dubaiDate,
      revealedAt,
      expiresAt,
      status: 'active',
      bookingReference: null,
      redeemedAt: null,
    };

    tx.create(claimsCol.doc(claimId), newClaim);

    const nextScratchesToday = scratchesToday + 1;
    return {
      settings,
      activeClaim: newClaim,
      scratchesToday: nextScratchesToday,
      remainingScratchesToday: Math.max(0, settings.dailyScratchLimit - nextScratchesToday),
      canScratch: false,
      serverNowMs: nowMs,
      dubaiDate,
    };
  });
}

export async function findScratchCouponInFirestore(
  db: Firestore,
  cleanCoupon: string,
  visitorKey?: string
): Promise<{
  claim: ScratchClaim | null;
  reward: ScratchReward | null;
  errorReason: string | null;
}> {
  if (!cleanCoupon) {
    return { claim: null, reward: null, errorReason: null };
  }

  const nowMs = Date.now();
  const claimSnap = await db
    .collection('scratch_claims')
    .where('uniqueCode', '==', cleanCoupon)
    .limit(1)
    .get();

  if (!claimSnap.empty) {
    const docSnap = claimSnap.docs[0];
    const claim = normalizeScratchClaim(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (!claim) {
      return { claim: null, reward: null, errorReason: 'Invalid scratch coupon record.' };
    }
    if (!visitorKey || claim.visitorKey !== visitorKey) {
      return { claim: null, reward: null, errorReason: 'This scratch coupon belongs to another visitor session.' };
    }
    if (claim.status === 'redeemed') {
      return {
        claim,
        reward: null,
        errorReason: 'This scratch coupon has already been redeemed.',
      };
    }
    if (claim.status === 'expired' || safeParseMs(claim.expiresAt) <= nowMs) {
      return {
        claim,
        reward: null,
        errorReason: 'Your scratch coupon has expired and can no longer be applied.',
      };
    }
    const rewardSnap = await db.collection('scratch_rewards').doc(claim.rewardId).get();
    const reward = rewardSnap.exists
      ? normalizeScratchReward(rewardSnap.id, rewardSnap.data() as Record<string, unknown>)
      : null;
    if (!reward || !reward.isActive) {
      return {
        claim,
        reward,
        errorReason: 'This scratch coupon is currently disabled by the operator.',
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        claim,
        reward,
        errorReason: 'This scratch coupon has reached its maximum total redemptions.',
      };
    }
    return { claim, reward, errorReason: null };
  }

  const rewardSnap = await db
    .collection('scratch_rewards')
    .where('couponCode', '==', cleanCoupon)
    .limit(1)
    .get();

  if (!rewardSnap.empty) {
    const docSnap = rewardSnap.docs[0];
    const reward = normalizeScratchReward(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (!reward) {
      return { claim: null, reward: null, errorReason: null };
    }
    if (!reward.isActive) {
      return {
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" is currently inactive.`,
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" has reached its redemption cap.`,
      };
    }

    let activeClaim: ScratchClaim | null = null;
    if (visitorKey) {
      const vcSnap = await db
        .collection('scratch_claims')
        .where('visitorKey', '==', visitorKey)
        .get();
      for (const cDoc of vcSnap.docs) {
        const c = normalizeScratchClaim(cDoc.id, cDoc.data() as Record<string, unknown>);
        if (
          c &&
          c.rewardId === reward.id &&
          c.status === 'active' &&
          safeParseMs(c.expiresAt) > nowMs
        ) {
          activeClaim = c;
          break;
        }
      }
    }

    return activeClaim
      ? { claim: activeClaim, reward, errorReason: null }
      : { claim: null, reward: null, errorReason: 'Reveal your scratch reward before using this coupon.' };
  }

  return { claim: null, reward: null, errorReason: null };
}

export async function redeemScratchCouponInFirestore(
  db: Firestore,
  params: {
    idempotencyKey?: string;
    rewardId: string;
    claimId: string;
    visitorKey: string;
    expectedRewardDiscountAed: number;
    couponCode: string;
    bookingReference: string;
    customerIdentifier: string;
    customerEmail: string | null;
    packageId: string;
    travelDate: string;
    adults: number;
    children: number;
    originalAmountAed: number;
    discountAmountAed: number;
    finalAmountAed: number;
  },
  existingTransaction?: Transaction
): Promise<ScratchRedemptionRecord> {
  const redemptionsCol = db.collection('scratch_redemptions');
  const rewardRef = db.collection('scratch_rewards').doc(params.rewardId);
  const claimRef = params.claimId ? db.collection('scratch_claims').doc(params.claimId) : null;
  const notifRef = db.collection('notifications').doc(`ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`);

  const redeem = async (tx: Transaction): Promise<ScratchRedemptionRecord> => {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const reads: Promise<unknown>[] = [
      tx.get(rewardRef),
      tx.get(redemptionsCol.where('bookingReference', '==', params.bookingReference)),
      tx.get(redemptionsCol.where('rewardId', '==', params.rewardId)),
    ];
    if (claimRef) {
      reads.push(tx.get(claimRef));
    }

    const results = await Promise.all(reads);
    const rewardSnap = results[0] as FirebaseFirestore.DocumentSnapshot;
    const bookingRedSnap = results[1] as FirebaseFirestore.QuerySnapshot;
    const rewardRedSnap = results[2] as FirebaseFirestore.QuerySnapshot;
    const claimSnap = claimRef ? (results[3] as FirebaseFirestore.DocumentSnapshot) : null;

    for (const d of bookingRedSnap.docs) {
      if ((d.data() as { status?: string }).status === 'applied') {
        throw new ScratchServiceError(
          `Duplicate coupon redemption rejected for booking reference ${params.bookingReference}.`,
          409,
          'duplicate_booking_redemption'
        );
      }
    }

    for (const d of rewardRedSnap.docs) {
      const rData = d.data() as { status?: string; customerIdentifier?: string };
      if (rData.status === 'applied' && rData.customerIdentifier === params.customerIdentifier) {
        throw new ScratchServiceError(
          'This promotional coupon has already been redeemed for your contact details.',
          409,
          'duplicate_customer_redemption'
        );
      }
    }

    if (!rewardSnap.exists) {
      throw new ScratchServiceError('Scratch reward not found.', 404, 'reward_not_found');
    }
    const currentReward = normalizeScratchReward(
      rewardSnap.id,
      rewardSnap.data() as Record<string, unknown>
    );
    if (!currentReward || !currentReward.isActive) {
      throw new ScratchServiceError(
        'This scratch coupon is no longer active.',
        409,
        'reward_inactive'
      );
    }
    if (
      currentReward.maxTotalUses !== null &&
      currentReward.currentUses >= currentReward.maxTotalUses
    ) {
      throw new ScratchServiceError(
        'This scratch coupon has reached its maximum redemption limit.',
        409,
        'reward_cap_reached'
      );
    }

    if (!claimRef || !claimSnap) throw new ScratchServiceError('Scratch claim required.', 409, 'claim_missing');
    if (currentReward.discountAed !== params.expectedRewardDiscountAed ||
        (currentReward.eligiblePackageIds.length && !currentReward.eligiblePackageIds.includes('all') && !currentReward.eligiblePackageIds.includes(params.packageId))) {
      throw new ScratchServiceError('Scratch reward changed. Please refresh the booking.', 409, 'reward_changed');
    }
    if (claimRef && claimSnap) {
      if (!claimSnap.exists) {
        throw new ScratchServiceError('Scratch coupon claim not found.', 404, 'claim_not_found');
      }
      const currentClaim = normalizeScratchClaim(
        claimSnap.id,
        claimSnap.data() as Record<string, unknown>
      );
      if (!currentClaim || currentClaim.status !== 'active' || currentClaim.visitorKey !== params.visitorKey ||
          currentClaim.rewardId !== params.rewardId || currentClaim.uniqueCode !== params.couponCode) {
        throw new ScratchServiceError(
          'This scratch coupon has already been redeemed or expired.',
          409,
          'claim_not_active'
        );
      }
      if (safeParseMs(currentClaim.expiresAt) <= nowMs) {
        throw new ScratchServiceError(
          'Your scratch coupon has expired.',
          409,
          'claim_expired'
        );
      }
      tx.update(claimRef, {
        status: 'redeemed',
        bookingReference: params.bookingReference,
        redeemedAt: nowIso,
      });
    }

    const recordId = params.idempotencyKey || crypto.randomUUID();
    const record: ScratchRedemptionRecord = {
      id: recordId,
      claimId: params.claimId || null,
      rewardId: currentReward.id,
      rewardTitle: currentReward.title,
      couponCode: params.couponCode || currentReward.couponCode,
      bookingReference: params.bookingReference,
      customerIdentifier: params.customerIdentifier,
      customerEmail: params.customerEmail,
      packageId: params.packageId,
      travelDate: params.travelDate,
      adults: Math.max(1, Math.floor(params.adults)),
      children: Math.max(0, Math.floor(params.children || 0)),
      originalAmountAed: params.originalAmountAed,
      discountAmountAed: params.discountAmountAed,
      finalAmountAed: params.finalAmountAed,
      status: 'applied',
      redeemedAt: nowIso,
    };

    tx.update(rewardRef, {
      currentUses: currentReward.currentUses + 1,
      updatedAt: nowIso,
    });
    tx.set(redemptionsCol.doc(recordId), record, { merge: false });
    tx.set(notifRef, {
      id: notifRef.id,
      type: 'coupon',
      title: `Coupon ${record.couponCode} redeemed`,
      message: `Booking ${params.bookingReference} applied -AED ${record.discountAmountAed} (${currentReward.title}).`,
      relatedId: params.bookingReference,
      isRead: false,
      createdAt: nowIso,
    });

    return record;
  };
  return existingTransaction ? redeem(existingTransaction) : db.runTransaction(redeem);
}

export async function getScratchAdminOverviewFromFirestore(
  db: Firestore,
  defaultSettings: ScratchSettings,
  defaultRewards: ScratchReward[],
  maskIdentifier: (val: string) => string
): Promise<ScratchAdminOverview> {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const dubaiDate = getDubaiDateIso();

  const [settingsSnap, rewardsSnap, redemptionsSnap, claimsTodaySnap] = await Promise.all([
    db.collection('scratch_settings').doc('default').get(),
    db.collection('scratch_rewards').get(),
    db.collection('scratch_redemptions').orderBy('redeemedAt', 'desc').limit(100).get(),
    db.collection('scratch_claims').where('dubaiDate', '==', dubaiDate).count().get(),
  ]);

  const settings = normalizeScratchSettings(
    settingsSnap.exists ? (settingsSnap.data() as Record<string, unknown>) : null,
    defaultSettings
  );

  const rewards: ScratchReward[] = [];
  for (const d of rewardsSnap.docs) {
    const r = normalizeScratchReward(d.id, d.data() as Record<string, unknown>);
    if (r) rewards.push(r);
  }
  rewards.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));

  const redemptions = redemptionsSnap.docs
    .map((d) => normalizeScratchRedemption(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => safeParseMs(b.redeemedAt) - safeParseMs(a.redeemedAt))
    .map((r) => ({
      ...r,
      customerIdentifier: maskIdentifier(r.customerIdentifier),
      customerEmail: r.customerEmail ? maskIdentifier(r.customerEmail) : null,
    }));

  return {
    settings,
    rewards,
    redemptions,
    claimsCountToday: claimsTodaySnap.data().count,
    dubaiDate,
  };
}

