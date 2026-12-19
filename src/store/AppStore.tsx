import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AppData, ISODate, ReminderEvent, Settings, Task, TaskDraft } from '../types';
import { addDays, toISO } from '../utils/date';
import { uid } from '../utils/id';
import { activeAlerts, buildAllReminders } from '../utils/reminders';
import { emptyData, loadData, saveData } from '../utils/storage';
import { isNative, showBrowserNotification, syncNativeSchedule } from '../utils/notify';

type Action =
  | { type: 'add'; task: Task }
  | { type: 'update'; id: string; patch: Partial<TaskDraft> }
  | { type: 'delete'; id: string }
  | { type: 'toggle'; id: string }
  | { type: 'move'; ids: string[]; date: ISODate }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'dismiss'; id: string }
  | { type: 'fired'; id: string }
  | { type: 'import'; data: AppData }
  | { type: 'reset' };

const stamp = () => new Date().toISOString();

function reducer(s: AppData, a: Action): AppData {
  switch (a.type) {
    case 'add':
      return { ...s, tasks: [...s.tasks, a.task] };
    case 'update':
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, ...a.patch, updatedAt: stamp() } : t)),
      };
    case 'delete':
      return { ...s, tasks: s.tasks.filter((t) => t.id !== a.id) };
    case 'toggle':
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === a.id
            ? {
                ...t,
                completed: !t.completed,
                completedAt: t.completed ? undefined : stamp(),
                updatedAt: stamp(),
              }
            : t,
        ),
      };
    case 'move':
      return {
        ...s,
        tasks: s.tasks.map((t) => (a.ids.includes(t.id) ? { ...t, dueDate: a.date, updatedAt: stamp() } : t)),
      };
    case 'settings':
      return { ...s, settings: { ...s.settings, ...a.patch } };
    case 'dismiss':
      return { ...s, dismissedAlerts: [...s.dismissedAlerts, a.id].slice(-300) };
    case 'fired':
      return { ...s, firedAlerts: [...s.firedAlerts, a.id].slice(-300) };
    case 'import':
      return a.data;
    case 'reset':
      return emptyData();
  }
}

interface StoreValue {
  tasks: Task[];
  settings: Settings;
  now: number;
  today: ISODate;
  tomorrow: ISODate;
  alerts: ReminderEvent[];
  addTask: (draft: TaskDraft) => Task;
  updateTask: (id: string, patch: Partial<TaskDraft>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  moveTasks: (ids: string[], date: ISODate) => void;
  setSettings: (patch: Partial<Settings>) => void;
  dismissAlert: (id: string) => void;
  exportData: () => AppData;
  importData: (data: AppData) => void;
  resetAll: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadData);
  const [now, setNow] = useState(() => Date.now());

  // Live clock: lets "today", reminders and the analyzer roll over without a refresh.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const i = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(i);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);

  // Persist on every change.
  useEffect(() => saveData(state), [state]);

  const today = toISO(new Date(now));
  const tomorrow = addDays(today, 1);

  const events = useMemo(() => buildAllReminders(state.tasks), [state.tasks]);
  const taskMap = useMemo(() => new Map(state.tasks.map((t) => [t.id, t])), [state.tasks]);
  const alerts = useMemo(
    () => activeAlerts(events, now, state.dismissedAlerts, taskMap),
    [events, now, state.dismissedAlerts, taskMap],
  );

  // Web: fire an OS/browser notification once per newly-due reminder (in-app banners always show).
  const firedRef = useRef(new Set(state.firedAlerts));
  useEffect(() => {
    if (!state.settings.notificationsEnabled || isNative()) return;
    for (const a of alerts) {
      if (firedRef.current.has(a.id)) continue;
      firedRef.current.add(a.id);
      dispatch({ type: 'fired', id: a.id });
      void showBrowserNotification(a);
    }
  }, [alerts, state.settings.notificationsEnabled]);

  // Android: keep OS-scheduled notifications in sync with the reminder schedule.
  useEffect(() => {
    void syncNativeSchedule(events, state.settings.notificationsEnabled);
  }, [events, state.settings.notificationsEnabled]);

  const addTask = useCallback((draft: TaskDraft): Task => {
    const t = stamp();
    const task: Task = { ...draft, id: uid(), completed: false, createdAt: t, updatedAt: t };
    dispatch({ type: 'add', task });
    return task;
  }, []);

  const value: StoreValue = {
    tasks: state.tasks,
    settings: state.settings,
    now,
    today,
    tomorrow,
    alerts,
    addTask,
    updateTask: (id, patch) => dispatch({ type: 'update', id, patch }),
    deleteTask: (id) => dispatch({ type: 'delete', id }),
    toggleTask: (id) => dispatch({ type: 'toggle', id }),
    moveTasks: (ids, date) => dispatch({ type: 'move', ids, date }),
    setSettings: (patch) => dispatch({ type: 'settings', patch }),
    dismissAlert: (id) => dispatch({ type: 'dismiss', id }),
    exportData: () => state,
    importData: (data) => dispatch({ type: 'import', data }),
    resetAll: () => dispatch({ type: 'reset' }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside <AppStoreProvider>');
  return v;
}
