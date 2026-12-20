export function normalizeOrigin(raw?: string | null): string {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export function getRuntimeSiteUrl(explicitUrl?: string | null): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return normalizeOrigin(window.location.origin);
  }
  const envViteSite =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL
      : undefined;
  const envNodeSite =
    typeof process !== 'undefined' ? process.env?.SITE_URL || process.env?.VITE_SITE_URL : undefined;
  const vercelUrl =
    typeof process !== 'undefined' && process.env?.VERCEL_URL
      ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//i, '')}`
      : undefined;

  return (
    normalizeOrigin(explicitUrl) ||
    normalizeOrigin(envViteSite) ||
    normalizeOrigin(envNodeSite) ||
    normalizeOrigin(vercelUrl) ||
    ''
  );
}

export function resolveAbsoluteSiteUrl(pathOrUrl: string, explicitOrigin?: string | null): string {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return explicitOrigin ? normalizeOrigin(explicitOrigin) : '/';
  if (/^https?:\/\//i.test(raw)) return raw;
  const origin = normalizeOrigin(explicitOrigin) || getRuntimeSiteUrl();
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return origin ? `${origin}${normalizedPath}` : normalizedPath;
}

export function getRequestOrigin(req: {
  protocol?: string;
  headers?: Record<string, string | string[] | undefined>;
  get?: (name: string) => string | undefined;
}): string {
  const forwardedProto = req.headers?.['x-forwarded-proto'];
  const protoRaw = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : typeof forwardedProto === 'string'
    ? forwardedProto.split(',')[0]
    : req.protocol || 'https';
  const proto = protoRaw?.trim().toLowerCase() === 'http' ? 'http' : 'https';

  const forwardedHost = req.headers?.['x-forwarded-host'];
  const hostRaw = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : typeof forwardedHost === 'string'
    ? forwardedHost.split(',')[0]
    : req.get?.('host') || req.headers?.host;
  const host = (Array.isArray(hostRaw) ? hostRaw[0] : hostRaw || '').trim();

  if (host && /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(host)) {
    return `${proto}://${host}`;
  }

  return getRuntimeSiteUrl();
}
