import Icon, { type IconName } from './Icon';

export type Tab = 'home' | 'calendar' | 'analysis' | 'settings';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'calendar', label: 'Year', icon: 'calendar' },
  { id: 'analysis', label: 'Analysis', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'sliders' },
];

export default function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur" aria-label="Main">
      <div className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
              tab === t.id ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Icon name={t.icon} size={22} />
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
