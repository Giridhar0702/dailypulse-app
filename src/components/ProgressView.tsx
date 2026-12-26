import type { CompletionRecord, Reminder } from '../types';
import { getDateKeyOffset, getDayLabelShort } from '../utils/date';
import {
  computeCurrentStreak,
  computeWeeklyStats,
  getReminderTimesForDate,
  makeOccurrenceKey,
} from '../utils/scheduler';
import { ReminderIcon } from './ReminderIcon';

interface ProgressViewProps {
  reminders: Reminder[];
  completions: Record<string, CompletionRecord>;
}

export function ProgressView({ reminders, completions }: ProgressViewProps) {
  const weekly = computeWeeklyStats(reminders, completions);
  const streak = computeCurrentStreak(reminders, completions);
  const today = weekly[weekly.length - 1];
  const weekTotal = weekly.reduce((acc, d) => acc + d.total, 0);
  const weekDone = weekly.reduce((acc, d) => acc + d.done, 0);
  const weekPercent = weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;

  const habitStats = reminders
    .filter((r) => r.enabled)
    .map((r) => {
      let total = 0;
      let done = 0;
      for (let i = -6; i <= 0; i++) {
        const dk = getDateKeyOffset(i);
        const times = getReminderTimesForDate(r, dk);
        total += times.length;
        for (const t of times) {
          if (completions[makeOccurrenceKey(r.id, dk, t)]?.status === 'done') {
            done += 1;
          }
        }
      }
      return {
        reminder: r,
        total,
        done,
        percent: total > 0 ? Math.round((done / total) * 100) : 0,
      };
    });

  return (
    <div className="space-y-6 pb-28">
      <div className="pt-1">
        <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">Last 7 days</p>
        <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
          Progress
        </h1>
      </div>

      {/* Minimal 3-stat strip */}
      <div className="clean-card rounded-3xl grid grid-cols-3 divide-x divide-slate-100 dark:divide-white/[0.06] py-5">
        <div className="text-center px-2">
          <p className="text-[26px] font-bold text-slate-900 dark:text-white tabular-nums leading-none">
            {streak}
          </p>
          <p className="text-[11px] font-medium text-slate-400 mt-1.5">Day streak</p>
        </div>
        <div className="text-center px-2">
          <p className="text-[26px] font-bold text-teal-600 dark:text-teal-400 tabular-nums leading-none">
            {today ? `${today.percent}%` : '0%'}
          </p>
          <p className="text-[11px] font-medium text-slate-400 mt-1.5">Today</p>
        </div>
        <div className="text-center px-2">
          <p className="text-[26px] font-bold text-slate-900 dark:text-white tabular-nums leading-none">
            {weekPercent}%
          </p>
          <p className="text-[11px] font-medium text-slate-400 mt-1.5">7-day avg</p>
        </div>
      </div>

      {/* Clean Bar Chart */}
      <div className="clean-card rounded-3xl p-5">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">Daily completion</h2>
          <span className="text-[12px] text-slate-400 tabular-nums">
            {weekDone} / {weekTotal}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-36">
          {weekly.map((day, idx) => {
            const isToday = idx === weekly.length - 1;
            const barHeight = Math.max(6, day.percent);
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full max-w-[18px] flex-1 bg-slate-100 dark:bg-slate-800/80 rounded-full flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-full transition-all duration-500 ${
                      isToday
                        ? 'bg-teal-600 dark:bg-teal-400'
                        : day.percent > 0
                          ? 'bg-teal-600/35 dark:bg-teal-400/35'
                          : 'bg-transparent'
                    }`}
                    style={{ height: `${barHeight}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    isToday ? 'text-slate-900 dark:text-white font-semibold' : 'text-slate-400'
                  }`}
                >
                  {isToday ? 'Now' : getDayLabelShort(day.dateKey).slice(0, 2)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-habit consistency */}
      <section className="space-y-2">
        <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          By Habit
        </h2>
        <div className="clean-card rounded-2xl overflow-hidden">
          {habitStats.length === 0 ? (
            <p className="p-5 text-[13px] text-slate-400 text-center">Enable a reminder to track progress.</p>
          ) : (
            habitStats.map(({ reminder, done, total, percent }, idx) => (
              <div
                key={reminder.id}
                className={`px-4 py-3.5 ${
                  idx < habitStats.length - 1 ? 'border-b border-slate-100 dark:border-white/[0.05]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                      <ReminderIcon icon={reminder.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-slate-900 dark:text-slate-100 truncate">
                      {reminder.title}
                    </span>
                  </div>
                  <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {done}/{total} · {percent}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
