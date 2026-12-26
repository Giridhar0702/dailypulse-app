import { BellRing, Edit3, Trash2 } from 'lucide-react';
import type { Reminder, ReminderKind } from '../types';
import { formatIntervalLabel, formatTime12h } from '../utils/date';
import { getColorClasses } from '../data/presets';

interface RemindersViewProps {
  reminders: Reminder[];
  onToggleEnabled: (id: string) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (id: string) => void;
  onPreviewAlert: (reminder: Reminder) => void;
}

const GROUP_META: Record<ReminderKind, { title: string; subtitle: string; emoji: string }> = {
  interval: {
    title: 'Repeating Interval Reminders',
    subtitle: 'Changeable timing throughout your day',
    emoji: '🔁',
  },
  daily: {
    title: 'Daily One-Time Tasks',
    subtitle: 'Walking, eating greens & healthy routines',
    emoji: '✅',
  },
  medicine: {
    title: 'Tablets & Process Notifications',
    subtitle: 'Step-by-step alerts with follow-up reminders',
    emoji: '💊',
  },
};

const ORDER: ReminderKind[] = ['interval', 'daily', 'medicine'];

export function RemindersView({
  reminders,
  onToggleEnabled,
  onEdit,
  onDelete,
  onPreviewAlert,
}: RemindersViewProps) {
  return (
    <div className="space-y-6 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          All Reminders
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Tap any reminder to adjust its timing, steps, or notes.
        </p>
      </div>

      {ORDER.map((kind) => {
        const list = reminders.filter((r) => r.kind === kind);
        const meta = GROUP_META[kind];

        return (
          <section key={kind} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{meta.emoji}</span>
                  <span>{meta.title}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {list.length}
              </span>
            </div>

            {list.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 text-center">
                No reminders in this group yet. Tap + to add one.
              </div>
            ) : (
              <div className="space-y-2.5">
                {list.map((reminder) => {
                  const color = getColorClasses(reminder.color);
                  return (
                    <div
                      key={reminder.id}
                      className={`rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 transition-opacity ${
                        reminder.enabled ? '' : 'opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-11 h-11 rounded-2xl ${color.bg} flex items-center justify-center text-xl shrink-0`}>
                          {reminder.icon}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {reminder.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-medium">
                            {reminder.kind === 'interval'
                              ? `${formatIntervalLabel(reminder.intervalMinutes || 60)} • ${formatTime12h(reminder.startTime || '08:00')} – ${formatTime12h(reminder.endTime || '21:00')}`
                              : `Daily at ${formatTime12h(reminder.time || '08:00')}`}
                          </p>
                          {reminder.kind === 'medicine' && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-medium">
                              {[
                                reminder.dosage,
                                reminder.foodTiming ? reminder.foodTiming.replace('_', ' ') : null,
                                reminder.followUpMinutes ? `Nag every ${reminder.followUpMinutes}m` : null,
                              ]
                                .filter(Boolean)
                                .join(' • ')}
                            </p>
                          )}
                          {reminder.notes && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                              {reminder.notes}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={reminder.enabled}
                          onClick={() => onToggleEnabled(reminder.id)}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 mt-1 ${
                            reminder.enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              reminder.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => onPreviewAlert(reminder)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <BellRing className="w-3.5 h-3.5" /> Test Alert
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(reminder)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete "${reminder.title}"?`)) {
                              onDelete(reminder.id);
                            }
                          }}
                          className="ml-auto p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          aria-label="Delete reminder"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
