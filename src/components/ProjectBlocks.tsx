import type { ISODate, Task } from '../types';
import { useStore } from '../store/AppStore';
import { diffDays, formatHours, relativeLabel } from '../utils/date';
import { blocksOn, startDateOf } from '../utils/tasks';

/** Multi-day projects that need a work session on this date (even though they are due later). */
export default function ProjectBlocks({ date, onEdit }: { date: ISODate; onEdit: (t: Task) => void }) {
  const { tasks, today } = useStore();
  const blocks = blocksOn(tasks, date);
  if (!blocks.length) return null;
  return (
    <div className="space-y-2">
      {blocks.map((t) => {
        const day = diffDays(startDateOf(t), date) + 1;
        return (
          <button
            key={t.id}
            onClick={() => onEdit(t)}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-3 text-left"
          >
            <span className="h-8 w-1.5 shrink-0 rounded-full bg-blue-500" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-blue-900">Work on: {t.title}</span>
              <span className="block text-xs text-blue-800">
                ~{formatHours(t.estimatedHours / t.spanDays)} · day {day} of {t.spanDays} · due {relativeLabel(t.dueDate, today)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
