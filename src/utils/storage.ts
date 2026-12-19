import type { AppData, EffortType, Settings, Task } from '../types';
import { DEFAULT_COLOR } from './constants';
import { toISO } from './date';
import { uid } from './id';

const KEY = 'focusflow.v1';

export const DEFAULT_SETTINGS: Settings = {
  dailyBudgetHours: 4,
  notificationsEnabled: false,
  weekStartsOn: 0,
};

export const emptyData = (): AppData => ({
  version: 1,
  tasks: [],
  settings: { ...DEFAULT_SETTINGS },
  dismissedAlerts: [],
  firedAlerts: [],
});

const isISO = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const num = (v: unknown, def: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
function oneOf<T extends string>(v: unknown, list: readonly T[], def: T): T {
  return list.includes(v as T) ? (v as T) : def;
}
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-300) : [];

export function sanitizeTask(r: unknown): Task | null {
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;
  const title = o.title;
  const dueDate = o.dueDate;
  if (typeof title !== 'string' || !title.trim() || !isISO(dueDate)) return null;
  const nowIso = new Date().toISOString();
  const effort: EffortType = o.effort === 'multiday' ? 'multiday' : 'quick';
  const completed = o.completed === true;
  const dueTime = typeof o.dueTime === 'string' && /^\d{2}:\d{2}$/.test(o.dueTime) ? o.dueTime : '18:00';
  const color = typeof o.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.color) ? o.color : DEFAULT_COLOR;
  return {
    id: typeof o.id === 'string' && o.id ? o.id : uid(),
    title: title.trim().slice(0, 200),
    description: typeof o.description === 'string' ? o.description.slice(0, 2000) : '',
    dueDate,
    dueTime,
    estimatedHours: num(o.estimatedHours, 1, 0.25, 200),
    spanDays: effort === 'multiday' ? Math.round(num(o.spanDays, 2, 2, 60)) : 1,
    effort,
    color,
    importance: oneOf(o.importance, ['low', 'medium', 'high', 'critical'] as const, 'medium'),
    reminder: oneOf(o.reminder, ['auto', 'dayBefore', 'none'] as const, 'auto'),
    completed,
    completedAt: completed && typeof o.completedAt === 'string' ? o.completedAt : undefined,
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : nowIso,
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : nowIso,
  };
}

/** Validates arbitrary JSON into AppData. Throws a readable error for non-backups. */
export function parseData(text: string): AppData {
  const raw: unknown = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { tasks?: unknown }).tasks)) {
    throw new Error('This file is not a FocusFlow backup.');
  }
  const o = raw as Record<string, unknown>;
  const s = (o.settings ?? {}) as Record<string, unknown>;
  const tasks = (o.tasks as unknown[]).map(sanitizeTask).filter((t): t is Task => t !== null);
  return {
    version: 1,
    tasks,
    settings: {
      dailyBudgetHours: num(s.dailyBudgetHours, DEFAULT_SETTINGS.dailyBudgetHours, 0.5, 16),
      notificationsEnabled: s.notificationsEnabled === true,
      weekStartsOn: s.weekStartsOn === 1 ? 1 : 0,
    },
    dismissedAlerts: strArr(o.dismissedAlerts),
    firedAlerts: strArr(o.firedAlerts),
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseData(raw) : emptyData();
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or unavailable — keep running in memory */
  }
}

export function backupFileName(): string {
  return `focusflow-backup-${toISO(new Date())}.json`;
}

export function downloadBackup(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
