import { BellRing, Pencil, Trash2 } from 'lucide-react';
import type { Reminder, ReminderKind } from '../types';
import { formatIntervalLabel, formatTime12h } from '../utils/date';
import { ReminderIcon } from './ReminderIcon';

interface RemindersViewProps {
  reminders: Reminder[];
  onToggleEnabled: (id: string) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (id: string) => void;
  onPreviewAlert: (reminder: Reminder) => void;
}

const GROUP_META: Record<ReminderKind, { title: string; subtitle: string }> = {
  interval: {
    title: 'Repeating Intervals',
    subtitle: 'Flexible timing during the day',
  },
  daily: {
    title: 'Daily Tasks',
    subtitle: 'Walks, greens & once-a-day habits',
  },
  medicine: {
    title: 'Tablets & Medicine',
    subtitle: 'Step checklists & follow-up alerts',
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
      <div className="pt-1">
        <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
          {reminders.filter((r) => r.enabled).length} active
        </p>
        <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
          Reminders
        </h1>
      </div>

      {ORDER.map((kind) => {
        const list = reminders.filter((r) => r.kind === kind);
        const meta = GROUP_META[kind];

        return (
          <section key={kind} className="space-y-2">
            <div className="px-1 flex items-baseline justify-between">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {meta.title}
              </h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">{meta.subtitle}</span>
            </div>

            {list.length === 0 ? (
              <div className="clean-card rounded-2xl p-5 text-[13px] text-slate-400 text-center">
                No {meta.title.toLowerCase()} yet. Tap + to add one.
              </div>
            ) : (
              <div className="clean-card rounded-2xl overflow-hidden">
                {list.map((reminder, idx) => {
                  const isLast = idx === list.length - 1;
                  const isMedicine = reminder.kind === 'medicine';

                  return (
                    <div
                      key={reminder.id}
                      className={`px-4 py-3.5 transition-opacity ${
                        !isLast ? 'border-b border-slate-100 dark:border-white/[0.05]' : ''
                      } ${reminder.enabled ? '' : 'opacity-50'}`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isMedicine
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                              : 'bg-teal-50/80 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          <ReminderIcon icon={reminder.icon} className="w-[18px] h-[18px]" strokeWidth={2} />
                        </span>

                        <button
                          type="button"
                          onClick={() => onEdit(reminder)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">
                            {reminder.title}
                          </p>
                          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
                            {reminder.kind === 'interval'
                              ? `${formatIntervalLabel(reminder.intervalMinutes || 60)} · ${formatTime12h(reminder.startTime || '08:00')}–${formatTime12h(reminder.endTime || '21:00')}`
                              : formatTime12h(reminder.time || '08:00')}
                            {isMedicine && reminder.dosage ? ` · ${reminder.dosage}` : ''}
                            {isMedicine && reminder.followUpMinutes ? ` · +${reminder.followUpMinutes}m nag` : ''}
                          </p>
                        </button>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={reminder.enabled}
                          onClick={() => onToggleEnabled(reminder.id)}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                            reminder.enabled ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                              reminder.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 mt-2.5 pl-[54px]">
                        <button
                          type="button"
                          onClick={() => onPreviewAlert(reminder)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors"
                        >
                          <BellRing className="w-3 h-3" /> Test
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(reminder)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete "${reminder.title}"?`)) {
                              onDelete(reminder.id);
                            }
                          }}
                          className="ml-auto p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          aria-label="Delete reminder"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
