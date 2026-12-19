import { useState } from 'react';
import type { ReminderLevel } from '../types';
import { useStore } from '../store/AppStore';
import Icon from './Icon';

const STYLE: Record<ReminderLevel, string> = {
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  warn: 'border-amber-300 bg-amber-50 text-amber-900',
  urgent: 'border-red-300 bg-red-50 text-red-900',
};

/** In-app reminder banners — always shown, so reminders work even without notification permission. */
export default function AlertBanners() {
  const { alerts, dismissAlert } = useStore();
  const [expanded, setExpanded] = useState(false);
  if (!alerts.length) return null;
  const shown = expanded ? alerts : alerts.slice(0, 2);

  return (
    <div className="space-y-2" role="region" aria-label="Reminders">
      {shown.map((a) => (
        <div key={a.id} className={`flex items-start gap-2 rounded-2xl border p-3 ${STYLE[a.level]}`}>
          <span className="mt-0.5 shrink-0">
            <Icon name={a.level === 'urgent' ? 'alert' : 'bell'} size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{a.title}</div>
            <div className="text-sm opacity-90">{a.body}</div>
          </div>
          <button className="btn shrink-0 px-0" aria-label="Dismiss reminder" onClick={() => dismissAlert(a.id)}>
            <Icon name="x" size={18} />
          </button>
        </div>
      ))}
      {alerts.length > 2 && (
        <button className="btn btn-soft w-full" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show fewer' : `Show ${alerts.length - 2} more reminder${alerts.length - 2 > 1 ? 's' : ''}`}
        </button>
      )}
    </div>
  );
}
