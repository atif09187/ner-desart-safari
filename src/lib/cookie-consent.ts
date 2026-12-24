export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_STORAGE_KEY = 'ddst_cookie_consent_v1';

const CONSENT_CHANGED_EVENT = 'ddst:cookie-consent-changed';
const OPEN_PREFERENCES_EVENT = 'ddst:open-cookie-preferences';

export interface CookieConsentState {
  version: number;
  necessary: true;
  marketing: boolean;
  updatedAt: string;
}

let memoryConsentFallback: CookieConsentState | null = null;

function isValidConsentRecord(value: unknown): value is CookieConsentState {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<CookieConsentState>;
  return (
    record.version === COOKIE_CONSENT_VERSION &&
    record.necessary === true &&
    typeof record.marketing === 'boolean' &&
    typeof record.updatedAt === 'string' &&
    record.updatedAt.length > 0
  );
}

export function getCookieConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return memoryConsentFallback;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return memoryConsentFallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidConsentRecord(parsed)) return null;
    memoryConsentFallback = parsed;
    return parsed;
  } catch {
    return memoryConsentFallback;
  }
}

export function hasMarketingConsent(): boolean {
  return getCookieConsent()?.marketing === true;
}

export function setCookieConsent(marketing: boolean): CookieConsentState {
  const next: CookieConsentState = {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    marketing: Boolean(marketing),
    updatedAt: new Date().toISOString(),
  };

  memoryConsentFallback = next;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep in-memory state if storage is restricted
    }
    window.dispatchEvent(new CustomEvent<CookieConsentState>(CONSENT_CHANGED_EVENT, { detail: next }));
  }

  return next;
}

export function subscribeCookieConsent(
  listener: (state: CookieConsentState | null) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleConsentEvent = (event: Event) => {
    const customEvent = event as CustomEvent<CookieConsentState>;
    listener(customEvent.detail ?? getCookieConsent());
  };

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== COOKIE_CONSENT_STORAGE_KEY) return;
    memoryConsentFallback = null;
    listener(getCookieConsent());
  };

  window.addEventListener(CONSENT_CHANGED_EVENT, handleConsentEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener(CONSENT_CHANGED_EVENT, handleConsentEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}

export function openCookiePreferences(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_PREFERENCES_EVENT));
}

export function subscribeCookiePreferencesOpen(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN_PREFERENCES_EVENT, listener);
  return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, listener);
}
