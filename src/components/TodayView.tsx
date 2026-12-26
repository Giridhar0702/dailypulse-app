import { useState } from 'react';
import { Bell, Check, Clock, Play, RotateCcw, SkipForward } from 'lucide-react';
import type { ScheduledOccurrence } from '../types';
import { formatCountdown, formatIntervalLabel, formatTime12h, getReadableToday } from '../utils/date';
import { getColorClasses } from '../data/presets';

interface TodayViewProps {
  occurrences: ScheduledOccurrence[];
  nextOccurrence: ScheduledOccurrence | null;
  nowMs: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestPermission: () => void;
  onMarkDone: (occ: ScheduledOccurrence) => void;
  onUndo: (occ: ScheduledOccurrence) => void;
  onSkip: (occ: ScheduledOccurrence) => void;
  onSnooze: (occ: ScheduledOccurrence, minutes: number) => void;
  onOpenAlert: (occ: ScheduledOccurrence) => void;
}

type FilterId = 'all' | 'pending' | 'done';

export function TodayView({
  occurrences,
  nextOccurrence,
  nowMs,
  notificationPermission,
  onRequestPermission,
  onMarkDone,
  onUndo,
  onSkip,
  onSnooze,
  onOpenAlert,
}: TodayViewProps) {
  const [filter, setFilter] = useState<FilterId>('all');

  const totalCount = occurrences.length;
  const doneCount = occurrences.filter((o) => o.status === 'done').length;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const dueCount = occurrences.filter((o) => o.status === 'due').length;

  const filtered = occurrences.filter((o) => {
    if (filter === 'pending') return o.status === 'due' || o.status === 'upcoming' || o.status === 'snoozed' || o.status === 'missed';
    if (filter === 'done') return o.status === 'done' || o.status === 'skipped';
    return true;
  });

  const dueList = filtered.filter((o) => o.status === 'due');
  const upcomingList = filtered.filter((o) => o.status === 'upcoming' || o.status === 'snoozed' || o.status === 'missed');
  const completedList = filtered.filter((o) => o.status === 'done' || o.status === 'skipped');

  const renderCard = (occ: ScheduledOccurrence) => {
    const color = getColorClasses(occ.reminder.color);
    const isDone = occ.status === 'done';
    const isSkipped = occ.status === 'skipped';
    const isDue = occ.status === 'due';
    const isSnoozed = occ.status === 'snoozed';

    return (
      <div
        key={occ.occurrenceKey}
        className={`rounded-2xl p-3.5 border transition-all ${
          isDue
            ? 'bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-800 shadow-sm ring-1 ring-rose-200/70 dark:ring-rose-900/50'
            : isDone || isSkipped
              ? 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 opacity-75'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
        }`}
      >
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => (isDone || isSkipped ? onUndo(occ) : onMarkDone(occ))}
            aria-label={isDone ? 'Undo completion' : 'Mark done'}
            className={`mt-0.5 w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 transition-transform active:scale-95 ${
              isDone ? 'bg-emerald-100 dark:bg-emerald-950/60' : color.bg
            }`}
          >
            {isDone ? <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.8} /> : occ.reminder.icon}
          </button>

          <div className="flex-1 min-w-0" onClick={() => onOpenAlert(occ)}>
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-semibold truncate ${
                  isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-white'
                }`}
              >
                {occ.reminder.title}
              </span>
              {occ.reminder.kind === 'medicine' && !isDone && (
                <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase">
                  Tablet
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <Clock className="w-3 h-3" />
                {formatTime12h(occ.scheduledTime)}
              </span>
              {occ.reminder.kind === 'interval' && occ.reminder.intervalMinutes && (
                <span>{formatIntervalLabel(occ.reminder.intervalMinutes)}</span>
              )}
              {occ.reminder.kind === 'medicine' && occ.reminder.dosage && (
                <span>{occ.reminder.dosage}</span>
              )}
              {isDue && <span className="text-rose-600 dark:text-rose-400 font-semibold">• Due now</span>}
              {isSnoozed && occ.snoozeUntil && (
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  • Snoozed ({formatCountdown(occ.snoozeUntil, nowMs)})
                </span>
              )}
              {occ.status === 'missed' && (
                <span className="text-slate-400 font-medium">• Earlier</span>
              )}
              {isSkipped && <span className="text-slate-400 font-medium">• Skipped</span>}
            </div>

            {occ.reminder.notes && !isDone && !isSkipped && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{occ.reminder.notes}</p>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-1">
            {isDone || isSkipped ? (
              <button
                type="button"
                onClick={() => onUndo(occ)}
                title="Undo"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onMarkDone(occ)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  isDue
                    ? 'bg-teal-600 text-white hover:bg-teal-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                }`}
              >
                {occ.reminder.kind === 'medicine' ? 'Taken' : 'Done'}
              </button>
            )}
          </div>
        </div>

        {isDue && (
          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onOpenAlert(occ)}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" /> Open Alert
            </button>
            <button
              type="button"
              onClick={() => onSnooze(occ, 10)}
              className="flex-1 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
            >
              Snooze 10m
            </button>
            <button
              type="button"
              onClick={() => onSkip(occ)}
              className="px-3 py-1.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
              aria-label="Skip"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-400">
            {getReadableToday()}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Today&apos;s Schedule
          </h1>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{percent}%</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {doneCount}/{totalCount} done
          </p>
        </div>
      </div>

      {/* Notification permission prompt */}
      {notificationPermission === 'default' && (
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 text-amber-700 dark:text-amber-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200">Turn on phone alerts</p>
            <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
              Get timely notifications for tablets, water & daily tasks.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestPermission}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
          >
            Enable
          </button>
        </div>
      )}

      {/* Hero Next Reminder Card */}
      {nextOccurrence ? (
        <div
          onClick={() => onOpenAlert(nextOccurrence)}
          className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-md cursor-pointer transition-transform active:scale-[0.99] ${
            nextOccurrence.status === 'due'
              ? 'bg-gradient-to-br from-rose-500 to-rose-600'
              : 'bg-gradient-to-br from-teal-600 to-emerald-600'
          }`}
        >
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
          <div className="flex items-center justify-between gap-4 relative">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold uppercase tracking-wide">
                {nextOccurrence.status === 'due' ? 'Due Right Now' : 'Up Next'}
              </span>
              <h2 className="text-xl font-bold mt-2 truncate">
                {nextOccurrence.reminder.icon} {nextOccurrence.reminder.title}
              </h2>
              <p className="text-sm text-white/90 mt-0.5">
                {formatTime12h(nextOccurrence.scheduledTime)}
                {nextOccurrence.reminder.kind === 'medicine' && nextOccurrence.reminder.dosage
                  ? ` • ${nextOccurrence.reminder.dosage}`
                  : ''}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-extrabold tabular-nums">
                {nextOccurrence.status === 'due'
                  ? 'NOW'
                  : formatCountdown(
                      nextOccurrence.status === 'snoozed' && nextOccurrence.snoozeUntil
                        ? nextOccurrence.snoozeUntil
                        : nextOccurrence.scheduledTimestamp,
                      nowMs
                    )}
              </p>
              <p className="text-[11px] text-white/80">
                {nextOccurrence.status === 'due' ? 'Tap to open' : 'remaining'}
              </p>
            </div>
          </div>

          <div className="mt-4 h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="rounded-3xl p-6 text-center bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <div className="text-3xl mb-2">🎉</div>
          <h2 className="text-lg font-bold">All caught up for today!</h2>
          <p className="text-sm text-white/85 mt-1">
            {totalCount === 0
              ? 'Tap the + button below to add your first reminder.'
              : 'Great job staying on top of your health & habits.'}
          </p>
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${totalCount})` },
            { id: 'pending', label: `Pending (${totalCount - doneCount - occurrences.filter((o) => o.status === 'skipped').length})` },
            { id: 'done', label: `Done (${doneCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === tab.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lists */}
      {dueList.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Due Now ({dueCount})
          </h3>
          <div className="space-y-2.5">{dueList.map(renderCard)}</div>
        </section>
      )}

      {upcomingList.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Upcoming & Earlier
          </h3>
          <div className="space-y-2.5">{upcomingList.map(renderCard)}</div>
        </section>
      )}

      {completedList.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Completed ({completedList.length})
          </h3>
          <div className="space-y-2.5">{completedList.map(renderCard)}</div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Nothing here yet.
        </div>
      )}
    </div>
  );
}
