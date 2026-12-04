/** Date helpers that work on local calendar days as "YYYY-MM-DD" strings. */

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(key: string): number {
  return parseDateKey(key).getDay();
}

/** Monday-based week containing `key`: returns 7 date keys Mon…Sun. */
export function weekOf(key: string): string[] {
  const offset = (weekdayOf(key) + 6) % 7; // days since Monday
  const monday = addDays(key, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  return toDateKey(parseDateKey(key)) === key;
}

/** The current moment as an ISO timestamp (for createdAt, updatedAt, completedAt). */
export const nowIso = () => new Date().toISOString();
