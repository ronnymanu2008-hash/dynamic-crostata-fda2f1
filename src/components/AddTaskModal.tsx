import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { EffortType, Importance, ISODate, ReminderRule, Task, TaskDraft } from '../types';
import { useStore } from '../store/AppStore';
import { CATEGORY_COLORS, IMPORTANCE, IMPORTANCE_ORDER } from '../utils/constants';
import { addDays, formatHours, formatLong } from '../utils/date';
import { makeDraft } from '../utils/tasks';
import Sheet from './Sheet';

interface FormState {
  title: string;
  description: string;
  dueDate: ISODate;
  dueTime: string;
  effort: EffortType;
  hours: string;
  span: string;
  color: string;
  importance: Importance;
  reminder: ReminderRule;
}

const blank = (date: ISODate): FormState => fromDraft(makeDraft(date));

function fromDraft(d: TaskDraft): FormState {
  return {
    title: d.title,
    description: d.description,
    dueDate: d.dueDate,
    dueTime: d.dueTime,
    effort: d.effort,
    hours: String(d.estimatedHours),
    span: String(Math.max(d.spanDays, d.effort === 'multiday' ? 2 : 1)),
    color: d.color,
    importance: d.importance,
    reminder: d.reminder,
  };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Task to edit; omit/null to create. */
  task?: Task | null;
  defaultDate: ISODate;
}

export default function AddTaskModal({ open, onClose, task, defaultDate }: Props) {
  const { addTask, updateTask } = useStore();
  const [f, setF] = useState<FormState>(() => blank(defaultDate));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setF(task ? fromDraft(task) : blank(defaultDate));
      setError('');
    }
  }, [open, task, defaultDate]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const multi = f.effort === 'multiday';
  const hours = Math.min(200, Math.max(0.25, parseFloat(f.hours) || 1));
  const span = multi ? Math.min(60, Math.max(2, Math.round(parseFloat(f.span) || 2))) : 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) {
      setError('Please enter a title.');
      return;
    }
    const draft: TaskDraft = {
      title: f.title.trim(),
      description: f.description.trim(),
      dueDate: f.dueDate,
      dueTime: f.dueTime || '18:00',
      estimatedHours: hours,
      spanDays: span,
      effort: f.effort,
      color: f.color,
      importance: f.importance,
      reminder: f.reminder,
    };
    if (task) updateTask(task.id, draft);
    else addTask(draft);
    onClose();
  };

  const reminderHint =
    f.reminder === 'none'
      ? 'No reminders for this task.'
      : f.reminder === 'dayBefore'
        ? 'One reminder the evening before (6 PM).'
        : multi
          ? 'Start warning, halfway check-in, evening-before alert and an urgent final-day alert.'
          : 'Evening before, plus a reminder a few hours before the deadline.';

  return (
    <Sheet open={open} onClose={onClose} title={task ? 'Edit task' : 'New task'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title">
          <input
            className="input"
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Physics assignment"
            autoFocus={!task}
            maxLength={200}
          />
        </Field>
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <Field label="Description">
          <textarea
            className="input min-h-[80px]"
            value={f.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Optional notes"
            maxLength={2000}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Due date">
            <input type="date" className="input" value={f.dueDate} onChange={(e) => set('dueDate', e.target.value || defaultDate)} />
          </Field>
          <Field label="Due time">
            <input type="time" className="input" value={f.dueTime} onChange={(e) => set('dueTime', e.target.value)} />
          </Field>
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-700">Effort type</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['quick', 'Quick Task'],
                ['multiday', 'Multi-Day Project'],
              ] as const
            ).map(([val, label]) => (
              <button
                type="button"
                key={val}
                className={`chip ${f.effort === val ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'}`}
                aria-pressed={f.effort === val}
                onClick={() => {
                  set('effort', val);
                  if (val === 'multiday' && (parseFloat(f.span) || 1) < 2) set('span', '3');
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Estimated duration — total hours of work">
          <input
            type="number"
            inputMode="decimal"
            min={0.25}
            step={0.25}
            className="input"
            value={f.hours}
            onChange={(e) => set('hours', e.target.value)}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {[0.5, 1, 2, 4, 8].map((h) => (
              <button type="button" key={h} className="chip border-slate-300 bg-white" onClick={() => set('hours', String(h))}>
                {formatHours(h)}
              </button>
            ))}
          </div>
        </Field>

        {multi && (
          <Field label="Spread over (days)">
            <input
              type="number"
              inputMode="numeric"
              min={2}
              max={60}
              className="input"
              value={f.span}
              onChange={(e) => set('span', e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {[2, 3, 4, 5, 7, 14].map((d) => (
                <button type="button" key={d} className="chip border-slate-300 bg-white" onClick={() => set('span', String(d))}>
                  {d} days
                </button>
              ))}
            </div>
            <p className="mt-2 rounded-xl bg-blue-50 p-2 text-sm text-blue-900">
              ≈ {formatHours(hours / span)}/day, starting {formatLong(addDays(f.dueDate, -(span - 1)))}
            </p>
          </Field>
        )}

        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-700">Importance</span>
          <div className="grid grid-cols-4 gap-2">
            {IMPORTANCE_ORDER.map((imp) => (
              <button
                type="button"
                key={imp}
                aria-pressed={f.importance === imp}
                className={`chip px-1 ${
                  f.importance === imp ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'
                }`}
                onClick={() => set('importance', imp)}
              >
                {IMPORTANCE[imp].label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-700">Category color</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                type="button"
                key={c.hex}
                aria-label={c.label}
                aria-pressed={f.color === c.hex}
                onClick={() => set('color', c.hex)}
                className={`flex h-11 min-w-[44px] items-center justify-center rounded-xl border-2 px-3 text-xs font-semibold text-white ${
                  f.color === c.hex ? 'border-slate-900' : 'border-transparent'
                }`}
                style={{ background: c.hex }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Reminder rule">
          <select className="input" value={f.reminder} onChange={(e) => set('reminder', e.target.value as ReminderRule)}>
            <option value="auto">Smart (effort-aware)</option>
            <option value="dayBefore">Day before only</option>
            <option value="none">No reminders</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">{reminderHint}</p>
        </Field>

        <button type="submit" className="btn btn-primary w-full text-base">
          {task ? 'Save changes' : 'Add task'}
        </button>
      </form>
    </Sheet>
  );
}
