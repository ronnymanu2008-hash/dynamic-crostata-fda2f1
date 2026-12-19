import type { ISODate } from '../types';

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Local-time YYYY-MM-DD (never uses UTC, so no off-by-one near midnight). */
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

export function atTime(date: ISODate, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = parseISO(date);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Cells for a month grid: leading/trailing nulls pad to full weeks. */
export function monthCells(year: number, month: number, weekStartsOn: 0 | 1): (ISODate | null)[] {
  const lead = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  const cells: (ISODate | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonth(year, month); d++) cells.push(toISO(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function weekdayLabels(weekStartsOn: 0 | 1): string[] {
  const base = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return [...base.slice(weekStartsOn), ...base.slice(0, weekStartsOn)];
}

export function formatLong(s: ISODate): string {
  return parseISO(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatFull(s: ISODate): string {
  return parseISO(s).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function relativeLabel(s: ISODate, today: ISODate): string {
  const n = diffDays(today, s);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n > 1) return `in ${n} days`;
  return `${-n} days ago`;
}

export function formatHours(h: number): string {
  if (h <= 0) return '0 min';
  if (h < 1) return `${Math.round(h * 60)} min`;
  const r = Math.round(h * 10) / 10;
  return `${r} hr${r === 1 ? '' : 's'}`;
}

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad2(m || 0)} ${h >= 12 ? 'PM' : 'AM'}`;
}

export const round1 = (x: number) => Math.round(x * 10) / 10;
