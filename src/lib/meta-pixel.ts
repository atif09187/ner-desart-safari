import { hasMarketingConsent } from './cookie-consent';

export const META_PIXEL_ID = '1163498373246722';

const META_PIXEL_SCRIPT_SRC = 'https://connect.facebook.net/en_US/fbevents.js';
const LEAD_DEDUPE_STORAGE_KEY = 'ddst_meta_lead_ids_v1';
const PURCHASE_DEDUPE_STORAGE_KEY = 'ddst_meta_purchase_ids_v1';
const MAX_STORED_DEDUPE_IDS = 100;
const CONTACT_DEDUPE_WINDOW_MS = 1500;

interface MetaPixelFn {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: MetaPixelFn;
  loaded: boolean;
  version: string;
}

declare global {
  interface Window {
    fbq?: MetaPixelFn;
    _fbq?: MetaPixelFn;
  }
}

export interface MetaViewContentInput {
  contentId: string;
  contentName: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  routeKey?: string;
}

export interface MetaInitiateCheckoutInput {
  contentIds: string[];
  contentName: string;
  contentCategory?: string;
  value: number;
  currency?: string;
  numItems?: number;
  routeKey?: string;
}

export interface MetaLeadInput {
  referenceId?: string;
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  leadType: 'booking' | 'whatsapp_inquiry' | 'contact_inquiry' | 'support_inquiry';
}

export interface MetaContactInput {
  method: 'whatsapp' | 'phone';
  target?: string;
  sourcePath?: string;
}

export interface MetaPurchaseInput {
  transactionId: string;
  contentIds: string[];
  contentName: string;
  value: number;
  currency?: string;
  numItems?: number;
  /** Must be strictly true only after verified payment confirmation. */
  paymentConfirmed: boolean;
}

let pixelInitialized = false;
let scriptInjected = false;
let lastPageViewKey: string | null = null;
let lastViewContentKey: string | null = null;
let lastInitiateCheckoutKey: string | null = null;
let lastContactClick: { key: string; timestamp: number } | null = null;
let contactListenerCount = 0;
let activeContactListener: ((event: MouseEvent) => void) | null = null;

const firedLeadIds = new Set<string>();
const firedPurchaseIds = new Set<string>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function getCurrentPathname(): string {
  if (!isBrowser()) return '';
  return window.location.pathname || '';
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function normalizeRouteKey(routePath?: string): string {
  if (routePath) return routePath;
  if (!isBrowser()) return '/';
  return `${window.location.pathname || '/'}${window.location.search || ''}`;
}

function readStoredIds(storage: Storage | null, key: string): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
      : [];
  } catch {
    return [];
  }
}

function writeStoredId(storage: Storage | null, key: string, id: string): void {
  if (!storage) return;
  try {
    const existing = readStoredIds(storage, key);
    if (existing.includes(id)) return;
    const next = [...existing, id].slice(-MAX_STORED_DEDUPE_IDS);
    storage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function getSafeStorage(kind: 'session' | 'local'): Storage | null {
  if (!isBrowser()) return null;
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

function hasFiredLead(id: string): boolean {
  if (firedLeadIds.has(id)) return true;
  const stored = readStoredIds(getSafeStorage('session'), LEAD_DEDUPE_STORAGE_KEY);
  if (stored.includes(id)) {
    firedLeadIds.add(id);
    return true;
  }
  return false;
}

function markLeadFired(id: string): void {
  firedLeadIds.add(id);
  writeStoredId(getSafeStorage('session'), LEAD_DEDUPE_STORAGE_KEY, id);
}

function hasFiredPurchase(id: string): boolean {
  if (firedPurchaseIds.has(id)) return true;
  const stored = readStoredIds(getSafeStorage('local'), PURCHASE_DEDUPE_STORAGE_KEY);
  if (stored.includes(id)) {
    firedPurchaseIds.add(id);
    return true;
  }
  return false;
}

function markPurchaseFired(id: string): void {
  firedPurchaseIds.add(id);
  writeStoredId(getSafeStorage('local'), PURCHASE_DEDUPE_STORAGE_KEY, id);
}

function ensureFbqStub(): MetaPixelFn | null {
  if (!isBrowser()) return null;
  if (typeof window.fbq === 'function') {
    return window.fbq;
  }

  const stub = function (...args: unknown[]) {
    if (stub.callMethod) {
      stub.callMethod(...args);
    } else {
      stub.queue.push(args);
    }
  } as MetaPixelFn;

  stub.push = stub;
  stub.loaded = true;
  stub.version = '2.0';
  stub.queue = [];

  window.fbq = stub;
  if (!window._fbq) {
    window._fbq = stub;
  }
  return stub;
}

function injectMetaPixelScript(): void {
  if (!isBrowser() || scriptInjected) return;
  const existing = document.querySelector(
    `script[data-meta-pixel-id="${META_PIXEL_ID}"], script[src="${META_PIXEL_SCRIPT_SRC}"]`
  );
  if (existing) {
    scriptInjected = true;
    return;
  }

  const script = document.createElement('script');
  script.async = true;
  script.src = META_PIXEL_SCRIPT_SRC;
  script.dataset.metaPixelId = META_PIXEL_ID;

  const firstScript = document.getElementsByTagName('script')[0];
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
  scriptInjected = true;
}

function canTrack(routePath?: string): boolean {
  if (!isBrowser()) return false;
  if (!hasMarketingConsent()) return false;
  const pathname = routePath ? routePath.split('?')[0].split('#')[0] : getCurrentPathname();
  if (isAdminPath(pathname)) return false;
  return true;
}

function callFbq(
  command: 'track' | 'consent' | 'init',
  ...args: unknown[]
): boolean {
  try {
    const fbq = window.fbq;
    if (typeof fbq !== 'function') return false;
    fbq(command, ...args);
    return true;
  } catch {
    return false;
  }
}

export function initMetaPixel(): boolean {
  if (!canTrack()) return false;

  const fbq = ensureFbqStub();
  if (!fbq) return false;

  injectMetaPixelScript();

  if (!pixelInitialized) {
    callFbq('consent', 'grant');
    callFbq('init', META_PIXEL_ID);
    pixelInitialized = true;
    return true;
  }

  callFbq('consent', 'grant');
  return true;
}

export function revokeMetaPixelConsent(): void {
  lastPageViewKey = null;
  lastViewContentKey = null;
  lastInitiateCheckoutKey = null;
  if (isBrowser() && typeof window.fbq === 'function') {
    callFbq('consent', 'revoke');
  }
}

export function trackMetaPageView(routePath?: string): boolean {
  const key = normalizeRouteKey(routePath);
  if (!canTrack(key)) return false;
  if (lastPageViewKey === key) return false;
  if (!initMetaPixel()) return false;

  const sent = callFbq('track', 'PageView');
  if (sent) {
    lastPageViewKey = key;
  }
  return sent;
}

export function trackMetaViewContent(input: MetaViewContentInput): boolean {
  const routeKey = normalizeRouteKey(input.routeKey);
  if (!canTrack(routeKey)) return false;
  if (!input.contentId || !input.contentName) return false;

  const dedupeKey = `${routeKey}::${input.contentId}`;
  if (lastViewContentKey === dedupeKey) return false;
  if (!initMetaPixel()) return false;

  const payload: Record<string, unknown> = {
    content_type: 'product',
    content_ids: [input.contentId],
    content_name: input.contentName,
  };
  if (input.contentCategory) {
    payload.content_category = input.contentCategory;
  }
  if (typeof input.value === 'number' && Number.isFinite(input.value) && input.value > 0) {
    payload.value = Math.round(input.value * 100) / 100;
    payload.currency = input.currency || 'AED';
  }

  const sent = callFbq('track', 'ViewContent', payload);
  if (sent) {
    lastViewContentKey = dedupeKey;
  }
  return sent;
}

export function trackMetaInitiateCheckout(input: MetaInitiateCheckoutInput): boolean {
  const routeKey = normalizeRouteKey(input.routeKey);
  if (!canTrack(routeKey)) return false;
  if (!input.contentIds.length || !input.contentName) return false;

  const dedupeKey = `${routeKey.split('?')[0]}::${input.contentIds.join(',')}`;
  if (lastInitiateCheckoutKey === dedupeKey) return false;
  if (!initMetaPixel()) return false;

  const payload: Record<string, unknown> = {
    content_type: 'product',
    content_ids: input.contentIds,
    content_name: input.contentName,
    num_items: input.numItems ?? 1,
    currency: input.currency || 'AED',
  };
  if (input.contentCategory) {
    payload.content_category = input.contentCategory;
  }
  if (typeof input.value === 'number' && Number.isFinite(input.value) && input.value >= 0) {
    payload.value = Math.round(input.value * 100) / 100;
  }

  const sent = callFbq('track', 'InitiateCheckout', payload);
  if (sent) {
    lastInitiateCheckoutKey = dedupeKey;
  }
  return sent;
}

export function resetMetaCheckoutDedupe(): void {
  lastInitiateCheckoutKey = null;
}

export function resetMetaViewContentDedupe(): void {
  lastViewContentKey = null;
}

export function trackMetaLead(input: MetaLeadInput): boolean {
  if (!canTrack()) return false;

  const dedupeId = input.referenceId
    ? `${input.leadType}:${input.referenceId.trim()}`
    : '';
  if (dedupeId && hasFiredLead(dedupeId)) return false;
  if (!initMetaPixel()) return false;

  const payload: Record<string, unknown> = {
    content_category: input.contentCategory || input.leadType,
  };
  if (input.contentName) {
    payload.content_name = input.contentName;
  }
  if (typeof input.value === 'number' && Number.isFinite(input.value) && input.value >= 0) {
    payload.value = Math.round(input.value * 100) / 100;
    payload.currency = input.currency || 'AED';
  }

  const options = input.referenceId ? { eventID: `lead_${input.referenceId.trim()}` } : undefined;
  const sent = options
    ? callFbq('track', 'Lead', payload, options)
    : callFbq('track', 'Lead', payload);

  if (sent && dedupeId) {
    markLeadFired(dedupeId);
  }
  return sent;
}

export function trackMetaContact(input: MetaContactInput): boolean {
  if (!canTrack(input.sourcePath)) return false;

  const target = (input.target || '').trim();
  const dedupeKey = `${input.method}::${target}`;
  const now = Date.now();
  if (
    lastContactClick &&
    lastContactClick.key === dedupeKey &&
    now - lastContactClick.timestamp < CONTACT_DEDUPE_WINDOW_MS
  ) {
    return false;
  }
  if (!initMetaPixel()) return false;

  const payload: Record<string, unknown> = {
    content_name: input.method === 'whatsapp' ? 'WhatsApp Click' : 'Phone Call Click',
    content_category: input.method,
  };

  const sent = callFbq('track', 'Contact', payload);
  if (sent) {
    lastContactClick = { key: dedupeKey, timestamp: now };
  }
  return sent;
}

/**
 * Strictly gated Purchase event.
 * Never fires for unpaid bookings or WhatsApp inquiries — only when paymentConfirmed === true.
 */
export function trackMetaPurchase(input: MetaPurchaseInput): boolean {
  if (input.paymentConfirmed !== true) return false;
  const transactionId = (input.transactionId || '').trim();
  if (!transactionId) return false;
  if (!Number.isFinite(input.value) || input.value <= 0) return false;
  if (!canTrack()) return false;
  if (hasFiredPurchase(transactionId)) return false;
  if (!initMetaPixel()) return false;

  const payload: Record<string, unknown> = {
    content_type: 'product',
    content_ids: input.contentIds,
    content_name: input.contentName,
    value: Math.round(input.value * 100) / 100,
    currency: input.currency || 'AED',
    num_items: input.numItems ?? 1,
    order_id: transactionId,
  };

  const sent = callFbq('track', 'Purchase', payload, { eventID: `purchase_${transactionId}` });
  if (sent) {
    markPurchaseFired(transactionId);
  }
  return sent;
}

function classifyContactHref(rawHref: string): 'whatsapp' | 'phone' | null {
  const href = rawHref.trim().toLowerCase();
  if (!href) return null;
  if (href.startsWith('tel:')) return 'phone';
  if (
    href.includes('wa.me/') ||
    href.includes('api.whatsapp.com/') ||
    href.startsWith('whatsapp://')
  ) {
    return 'whatsapp';
  }
  return null;
}

export function installMetaContactClickListener(): () => void {
  if (!isBrowser()) return () => {};

  if (!activeContactListener) {
    activeContactListener = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      const method = classifyContactHref(href);
      if (!method) return;
      trackMetaContact({
        method,
        target: href,
        sourcePath: getCurrentPathname(),
      });
    };
    document.addEventListener('click', activeContactListener, true);
  }

  contactListenerCount += 1;

  let cleanedUp = false;
  return () => {
    if (cleanedUp) return;
    cleanedUp = true;
    contactListenerCount = Math.max(0, contactListenerCount - 1);
    if (contactListenerCount === 0 && activeContactListener) {
      document.removeEventListener('click', activeContactListener, true);
      activeContactListener = null;
    }
  };
}
