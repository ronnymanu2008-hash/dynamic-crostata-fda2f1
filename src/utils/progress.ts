import type { ISODate, Task } from '../types';
import { addDays, pad2, toISO } from './date';

export function completionForDate(tasks: Task[], date: ISODate) {
  const due = tasks.filter((t) => t.dueDate === date);
  return { done: due.filter((t) => t.completed).length, total: due.length };
}

export function completionForMonth(tasks: Task[], year: number, month: number) {
  const prefix = `${year}-${pad2(month + 1)}-`;
  const due = tasks.filter((t) => t.dueDate.startsWith(prefix));
  return { done: due.filter((t) => t.completed).length, total: due.length };
}

/** Consecutive days (ending today, or yesterday if nothing done yet today) with at least one completion. */
export function computeStreak(tasks: Task[], today: ISODate): number {
  const days = new Set<ISODate>();
  for (const t of tasks) if (t.completed && t.completedAt) days.add(toISO(new Date(t.completedAt)));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
