import { useCallback, useState } from 'react';
import type { ISODate, Task } from './types';
import AddTaskModal from './components/AddTaskModal';
import AlertBanners from './components/AlertBanners';
import AnalysisPanel from './components/AnalysisPanel';
import BottomNav, { type Tab } from './components/BottomNav';
import DayPanel from './components/DayPanel';
import DigestView from './components/DigestView';
import Icon from './components/Icon';
import SettingsPanel from './components/SettingsPanel';
import TomorrowBanner from './components/TomorrowBanner';
import YearCalendar from './components/YearCalendar';
import { useStore } from './store/AppStore';

interface EditorState {
  open: boolean;
  task: Task | null;
  date: ISODate;
}

export default function App() {
  const { today } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [dayDate, setDayDate] = useState<ISODate | null>(null);
  const [editor, setEditor] = useState<EditorState>({ open: false, task: null, date: today });

  const openEditor = useCallback((task: Task | null, date: ISODate) => setEditor({ open: true, task, date }), []);
  const closeEditor = useCallback(() => setEditor((e) => ({ ...e, open: false })), []);
  const editTask = useCallback((t: Task) => openEditor(t, t.dueDate), [openEditor]);
  const addOn = useCallback((d: ISODate) => openEditor(null, d), [openEditor]);

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col bg-slate-50">
      <header className="pt-safe shrink-0 border-b border-slate-200 bg-white px-4 pb-2 pt-2">
        <div className="flex min-h-[44px] items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-extrabold text-blue-700">
            <Icon name="check" size={22} /> FocusFlow
          </div>
          <span className="text-xs font-medium text-slate-500">
            {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-44 pt-3">
        {tab === 'home' && (
          <DigestView onEdit={editTask} onOpenDay={setDayDate} onGoAnalysis={() => setTab('analysis')} />
        )}

        {tab === 'calendar' && (
          <div className="space-y-3">
            <TomorrowBanner variant="compact" onEdit={editTask} onOpenDay={setDayDate} />
            <YearCalendar selected={dayDate} onSelect={setDayDate} />
          </div>
        )}

        {tab === 'analysis' && (
          <div className="space-y-3">
            <AlertBanners />
            <h1 className="px-1 text-xl font-bold">Workload analysis</h1>
            <AnalysisPanel />
          </div>
        )}

        {tab === 'settings' && <SettingsPanel />}
      </main>

      <button
        onClick={() => addOn(dayDate ?? today)}
        aria-label="Add task"
        className="fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg active:scale-95"
        style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom))' }}
      >
        <Icon name="plus" size={28} />
      </button>

      <BottomNav tab={tab} onChange={setTab} />

      <DayPanel
        date={dayDate}
        onClose={() => setDayDate(null)}
        onEdit={editTask}
        onAddDetailed={addOn}
      />
      <AddTaskModal open={editor.open} onClose={closeEditor} task={editor.task} defaultDate={editor.date} />
    </div>
  );
}
