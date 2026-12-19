import { useState, type FormEvent } from 'react';
import type { ISODate, Task } from '../types';
import { useStore } from '../store/AppStore';
import { formatFull, relativeLabel } from '../utils/date';
import { completionForDate } from '../utils/progress';
import { makeDraft, tasksDueOn } from '../utils/tasks';
import ProjectBlocks from './ProjectBlocks';
import Sheet from './Sheet';
import TaskList from './TaskList';

interface Props {
  date: ISODate | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onAddDetailed: (date: ISODate) => void;
}

/** Tap a calendar date: that day's tasks, checkboxes and a quick-add field. */
export default function DayPanel({ date, onClose, onEdit, onAddDetailed }: Props) {
  const { tasks, today, addTask } = useStore();
  const [title, setTitle] = useState('');

  if (!date) return null;
  const due = tasksDueOn(tasks, date);
  const { done, total } = completionForDate(tasks, date);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    addTask(makeDraft(date, { title: t }));
    setTitle('');
  };

  return (
    <Sheet open onClose={onClose} title={formatFull(date)}>
      <div className="space-y-4">
        <p className="text-sm text-slate-500">
          {relativeLabel(date, today)} · {total ? `${done}/${total} done` : 'no tasks yet'}
        </p>

        <form onSubmit={submit} className="flex gap-2">
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Quick add a task…"
            aria-label="Quick add task"
            maxLength={200}
          />
          <button type="submit" className="btn btn-primary shrink-0">
            Add
          </button>
        </form>
        <button className="btn btn-soft w-full" onClick={() => onAddDetailed(date)}>
          Add with details (duration, importance, reminders…)
        </button>

        <ProjectBlocks date={date} onEdit={onEdit} />
        <TaskList tasks={due} onEdit={onEdit} empty="Nothing scheduled for this day." />
      </div>
    </Sheet>
  );
}
