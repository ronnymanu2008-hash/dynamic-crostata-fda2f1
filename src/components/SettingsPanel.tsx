import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useStore } from '../store/AppStore';
import { formatHours } from '../utils/date';
import {
  isNative,
  notificationPermission,
  requestNotificationPermission,
  sendTestNotification,
  type Permission,
} from '../utils/notify';
import { downloadBackup, parseData } from '../utils/storage';

export default function SettingsPanel() {
  const { settings, setSettings, exportData, importData, resetAll, tasks } = useStore();
  const [perm, setPerm] = useState<Permission>('default');
  const [msg, setMsg] = useState('');
  const [pasted, setPasted] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void notificationPermission().then(setPerm);
  }, []);

  const budget = settings.dailyBudgetHours;
  const stepBudget = (delta: number) =>
    setSettings({ dailyBudgetHours: Math.min(16, Math.max(0.5, Math.round((budget + delta) * 2) / 2)) });

  const enableNotifications = async () => {
    const p = await requestNotificationPermission();
    setPerm(p);
    setSettings({ notificationsEnabled: p === 'granted' });
    setMsg(
      p === 'granted'
        ? 'Notifications enabled.'
        : p === 'unsupported'
          ? 'This browser does not support notifications — in-app reminder banners are still active.'
          : 'Permission was not granted — in-app reminder banners are still active.',
    );
  };

  const doImport = (text: string) => {
    try {
      const data = parseData(text);
      if (window.confirm(`Replace everything with the backup (${data.tasks.length} tasks)? This cannot be undone.`)) {
        importData(data);
        setMsg(`Imported ${data.tasks.length} tasks.`);
        setPasted('');
      }
    } catch (err) {
      setMsg(`Import failed: ${(err as Error).message}`);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      doImport(await file.text());
    } catch {
      setMsg('Could not read that file.');
    }
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(exportData(), null, 2));
      setMsg('Backup copied to clipboard — paste it into a note or message to keep it safe.');
    } catch {
      setMsg('Clipboard is unavailable here — use "Download backup" instead.');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="px-1 text-xl font-bold">Settings</h1>

      <section className="card space-y-3">
        <h2 className="font-bold">Daily time budget</h2>
        <p className="text-sm text-slate-500">
          How many free hours you realistically have per day. The workload analyzer uses this.
        </p>
        <div className="flex items-center justify-between gap-3">
          <button className="btn btn-soft text-xl" aria-label="Decrease budget" onClick={() => stepBudget(-0.5)}>
            −
          </button>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatHours(budget)}</div>
            <div className="text-xs text-slate-500">per day</div>
          </div>
          <button className="btn btn-soft text-xl" aria-label="Increase budget" onClick={() => stepBudget(0.5)}>
            +
          </button>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Reminders</h2>
        <p className="text-sm text-slate-500">
          In-app reminder banners are always on. {isNative() ? 'On Android, reminders are scheduled with the system so they fire even when the app is closed.' : 'Enable notifications to also get alerts while the app is open or installed.'}
        </p>
        <p className="text-sm">
          Status:{' '}
          <b>
            {settings.notificationsEnabled && perm === 'granted'
              ? 'Notifications on'
              : perm === 'denied'
                ? 'Blocked in system settings'
                : perm === 'unsupported'
                  ? 'Not supported (in-app banners only)'
                  : 'Notifications off'}
          </b>
        </p>
        <div className="flex flex-wrap gap-2">
          {settings.notificationsEnabled && perm === 'granted' ? (
            <>
              <button className="btn btn-soft" onClick={() => void sendTestNotification()}>
                Send test
              </button>
              <button className="btn btn-soft" onClick={() => setSettings({ notificationsEnabled: false })}>
                Turn off
              </button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={() => void enableNotifications()}>
              Enable notifications
            </button>
          )}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Calendar</h2>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              [0, 'Week starts Sunday'],
              [1, 'Week starts Monday'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              aria-pressed={settings.weekStartsOn === v}
              onClick={() => setSettings({ weekStartsOn: v })}
              className={`chip ${settings.weekStartsOn === v ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Backup &amp; restore</h2>
        <p className="text-sm text-slate-500">
          Everything is stored on this device ({tasks.length} tasks). Export a JSON backup regularly.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-primary" onClick={() => downloadBackup(exportData())}>
            Download backup
          </button>
          <button className="btn btn-soft" onClick={() => void copyBackup()}>
            Copy backup
          </button>
          <button className="btn btn-soft" onClick={() => fileRef.current?.click()}>
            Import file
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e)} />
          <button className="btn btn-soft" disabled={!pasted.trim()} onClick={() => doImport(pasted)}>
            Import pasted
          </button>
        </div>
        <textarea
          className="input min-h-[72px] font-mono text-xs"
          placeholder="…or paste backup JSON here"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
        />
        <button
          className="btn btn-danger w-full"
          onClick={() => window.confirm('Delete ALL tasks and settings from this device?') && resetAll()}
        >
          Erase all data
        </button>
      </section>

      {msg && (
        <p className="rounded-xl bg-slate-800 p-3 text-sm text-white" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
