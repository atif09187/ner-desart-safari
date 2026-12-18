// ============================================================================
// Dubai Timezone (Asia/Dubai = UTC+4, no daylight savings) Utilities
// ============================================================================

export const DUBAI_TIMEZONE = 'Asia/Dubai';

export interface DubaiCountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getDubaiDateIso(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DUBAI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getDubaiLocalInputValue(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DUBAI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;

  if (!year || !month || !day || !hour || !minute) return '';
  const normalizedHour = hour === '24' ? '00' : hour;
  return `${year}-${month}-${day}T${normalizedHour}:${minute}`;
}

/**
 * Parses either:
 * - "YYYY-MM-DD" (treated as start/end of day in Asia/Dubai UTC+4)
 * - "YYYY-MM-DDTHH:mm" without offset (treated strictly as Asia/Dubai UTC+4)
 * - Full ISO timestamp with Z or +/- offset
 */
export function parseDubaiTimestampMs(
  value?: string | null,
  boundary: 'start' | 'end' = 'start'
): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const timeSuffix = boundary === 'end' ? '23:59:59.999+04:00' : '00:00:00.000+04:00';
    const ms = Date.parse(`${trimmed}T${timeSuffix}`);
    return Number.isNaN(ms) ? null : ms;
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const normalized = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
    const ms = Date.parse(`${normalized}+04:00`);
    return Number.isNaN(ms) ? null : ms;
  }

  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : ms;
}

export function getDubaiIsoWeekday(isoDate: string): number {
  const ms = parseDubaiTimestampMs(isoDate, 'start');
  if (ms === null) return 1;
  // Convert to UTC+4 day-of-week cleanly
  const shifted = new Date(ms + 4 * 60 * 60 * 1000);
  const utcDay = shifted.getUTCDay(); // 0=Sun..6=Sat
  return utcDay === 0 ? 7 : utcDay; // ISO 1=Mon..7=Sun
}

export function getDubaiCountdownParts(
  endAt?: string | null,
  nowMs = Date.now()
): DubaiCountdownParts | null {
  const endMs = parseDubaiTimestampMs(endAt, 'end');
  if (endMs === null) return null;
  const diff = endMs - nowMs;
  if (diff <= 0) return null;

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function formatDubaiDateTimeLabel(isoOrNull?: string | null): string {
  if (!isoOrNull) return 'Always open';
  const ms = parseDubaiTimestampMs(isoOrNull, 'start');
  if (ms === null) return isoOrNull;

  return (
    new Intl.DateTimeFormat('en-GB', {
      timeZone: DUBAI_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms)) + ' GST'
  );
}

export function durationToMs(
  value?: number | null,
  unit?: 'seconds' | 'minutes' | 'hours' | 'days' | null
): number {
  const numeric = Math.max(0, Number(value) || 0);
  if (numeric <= 0) return 0;
  switch (unit) {
    case 'seconds':
      return numeric * 1000;
    case 'minutes':
      return numeric * 60 * 1000;
    case 'hours':
      return numeric * 60 * 60 * 1000;
    case 'days':
      return numeric * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}
