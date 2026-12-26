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
    <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none safe-bottom px-4">
      <nav className="pointer-events-auto max-w-md mx-auto rounded-full bg-white/90 dark:bg-[#161c26]/90 backdrop-blur-xl border border-slate-200/70 dark:border-white/[0.08] shadow-[0_8px_30px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)] px-2 py-1.5">
        <div className="grid grid-cols-4">
          {ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                  {id === 'today' && dueCount > 0 && (
                    <span
                      className={`absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                        active
                          ? 'bg-rose-500 text-white'
                          : 'bg-rose-500 text-white ring-2 ring-white dark:ring-[#161c26]'
                      }`}
                    >
                      {dueCount > 9 ? '9+' : dueCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
