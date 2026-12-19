import type { DayColor, ISODate, Task, TaskDraft } from '../types';
import { addDays, diffDays } from './date';
import { CATEGORY_COLORS, IMPORTANCE } from './constants';

export function makeDraft(date: ISODate, overrides: Partial<TaskDraft> = {}): TaskDraft {
  return {
    title: '',
    description: '',
    dueDate: date,
    dueTime: '18:00',
    estimatedHours: 1,
    spanDays: 1,
    effort: 'quick',
    color: CATEGORY_COLORS[0].hex,
    importance: 'medium',
    reminder: 'auto',
    ...overrides,
  };
}

export const isMulti = (t: Task) => t.effort === 'multiday' && t.spanDays >= 2;

export const startDateOf = (t: Task): ISODate => addDays(t.dueDate, -(Math.max(1, t.spanDays) - 1));

export const tasksDueOn = (tasks: Task[], date: ISODate) => tasks.filter((t) => t.dueDate === date);

/** Open multi-day projects whose work window includes `date` (before the due date). */
export const blocksOn = (tasks: Task[], date: ISODate) =>
  tasks.filter((t) => isMulti(t) && !t.completed && startDateOf(t) <= date && date < t.dueDate);

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      IMPORTANCE[b.importance].rank - IMPORTANCE[a.importance].rank ||
      a.dueTime.localeCompare(b.dueTime) ||
      a.title.localeCompare(b.title),
  );
}

/**
 * Colour rules for a task's due date:
 *  red   = overdue, high/critical importance, or a tight deadline (due within 2 days, 2h+ of work)
 *  green = completed, or a low-stress quick task
 *  blue  = normal / in-progress / multi-day project
 */
export function classifyTask(t: Task, today: ISODate): DayColor {
  if (t.completed) return 'green';
  const d = diffDays(today, t.dueDate);
  if (d < 0) return 'red';
  if (t.importance === 'high' || t.importance === 'critical') return 'red';
  if (d <= 2 && t.estimatedHours >= 2) return 'red';
  if (t.effort === 'multiday' || t.importance === 'medium') return 'blue';
  return 'green';
}

export function buildCalendarIndex(tasks: Task[], today: ISODate): Map<ISODate, Set<DayColor>> {
  const map = new Map<ISODate, Set<DayColor>>();
  const add = (date: ISODate, c: DayColor) => {
    const s = map.get(date) ?? new Set<DayColor>();
    s.add(c);
    map.set(date, s);
  };
  for (const t of tasks) {
    add(t.dueDate, classifyTask(t, today));
    if (isMulti(t)) {
      const start = startDateOf(t);
      for (let i = 0; i < diffDays(start, t.dueDate); i++) add(addDays(start, i), t.completed ? 'green' : 'blue');
    }
  }
  return map;
}

export const COLOR_ORDER: DayColor[] = ['red', 'blue', 'green'];
