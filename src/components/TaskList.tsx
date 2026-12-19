import { useMemo } from 'react';
import type { Task } from '../types';
import { sortTasks } from '../utils/tasks';
import TaskItem from './TaskItem';

interface Props {
  tasks: Task[];
  onEdit: (task: Task) => void;
  showDate?: boolean;
  empty?: string;
}

export default function TaskList({ tasks, onEdit, showDate, empty = 'No tasks.' }: Props) {
  const sorted = useMemo(() => sortTasks(tasks), [tasks]);
  if (!sorted.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
        {empty}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {sorted.map((t) => (
        <li key={t.id}>
          <TaskItem task={t} onEdit={onEdit} showDate={showDate} />
        </li>
      ))}
    </ul>
  );
}
