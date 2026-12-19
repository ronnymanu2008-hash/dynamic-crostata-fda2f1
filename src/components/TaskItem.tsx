import type { Task } from '../types';
import { useStore } from '../store/AppStore';
import { IMPORTANCE } from '../utils/constants';
import { formatHours, formatLong, formatTime } from '../utils/date';
import { isMulti } from '../utils/tasks';
import Icon from './Icon';

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  showDate?: boolean;
}

export default function TaskItem({ task, onEdit, showDate = false }: Props) {
  const { toggleTask, deleteTask, moveTasks, today } = useStore();
  const overdue = !task.completed && task.dueDate < today;

  return (
    <div
      className={`flex items-start gap-2 rounded-2xl border bg-white p-2 ${
        overdue ? 'border-red-300' : 'border-slate-200'
      }`}
    >
      <span className="mt-1 h-10 w-1.5 shrink-0 rounded-full" style={{ background: task.color }} />
      <button
        onClick={() => toggleTask(task.id)}
        aria-label={task.completed ? 'Mark as not done' : 'Mark as done'}
        aria-pressed={task.completed}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 transition ${
          task.completed ? 'border-green-500 bg-green-500 text-white' : 'border-slate-300 text-transparent'
        }`}
      >
        <Icon name="check" size={22} />
      </button>

      <div className="min-w-0 flex-1">
        <button className="block min-h-[44px] w-full text-left" onClick={() => onEdit(task)}>
          <div className={`truncate font-semibold ${task.completed ? 'text-slate-400 line-through' : ''}`}>
            {task.title}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>
              {showDate ? `${formatLong(task.dueDate)} · ` : ''}
              {formatTime(task.dueTime)}
            </span>
            <span>· {formatHours(task.estimatedHours)}</span>
            {isMulti(task) && <span>· {task.spanDays}-day project</span>}
            <span className={`rounded-full px-2 py-0.5 font-medium ${IMPORTANCE[task.importance].badge}`}>
              {IMPORTANCE[task.importance].label}
            </span>
          </div>
        </button>
        {overdue && (
          <button className="btn btn-soft mb-1 text-red-600" onClick={() => moveTasks([task.id], today)}>
            Overdue · Move to today
          </button>
        )}
      </div>

      <button
        className="btn btn-soft shrink-0 px-0 text-slate-400"
        aria-label={`Delete ${task.title}`}
        onClick={() => window.confirm(`Delete "${task.title}"?`) && deleteTask(task.id)}
      >
        <Icon name="trash" size={20} />
      </button>
    </div>
  );
}
