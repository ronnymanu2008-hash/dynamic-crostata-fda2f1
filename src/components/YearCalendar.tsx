import { useEffect, useMemo, useRef, useState } from 'react';
import type { DayColor, ISODate } from '../types';
import { useStore } from '../store/AppStore';
import { MONTH_NAMES, monthCells, pad2, weekdayLabels } from '../utils/date';
import { COLOR_ORDER, buildCalendarIndex } from '../utils/tasks';
import Icon from './Icon';

const DOT: Record<DayColor, string> = { red: 'bg-red-500', blue: 'bg-blue-500', green: 'bg-green-500' };
const TINT: Record<DayColor, string> = { red: 'bg-red-50', blue: 'bg-blue-50', green: 'bg-green-50' };

interface Props {
  selected?: ISODate | null;
  onSelect: (date: ISODate) => void;
}

/** Scrollable full-year calendar: every date of all 12 months, with red / green / blue task markers. */
export default function YearCalendar({ selected, onSelect }: Props) {
  const { tasks, today, settings } = useStore();
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const index = useMemo(() => buildCalendarIndex(tasks, today), [tasks, today]);
  const monthRefs = useRef<(HTMLElement | null)[]>([]);
  const labels = weekdayLabels(settings.weekStartsOn);

  const jumpToToday = () => {
    setYear(thisYear);
    requestAnimationFrame(() => monthRefs.current[Number(today.slice(5, 7)) - 1]?.scrollIntoView({ block: 'start' }));
  };

  // On first show, scroll to the current month.
  useEffect(() => {
    monthRefs.current[Number(today.slice(5, 7)) - 1]?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 space-y-2 border-b border-slate-200 bg-slate-50/95 px-4 pb-2 pt-1 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <button className="btn btn-soft" aria-label="Previous year" onClick={() => setYear((y) => y - 1)}>
            <Icon name="left" />
          </button>
          <h2 className="text-xl font-bold">{year}</h2>
          <div className="flex gap-2">
            <button className="btn btn-soft" onClick={jumpToToday}>
              Today
            </button>
            <button className="btn btn-soft" aria-label="Next year" onClick={() => setYear((y) => y + 1)}>
              <Icon name="right" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical / overdue / tight</span>
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Normal / project</span>
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-green-500" /> Done / low-stress</span>
        </div>
      </div>

      <div className="space-y-6 pt-3">
        {MONTH_NAMES.map((name, m) => {
          const prefix = `${year}-${pad2(m + 1)}-`;
          const count = tasks.filter((t) => t.dueDate.startsWith(prefix)).length;
          return (
            <section
              key={name}
              ref={(el) => {
                monthRefs.current[m] = el;
              }}
              className="scroll-mt-28"
            >
              <div className="mb-1 flex items-baseline justify-between px-1">
                <h3 className="text-lg font-bold">{name}</h3>
                <span className="text-xs text-slate-500">{count ? `${count} task${count > 1 ? 's' : ''}` : ''}</span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400">
                {labels.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {monthCells(year, m, settings.weekStartsOn).map((iso, i) => {
                  if (!iso) return <div key={`b${i}`} />;
                  const colors = COLOR_ORDER.filter((c) => index.get(iso)?.has(c));
                  const isToday = iso === today;
                  const isSel = iso === selected;
                  return (
                    <button
                      key={iso}
                      onClick={() => onSelect(iso)}
                      aria-label={`${iso}${colors.length ? `, has tasks (${colors.join(', ')})` : ''}`}
                      className={`flex h-12 min-w-[44px] flex-col items-center justify-center rounded-xl text-sm transition active:scale-95 ${
                        colors.length ? TINT[colors[0]] : 'bg-white'
                      } ${isToday ? 'font-bold ring-2 ring-blue-600' : 'border border-slate-100'} ${
                        isSel ? 'outline outline-2 outline-slate-900' : ''
                      }`}
                    >
                      <span>{Number(iso.slice(8))}</span>
                      <span className="mt-0.5 flex h-1.5 gap-0.5">
                        {colors.map((c) => (
                          <i key={c} className={`h-1.5 w-1.5 rounded-full ${DOT[c]}`} />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
