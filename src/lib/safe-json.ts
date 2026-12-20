export async function readJsonSafe<T = Record<string, unknown>>(
  resp: Response
): Promise<{ data: T | null; isJson: boolean; rawText: string }> {
  const rawText = await resp.text().catch(() => '');
  if (!rawText) {
    return { data: null, isJson: false, rawText: '' };
  }

  const trimmed = rawText.trim();
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  const looksJson =
    contentType.includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (!looksJson) {
    return { data: null, isJson: false, rawText: trimmed };
  }

  try {
    return { data: JSON.parse(trimmed) as T, isJson: true, rawText: trimmed };
  } catch {
    return { data: null, isJson: false, rawText: trimmed };
  }
}

export function extractApiErrorMessage(
  data: unknown,
  fallback = 'Service temporarily unavailable. Please try again.'
): string {
  if (data && typeof data === 'object' && 'error' in data) {
    const err = (data as { error?: unknown }).error;
    if (typeof err === 'string' && err.trim()) {
      return err.trim();
    }
  }
  return fallback;
}
