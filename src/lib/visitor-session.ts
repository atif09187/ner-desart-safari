import { VisitorOfferTimerRecord } from '../types/offers';

const VISITOR_ID_KEY = 'ddst_visitor_id_v1';
const VISITOR_TIMERS_KEY = 'ddst_offer_timers_v1';

function generateVisitorKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `v_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

let cachedVisitorKey: string | null = null;
export function getOrCreateClientVisitorKey(): string {
  if (typeof window === 'undefined') return 'server_anonymous';
  const valid = (key: string | null | undefined) => Boolean(key && /^[a-zA-Z0-9_-]{8,120}$/.test(key));
  try {
    const cookie = document.cookie.split(';').map(v => v.trim()).find(v => v.startsWith('ddst_vid='));
    const cookieId = cookie ? decodeURIComponent(cookie.slice('ddst_vid='.length)) : null;
    if (valid(cookieId)) {
      cachedVisitorKey = cookieId;
      try { window.localStorage.setItem(VISITOR_ID_KEY, cookieId!); } catch { /* optional storage */ }
      return cookieId!;
    }
    const stored = window.localStorage.getItem(VISITOR_ID_KEY)?.trim();
    if (valid(stored)) { cachedVisitorKey = stored!; return stored!; }
    cachedVisitorKey ??= generateVisitorKey();
    window.localStorage.setItem(VISITOR_ID_KEY, cachedVisitorKey);
  } catch { cachedVisitorKey ??= generateVisitorKey(); }
  return cachedVisitorKey!;
}

export function loadStoredVisitorTimers(): Record<string, VisitorOfferTimerRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VISITOR_TIMERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VisitorOfferTimerRecord>;
    if (!parsed || typeof parsed !== 'object') return {};
    const nowMs = Date.now();
    const out: Record<string, VisitorOfferTimerRecord> = {};
    for (const [offerId, rec] of Object.entries(parsed)) {
      if (!rec || !rec.expiresAt) continue;
      const expMs = Date.parse(rec.expiresAt);
      if (Number.isNaN(expMs)) continue;
      out[offerId] = {
        ...rec,
        offerId,
        expired: nowMs >= expMs,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStoredVisitorTimers(
  timers: Record<string, VisitorOfferTimerRecord>
): Record<string, VisitorOfferTimerRecord> {
  const existing = loadStoredVisitorTimers();
  const merged: Record<string, VisitorOfferTimerRecord> = { ...existing };
  const nowMs = Date.now();

  for (const [offerId, incoming] of Object.entries(timers)) {
    if (!incoming || !incoming.expiresAt) continue;
    const prev = existing[offerId];
    const incomingVer = incoming.timerVersion ?? 1;
    const prevVer = prev?.timerVersion ?? 1;
    const incomingExpMs = Date.parse(incoming.expiresAt);
    const prevExpMs = prev ? Date.parse(prev.expiresAt) : NaN;

    // Never restart or extend an existing countdown for the same campaign timerVersion.
    if (prev && prevVer === incomingVer && !Number.isNaN(prevExpMs)) {
      const earlierMs = Number.isNaN(incomingExpMs)
        ? prevExpMs
        : Math.min(prevExpMs, incomingExpMs);
      merged[offerId] = {
        offerId,
        timerVersion: prevVer,
        startedAt: prev.startedAt || incoming.startedAt,
        expiresAt: new Date(earlierMs).toISOString(),
        expired: nowMs >= earlierMs,
      };
    } else {
      merged[offerId] = {
        ...incoming,
        offerId,
        timerVersion: incomingVer,
        expired: Number.isNaN(incomingExpMs) ? true : nowMs >= incomingExpMs,
      };
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VISITOR_TIMERS_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage restrictions
    }
  }

  return merged;
}

const SCRATCH_CLAIM_STORAGE_KEY = 'ddst_scratch_claim_v2';
const SCRATCH_DISMISSED_STORAGE_KEY = 'ddst_scratch_dismissed_v2';
const SCRATCH_COOKIE_NAME = 'ddst_scratch_claim_v2';
const SCRATCH_DISMISS_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours if closed without scratching

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeCookieValue(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
      value
    )}; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}; Path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

export function loadStoredScratchClaim(): import('../types/offers').ScratchClaim | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(SCRATCH_CLAIM_STORAGE_KEY) || readCookieValue(SCRATCH_COOKIE_NAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as import('../types/offers').ScratchClaim;
    if (!parsed || !parsed.uniqueCode || !parsed.expiresAt || parsed.status !== 'active') {
      window.localStorage.removeItem(SCRATCH_CLAIM_STORAGE_KEY);
      writeCookieValue(SCRATCH_COOKIE_NAME, '', 0);
      return null;
    }
    const expMs = Date.parse(parsed.expiresAt);
    if (Number.isNaN(expMs) || Date.now() >= expMs) {
      window.localStorage.removeItem(SCRATCH_CLAIM_STORAGE_KEY);
      writeCookieValue(SCRATCH_COOKIE_NAME, '', 0);
      return null;
    }
    if (!window.localStorage.getItem(SCRATCH_CLAIM_STORAGE_KEY)) {
      window.localStorage.setItem(SCRATCH_CLAIM_STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredScratchClaim(
  claim: import('../types/offers').ScratchClaim | null
): void {
  if (typeof window === 'undefined') return;
  if (!claim || claim.status !== 'active' || Date.parse(claim.expiresAt) <= Date.now()) {
    try {
      window.localStorage.removeItem(SCRATCH_CLAIM_STORAGE_KEY);
    } catch {
      // Ignore
    }
    writeCookieValue(SCRATCH_COOKIE_NAME, '', 0);
    return;
  }
  const serialized = JSON.stringify(claim);
  try {
    window.localStorage.setItem(SCRATCH_CLAIM_STORAGE_KEY, serialized);
  } catch {
    // Ignore quota errors
  }
  const remSec = Math.max(10, Math.floor((Date.parse(claim.expiresAt) - Date.now()) / 1000));
  writeCookieValue(SCRATCH_COOKIE_NAME, serialized, remSec);
}

export function isScratchAutoPopupDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SCRATCH_DISMISSED_STORAGE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

export function markScratchAutoPopupDismissed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SCRATCH_DISMISSED_STORAGE_KEY,
      String(Date.now() + SCRATCH_DISMISS_COOLDOWN_MS)
    );
  } catch {
    // Ignore
  }
}


