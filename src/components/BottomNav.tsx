import { CalendarCheck2, BarChart3, ListChecks, Settings } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  dueCount: number;
}

const ITEMS: Array<{ id: TabId; label: string; Icon: typeof CalendarCheck2 }> = [
  { id: 'today', label: 'Today', Icon: CalendarCheck2 },
  { id: 'reminders', label: 'Reminders', Icon: ListChecks },
  { id: 'progress', label: 'Progress', Icon: BarChart3 },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function BottomNav({ activeTab, onChange, dueCount }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md safe-bottom">
      <div className="max-w-lg mx-auto grid grid-cols-4 px-2 pt-2">
        {ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-colors ${
                active
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <div
                className={`relative flex items-center justify-center w-12 h-8 rounded-full transition-colors ${
                  active ? 'bg-teal-50 dark:bg-teal-950/70' : ''
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                {id === 'today' && dueCount > 0 && (
                  <span className="absolute -top-0.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                    {dueCount > 9 ? '9+' : dueCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] font-medium ${active ? 'font-semibold' : ''}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
