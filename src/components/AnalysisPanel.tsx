import { useAnalysis } from '../hooks/useAnalysis';
import { formatHours, parseISO } from '../utils/date';
import type { AnalysisResult, Severity } from '../types';

const STATUS: Record<AnalysisResult['status'], { box: string; pill: string; label: string }> = {
  ok: { box: 'border-green-200 bg-green-50', pill: 'bg-green-600', label: 'On track' },
  tight: { box: 'border-amber-300 bg-amber-50', pill: 'bg-amber-500', label: 'Tight' },
  overloaded: { box: 'border-red-300 bg-red-50', pill: 'bg-red-600', label: 'Overloaded' },
};
const SEV: Record<Severity, string> = {
  critical: 'border-l-red-500 bg-red-50',
  warn: 'border-l-amber-500 bg-amber-50',
  info: 'border-l-blue-500 bg-blue-50',
};

/** Live workload / time-crunch analysis — recomputes automatically on every task change. */
export default function AnalysisPanel({ compact = false }: { compact?: boolean }) {
  const { result, aiNotes } = useAnalysis();
  const st = STATUS[result.status];
  const warnings = compact ? result.warnings.slice(0, 2) : result.warnings;
  const maxH = Math.max(1, ...result.dayLoads.map((d) => Math.max(d.hours, d.budget * 1.2)));

  return (
    <section className="space-y-3" aria-live="polite">
      <div className={`rounded-2xl border p-4 ${st.box}`}>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${st.pill}`}>{st.label}</span>
          <span className="text-xs text-slate-500">
            Live · updated {new Date(result.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <p className="mt-2 font-semibold">{result.headline}</p>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-600">
            <span>Next 7 days: {formatHours(result.needHours7)} due</span>
            <span>{formatHours(result.availHours7)} free</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                result.loadPercent > 100 ? 'bg-red-500' : result.loadPercent > 85 ? 'bg-amber-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(100, result.loadPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {warnings.map((w) => (
        <div key={w.id} className={`rounded-xl border-l-4 p-3 ${SEV[w.severity]}`}>
          <div className="font-semibold">{w.title}</div>
          <div className="text-sm text-slate-700">{w.detail}</div>
        </div>
      ))}

      {!compact && (
        <>
          {result.splits.length > 0 && (
            <div className="card">
              <h3 className="mb-2 font-bold">Suggested daily split</h3>
              <ul className="space-y-2">
                {result.splits.map((s) => (
                  <li key={s.taskId} className="text-sm">
                    <span className="font-semibold">{s.title}</span>
                    <div className={s.overBudget ? 'text-amber-700' : 'text-slate-600'}>{s.text}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <h3 className="mb-3 font-bold">Workload — next 7 days</h3>
            <div className="relative flex h-28 items-end gap-1.5">
              <div
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-400"
                style={{ bottom: `${(result.dayLoads[0].budget / maxH) * 100}%` }}
              />
              {result.dayLoads.map((d) => (
                <div key={d.date} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    className={`rounded-t-md ${d.over ? 'bg-red-500' : 'bg-blue-500'}`}
                    style={{ height: `${(d.hours / maxH) * 100}%` }}
                    title={`${formatHours(d.hours)}`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1.5 text-center text-[11px] text-slate-500">
              {result.dayLoads.map((d) => (
                <div key={d.date} className="flex-1">
                  <div className="font-semibold text-slate-700">{d.hours || '–'}</div>
                  {parseISO(d.date).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Dashed line = your daily budget ({formatHours(result.dayLoads[0].budget)}). Hours are in hrs/day.
            </p>
          </div>
        </>
      )}

      {aiNotes.length > 0 && (
        <div className="card">
          <h3 className="mb-1 font-bold">AI suggestions</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {aiNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
