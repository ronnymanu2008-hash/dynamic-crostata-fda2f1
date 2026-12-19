import { useEffect, useMemo, useState } from 'react';
import type { AnalysisProvider, AnalysisResult } from '../types';
import { useStore } from '../store/AppStore';
import { analyze } from '../utils/analyzer';

/**
 * Live workload analysis. Recomputes instantly whenever the task list (add / edit /
 * check / reschedule) or the daily budget changes, and hourly as the day progresses.
 *
 * Optional: pass an `AnalysisProvider` (e.g. an LLM wrapper) to get extra advice lines.
 * Keep the provider object stable (define it outside components or useMemo it).
 */
export function useAnalysis(provider: AnalysisProvider | null = null): {
  result: AnalysisResult;
  aiNotes: string[];
} {
  const { tasks, settings, now } = useStore();
  const hourKey = Math.floor(now / 3_600_000);

  const result = useMemo(
    () => analyze({ tasks, dailyBudgetHours: settings.dailyBudgetHours, now: new Date() }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tasks, settings.dailyBudgetHours, hourKey],
  );

  const [aiNotes, setAiNotes] = useState<string[]>([]);
  useEffect(() => {
    if (!provider) {
      setAiNotes([]);
      return;
    }
    let cancelled = false;
    provider
      .enhance(result, tasks)
      .then((notes) => !cancelled && setAiNotes(notes))
      .catch(() => !cancelled && setAiNotes([]));
    return () => {
      cancelled = true;
    };
  }, [provider, result, tasks]);

  return { result, aiNotes };
}
