import { Flame, CheckCircle2, Trophy } from 'lucide-react';
import type { CompletionRecord, Reminder } from '../types';
import { getDayLabelShort } from '../utils/date';
import { computeCurrentStreak, computeWeeklyStats, getReminderTimesForDate, makeOccurrenceKey } from '../utils/scheduler';
import { getDateKeyOffset } from '../utils/date';
import { getColorClasses } from '../data/presets';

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

  // Per-reminder 7-day consistency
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
    <div className="space-y-5 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Progress
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Track your daily consistency and streaks.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="w-8 h-8 mx-auto rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center mb-1.5">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">{streak}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Day Streak</p>
        </div>

        <div className="rounded-2xl p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="w-8 h-8 mx-auto rounded-xl bg-teal-100 dark:bg-teal-950/60 flex items-center justify-center mb-1.5">
            <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {today ? `${today.percent}%` : '0%'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Today</p>
        </div>

        <div className="rounded-2xl p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="w-8 h-8 mx-auto rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center mb-1.5">
            <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">{weekPercent}%</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">7-Day Avg</p>
        </div>
      </div>

      {/* 7-day Bar Chart */}
      <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Last 7 Days</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {weekDone}/{weekTotal} completed
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-36">
          {weekly.map((day, idx) => {
            const isToday = idx === weekly.length - 1;
            const heightPct = Math.max(8, day.percent);
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {day.percent}%
                </span>
                <div className="w-full max-w-[30px] flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-xl transition-all duration-500 ${
                      isToday ? 'bg-teal-600' : day.percent >= 70 ? 'bg-emerald-500' : 'bg-teal-400/70'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    isToday ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isToday ? 'Today' : getDayLabelShort(day.dateKey)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-habit breakdown */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Habit Consistency (7 Days)</h2>
        {habitStats.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Enable a reminder to track progress.</p>
        ) : (
          <div className="space-y-2">
            {habitStats.map(({ reminder, done, total, percent }) => {
              const color = getColorClasses(reminder.color);
              return (
                <div
                  key={reminder.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg">{reminder.icon}</span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {reminder.title}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                      {done}/{total} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${color.dot} transition-all duration-500`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
