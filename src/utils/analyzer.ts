import type {
  AnalysisResult,
  AnalysisWarning,
  DailySplit,
  DayLoad,
  ISODate,
  Severity,
  Task,
} from '../types';
import { addDays, diffDays, formatHours, formatLong, round1, toISO } from './date';
import { IMPORTANCE } from './constants';
import { isMulti, startDateOf } from './tasks';

/**
 * Deterministic, offline workload analyzer.
 * Pure function: same tasks + budget + time => same result. The UI recomputes it
 * (via useAnalysis) whenever tasks change, so it is always live.
 *
 * To add an LLM later, implement `AnalysisProvider` (see types) and pass it to
 * `useAnalysis(provider)` — it receives this result and returns extra advice lines.
 */
export interface AnalyzerInput {
  tasks: Task[];
  dailyBudgetHours: number;
  now: Date;
}

const WAKE_START = 7;
const WAKE_END = 23;
const SEV_RANK: Record<Severity, number> = { critical: 0, warn: 1, info: 2 };

/** Share of today's free-time budget still available (shrinks through the day). */
export function remainingFractionOfToday(now: Date): number {
  const h = now.getHours() + now.getMinutes() / 60;
  const f = (WAKE_END - Math.max(h, WAKE_START)) / (WAKE_END - WAKE_START);
  return Math.min(1, Math.max(0, f));
}

export function analyze({ tasks, dailyBudgetHours, now }: AnalyzerInput): AnalysisResult {
  const today = toISO(now);
  const budget = Math.max(0.5, dailyBudgetHours);
  const todayAvail = round1(budget * remainingFractionOfToday(now));
  const open = tasks.filter((t) => !t.completed);
  const overdue = open.filter((t) => t.dueDate < today);
  const warnings: AnalysisWarning[] = [];

  const effDue = (t: Task): ISODate => (t.dueDate < today ? today : t.dueDate);
  const availableThrough = (d: ISODate) => todayAvail + budget * diffDays(today, d);
  const windowLabel = (d: ISODate) => {
    const n = diffDays(today, d) + 1;
    return n <= 1 ? 'today' : `in the next ${n} days`;
  };
  const sumHours = (list: Task[]) => list.reduce((s, t) => s + t.estimatedHours, 0);

  // 1) Overdue / forgotten-task recovery
  if (overdue.length) {
    const hrs = sumHours(overdue);
    const names =
      overdue
        .slice(0, 3)
        .map((t) => `"${t.title}"`)
        .join(', ') + (overdue.length > 3 ? ` +${overdue.length - 3} more` : '');
    const critical = hrs > budget || overdue.some((t) => IMPORTANCE[t.importance].rank >= 2);
    warnings.push({
      id: 'overdue',
      severity: critical ? 'critical' : 'warn',
      title: `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} to recover`,
      detail:
        `${names} — ${formatHours(hrs)} of catch-up work. ` +
        (hrs > budget
          ? `That is more than a full day at your ${formatHours(budget)}/day budget: do the high-importance ones first and re-plan the rest.`
          : 'Move them to today and do the quickest first.'),
      taskIds: overdue.map((t) => t.id),
    });
  }

  // 2) Deadline feasibility: cumulative work due by each deadline vs. cumulative free time
  const byDeadline = new Map<ISODate, number>();
  for (const t of open) byDeadline.set(effDue(t), (byDeadline.get(effDue(t)) ?? 0) + t.estimatedHours);
  const deadlines = [...byDeadline.keys()].sort();
  let cum = 0;
  const violations: { date: ISODate; need: number; avail: number; ratio: number }[] = [];
  let firstTight: { date: ISODate; need: number; avail: number } | null = null;
  for (const d of deadlines) {
    cum += byDeadline.get(d) ?? 0;
    const avail = availableThrough(d);
    const ratio = avail > 0 ? cum / avail : Infinity;
    if (ratio > 1) violations.push({ date: d, need: cum, avail, ratio });
    else if (ratio > 0.85 && cum >= 1 && !firstTight) firstTight = { date: d, need: cum, avail };
  }
  if (violations.length) {
    const first = violations[0];
    const worst = violations.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    const picks = first.date === worst.date ? [first] : [first, worst];
    for (const v of picks) {
      warnings.push({
        id: `crunch-${v.date}`,
        severity: v.ratio > 1.3 ? 'critical' : 'warn',
        title: `Time crunch ${windowLabel(v.date)}`,
        detail:
          `You have ${formatHours(v.need)} of work due ${windowLabel(v.date)}, but only about ` +
          `${formatHours(v.avail)} of free time at ${formatHours(budget)}/day. ` +
          (todayAvail > 0
            ? "That's likely not enough time unless you start today."
            : "That's likely not enough time — plan extra hours or move something."),
        taskIds: open.filter((t) => effDue(t) <= v.date).map((t) => t.id),
      });
    }
  } else if (firstTight) {
    warnings.push({
      id: `tight-${firstTight.date}`,
      severity: 'warn',
      title: 'Tight schedule',
      detail:
        `${formatHours(firstTight.need)} of work is due ${windowLabel(firstTight.date)} against about ` +
        `${formatHours(firstTight.avail)} of free time. It fits, but with almost no slack — start early.`,
      taskIds: open.filter((t) => effDue(t) <= firstTight!.date).map((t) => t.id),
    });
  }

  // 3) Day-by-day projected load (work spread evenly across each task's window)
  const loads = new Map<ISODate, number>();
  for (const t of open) {
    const end = effDue(t);
    let start = startDateOf(t) < today ? today : startDateOf(t);
    if (start > end) start = end;
    const n = diffDays(start, end) + 1;
    for (let i = 0; i < n; i++) {
      const d = addDays(start, i);
      loads.set(d, (loads.get(d) ?? 0) + t.estimatedHours / n);
    }
  }
  const dayLoads: DayLoad[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, i);
    const hours = round1(loads.get(date) ?? 0);
    dayLoads.push({ date, hours, budget, over: hours > budget + 0.05 });
  }
  if (!violations.length) {
    dayLoads
      .filter((d) => d.over)
      .slice(0, 2)
      .forEach((d) =>
        warnings.push({
          id: `heavy-${d.date}`,
          severity: 'warn',
          title: `Heavy day: ${formatLong(d.date)}`,
          detail: `${formatHours(d.hours)} planned vs your ${formatHours(budget)} budget. Start some of it earlier or shift something.`,
          taskIds: [],
        }),
      );
  }

  // 4) Suggested daily split for multi-day projects
  const splits: DailySplit[] = [];
  for (const t of open) {
    if (!isMulti(t) || t.dueDate < today) continue;
    let first = startDateOf(t) > today ? startDateOf(t) : today;
    if (first === today && todayAvail <= 0) first = addDays(today, 1);
    if (first > t.dueDate) first = t.dueDate;
    const days = diffDays(first, t.dueDate) + 1;
    const per = Math.max(0.25, Math.round((t.estimatedHours / days) * 4) / 4);
    const overBudget = per > budget;
    splits.push({
      taskId: t.id,
      title: t.title,
      hoursPerDay: per,
      days,
      startDate: first,
      dueDate: t.dueDate,
      overBudget,
      text:
        `Spend ${formatHours(per)}/day over ${days} day${days > 1 ? 's' : ''}` +
        (first === today ? ', starting today' : `, starting ${formatLong(first)}`),
    });
    if (overBudget) {
      warnings.push({
        id: `split-${t.id}`,
        severity: 'warn',
        title: `"${t.title}" needs more than your daily budget`,
        detail: `It needs ~${formatHours(per)}/day for ${days} day${days > 1 ? 's' : ''}, above your ${formatHours(budget)}/day budget.`,
        taskIds: [t.id],
      });
    }
  }
  splits.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  // 5) Summary
  const weekEnd = addDays(today, 6);
  const needHours7 = round1(sumHours(open.filter((t) => effDue(t) <= weekEnd)));
  const availHours7 = round1(todayAvail + budget * 6);
  const loadPercent = availHours7 > 0 ? Math.round((needHours7 / availHours7) * 100) : needHours7 > 0 ? 999 : 0;

  const status: AnalysisResult['status'] = warnings.some((w) => w.severity === 'critical')
    ? 'overloaded'
    : warnings.some((w) => w.severity === 'warn')
      ? 'tight'
      : 'ok';

  const headline =
    open.length === 0
      ? 'All clear — nothing pending.'
      : status === 'ok'
        ? `On track — ${formatHours(needHours7)} due this week fits your ${formatHours(budget)}/day budget.`
        : status === 'tight'
          ? 'Heads up — your schedule is getting tight.'
          : "Time crunch — you likely can't finish everything on time.";

  warnings.sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity]);

  return {
    generatedAt: now.toISOString(),
    status,
    headline,
    warnings,
    splits,
    dayLoads,
    needHours7,
    availHours7,
    loadPercent,
    overdueCount: overdue.length,
  };
}
