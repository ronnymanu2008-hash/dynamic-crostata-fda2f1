import { useStore } from '../store/AppStore';
import { addDays, relativeLabel } from '../utils/date';
import { sortTasks } from '../utils/tasks';

/** Auto-carryover: unfinished past tasks with a one-tap "Move to Today". */
export default function CarryoverCard() {
  const { tasks, today, moveTasks } = useStore();
  const overdue = sortTasks(tasks.filter((t) => !t.completed && t.dueDate < today));
  if (!overdue.length) return null;

  const yesterday = addDays(today, -1);
  const fromYesterday = overdue.filter((t) => t.dueDate === yesterday).length;
  const heading = fromYesterday
    ? `${fromYesterday} unfinished from yesterday`
    : `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`;

  return (
    <section className="rounded-2xl border border-red-200 bg-red-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-red-900">{heading}</h2>
          {fromYesterday > 0 && overdue.length > fromYesterday && (
            <p className="text-xs text-red-800">+ {overdue.length - fromYesterday} older overdue</p>
          )}
        </div>
        <button className="btn btn-primary shrink-0" onClick={() => moveTasks(overdue.map((t) => t.id), today)}>
          Move all
        </button>
      </div>
      <ul className="mt-2 space-y-2">
        {overdue.map((t) => (
          <li key={t.id} className="flex items-center gap-2 rounded-xl bg-white p-2">
            <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: t.color }} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{t.title}</div>
              <div className="text-xs text-slate-500">Was due {relativeLabel(t.dueDate, today).toLowerCase()}</div>
            </div>
            <button className="btn btn-soft shrink-0" onClick={() => moveTasks([t.id], today)}>
              Move to Today
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
