import type { ReminderEvent, ReminderLevel, ReminderStage, Task } from '../types';
import { addDays, atTime, formatHours, formatTime } from './date';
import { isMulti, startDateOf } from './tasks';

function mk(
  task: Task,
  stage: ReminderStage,
  at: Date,
  level: ReminderLevel,
  title: string,
  body: string,
): ReminderEvent {
  return {
    id: `${task.id}:${stage}:${task.dueDate}:${task.dueTime}`,
    taskId: task.id,
    stage,
    at: at.toISOString(),
    level,
    title,
    body,
  };
}

/**
 * Effort-aware reminder schedule for one task.
 *  - Quick task:   evening before + a few hours before the deadline.
 *  - Multi-day:    start warning, halfway check-in, evening before, urgent final-day alert.
 *  - "dayBefore":  only the evening-before reminder.   - "none": nothing.
 * Events earlier than the task's last edit are dropped so editing never spams the past.
 */
export function buildReminders(task: Task): ReminderEvent[] {
  if (task.completed || task.reminder === 'none') return [];

  const due = atTime(task.dueDate, task.dueTime);
  const notBefore = new Date(task.updatedAt).getTime();
  const urgentish = task.importance === 'high' || task.importance === 'critical';
  const out: ReminderEvent[] = [];

  const dayBefore = mk(
    task,
    'dayBefore',
    atTime(addDays(task.dueDate, -1), '18:00'),
    isMulti(task) ? 'warn' : 'info',
    `Tomorrow: ${task.title}`,
    `Due tomorrow at ${formatTime(task.dueTime)} · about ${formatHours(task.estimatedHours)} of work.`,
  );

  if (task.reminder === 'dayBefore') {
    out.push(dayBefore);
  } else if (!isMulti(task)) {
    const lead = Math.min(5, Math.max(2, Math.ceil(task.estimatedHours) + 1));
    let at = new Date(due.getTime() - lead * 3600_000);
    const earliest = atTime(task.dueDate, '07:30');
    if (at < earliest) at = earliest;
    out.push(dayBefore);
    if (at.getTime() < due.getTime() - 15 * 60_000) {
      out.push(
        mk(
          task,
          'hoursBefore',
          at,
          urgentish ? 'urgent' : 'warn',
          `Due in a few hours: ${task.title}`,
          `Due today at ${formatTime(task.dueTime)}. Set aside ~${formatHours(task.estimatedHours)} and start now.`,
        ),
      );
    }
  } else {
    const span = task.spanDays;
    const start = startDateOf(task);
    const perDay = formatHours(task.estimatedHours / span);

    out.push(
      mk(
        task,
        'start',
        atTime(start, '09:00'),
        'warn',
        `Start today: ${task.title}`,
        `${span}-day project, about ${perDay}/day. Starting today keeps the deadline comfortable.`,
      ),
    );
    if (span >= 3) {
      const idx = Math.floor(span / 2);
      out.push(
        mk(
          task,
          'halfway',
          atTime(addDays(start, idx), '09:00'),
          'warn',
          `Halfway check-in: ${task.title}`,
          `Day ${idx + 1} of ${span} — you should be about ${Math.round((idx / span) * 100)}% done. Adjust if you're behind.`,
        ),
      );
    }
    out.push(dayBefore);
    let finalAt = atTime(task.dueDate, '08:00');
    if (finalAt >= due) finalAt = new Date(due.getTime() - 3600_000);
    out.push(
      mk(
        task,
        'final',
        finalAt,
        'urgent',
        `Final day: ${task.title}`,
        `Due today at ${formatTime(task.dueTime)}. Finish up and submit.`,
      ),
    );
  }

  return out.filter((e) => new Date(e.at).getTime() >= notBefore);
}

export function buildAllReminders(tasks: Task[]): ReminderEvent[] {
  return tasks
    .flatMap(buildReminders)
    .sort((a, b) => a.at.localeCompare(b.at));
}

const LEVEL_RANK: Record<ReminderLevel, number> = { info: 0, warn: 1, urgent: 2 };
const ALERT_WINDOW_MS = 20 * 3600_000;

/** Reminders that have already fired (in the last 20h), are not dismissed, and whose task is still open. */
export function activeAlerts(
  events: ReminderEvent[],
  now: number,
  dismissed: string[],
  tasks: Map<string, Task>,
): ReminderEvent[] {
  const gone = new Set(dismissed);
  return events
    .filter((e) => {
      const at = new Date(e.at).getTime();
      const t = tasks.get(e.taskId);
      return at <= now && at > now - ALERT_WINDOW_MS && !gone.has(e.id) && !!t && !t.completed;
    })
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.at.localeCompare(a.at));
}
