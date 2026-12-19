import { useState, type ReactNode } from 'react';
import type { ISODate, Task } from '../types';
import { useStore } from '../store/AppStore';
import { formatFull, MONTH_NAMES } from '../utils/date';
import { completionForDate, completionForMonth, computeStreak } from '../utils/progress';
import { tasksDueOn } from '../utils/tasks';
import AlertBanners from './AlertBanners';
import AnalysisPanel from './AnalysisPanel';
import CarryoverCard from './CarryoverCard';
import Icon from './Icon';
import ProgressRing from './ProgressRing';
import ProjectBlocks from './ProjectBlocks';
import TaskList from './TaskList';
import TomorrowBanner from './TomorrowBanner';

interface Props {
  onEdit: (task: Task) => void;
  onOpenDay: (date: ISODate) => void;
  onGoAnalysis: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-sm font-bold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

/** Morning & Night digest: Today + Tomorrow at a glance, progress ring, streak, carry-over. */
export default function DigestView({ onEdit, onOpenDay, onGoAnalysis }: Props) {
  const { tasks, today, now } = useStore();
  const [mode, setMode] = useState<'morning' | 'night'>(() => (new Date().getHours() < 16 ? 'morning' : 'night'));

  const day = completionForDate(tasks, today);
  const month = completionForMonth(tasks, Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1);
  const streak = computeStreak(tasks, today);
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const todayBlock = (
    <Section title="Today">
      <ProjectBlocks date={today} onEdit={onEdit} />
      <TaskList tasks={tasksDueOn(tasks, today)} onEdit={onEdit} empty="Nothing due today. Enjoy the breathing room!" />
    </Section>
  );
  const tomorrowBlock = <TomorrowBanner onEdit={onEdit} onOpenDay={onOpenDay} />;

  return (
    <div className="space-y-4">
      <AlertBanners />

      <section className="card flex items-center gap-4">
        <ProgressRing
          value={day.total ? day.done / day.total : 0}
          label={`${day.done}/${day.total}`}
          sub="today"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold">{greeting}</h1>
          <p className="text-sm text-slate-500">{formatFull(today)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-orange-100 px-2.5 py-1 text-orange-700">
              🔥 {streak}-day streak
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
              {MONTH_NAMES[Number(today.slice(5, 7)) - 1]}: {month.done}/{month.total} done
            </span>
          </div>
          {month.total > 0 && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
              <div
                className="h-full rounded-full bg-green-500 transition-all duration-500"
                style={{ width: `${(month.done / month.total) * 100}%` }}
              />
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Digest mode">
        {(
          [
            ['morning', 'Morning digest', 'sun'],
            ['night', 'Night digest', 'moon'],
          ] as const
        ).map(([val, label, icon]) => (
          <button
            key={val}
            role="tab"
            aria-selected={mode === val}
            onClick={() => setMode(val)}
            className={`chip gap-2 ${mode === val ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}
          >
            <Icon name={icon} size={18} /> {label}
          </button>
        ))}
      </div>

      <CarryoverCard />

      {mode === 'morning' ? (
        <>
          {todayBlock}
          {tomorrowBlock}
        </>
      ) : (
        <>
          {tomorrowBlock}
          {todayBlock}
        </>
      )}

      <Section title="Workload check">
        <AnalysisPanel compact />
        <button className="btn btn-soft w-full" onClick={onGoAnalysis}>
          Full analysis
        </button>
      </Section>
    </div>
  );
}
