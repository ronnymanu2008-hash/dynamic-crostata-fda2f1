import type { ISODate, Task } from '../types';
import { useStore } from '../store/AppStore';
import { formatHours, formatLong } from '../utils/date';
import { isMulti, startDateOf, tasksDueOn } from '../utils/tasks';
import Icon from './Icon';
import TaskList from './TaskList';

interface Props {
  variant?: 'full' | 'compact';
  onEdit: (task: Task) => void;
  onOpenDay: (date: ISODate) => void;
}

/** "Tomorrow's Focus": everything due tomorrow plus projects that must start tomorrow. */
export default function TomorrowBanner({ variant = 'full', onEdit, onOpenDay }: Props) {
  const { tasks, tomorrow } = useStore();
  const due = tasksDueOn(tasks, tomorrow);
  const open = due.filter((t) => !t.completed);
  const starting = tasks.filter((t) => isMulti(t) && !t.completed && startDateOf(t) === tomorrow);
  const hours = open.reduce((s, t) => s + t.estimatedHours, 0);

  if (variant === 'compact') {
    return (
      <button
        onClick={() => onOpenDay(tomorrow)}
        className="flex min-h-[44px] w-full items-center gap-2 rounded-xl bg-indigo-600 px-3 text-left text-sm font-medium text-white"
      >
        <Icon name="clock" size={18} />
        <span className="flex-1">
          Tomorrow:{' '}
          {open.length
            ? `${open.length} task${open.length > 1 ? 's' : ''} · ${formatHours(hours)}`
            : 'nothing due'}
          {starting.length ? ` · ${starting.length} to start` : ''}
        </span>
        <Icon name="right" size={18} />
      </button>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Tomorrow's Focus</h2>
          <span className="text-xs opacity-90">{formatLong(tomorrow)}</span>
        </div>
        <p className="text-sm opacity-90">
          {open.length
            ? `${open.length} task${open.length > 1 ? 's' : ''} due · about ${formatHours(hours)} of work`
            : due.length
              ? 'Everything due tomorrow is already done.'
              : 'Nothing due tomorrow.'}
        </p>
      </div>
      <div className="space-y-3 p-3">
        {starting.length > 0 && (
          <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <div className="font-semibold">Start tomorrow</div>
            {starting.map((t) => (
              <div key={t.id}>
                • {t.title} — {t.spanDays}-day project, ~{formatHours(t.estimatedHours / t.spanDays)}/day
              </div>
            ))}
          </div>
        )}
        <TaskList tasks={due} onEdit={onEdit} empty="You're free tomorrow — a good day to get ahead." />
        <button className="btn btn-soft w-full" onClick={() => onOpenDay(tomorrow)}>
          Open tomorrow
        </button>
      </div>
    </section>
  );
}
