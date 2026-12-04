// Dates in the campaign follow Eastern time: dailies reset at midnight Eastern.
// A "day key" is a YYYY-MM-DD string for an Eastern calendar day.

export const TZ = 'America/New_York';

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

export function dayKey(d: Date | string = new Date()): string {
  return fmt.format(typeof d === 'string' ? new Date(d) : d);
}

function toUtc(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(key: string, n: number): string {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86400000);
}

/** Monday of the week containing this day. */
export function weekStart(key: string): string {
  const dow = toUtc(key).getUTCDay(); // 0 Sunday
  return addDays(key, -((dow + 6) % 7));
}

export function prettyDay(key: string): string {
  return toUtc(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return prettyDay(dayKey(iso));
}
