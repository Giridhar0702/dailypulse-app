import { useState } from 'react';
import { Bell, Check, ChevronRight, Clock, RotateCcw, SkipForward } from 'lucide-react';
import type { ScheduledOccurrence } from '../types';
import { formatCountdown, formatIntervalLabel, formatTime12h, getReadableToday } from '../utils/date';
import { ReminderIcon } from './ReminderIcon';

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
  const skippedCount = occurrences.filter((o) => o.status === 'skipped').length;
  const pendingCount = totalCount - doneCount - skippedCount;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const filtered = occurrences.filter((o) => {
    if (filter === 'pending') {
      return o.status === 'due' || o.status === 'upcoming' || o.status === 'snoozed' || o.status === 'missed';
    }
    if (filter === 'done') return o.status === 'done' || o.status === 'skipped';
    return true;
  });

  const dueList = filtered.filter((o) => o.status === 'due');
  const upcomingList = filtered.filter((o) => o.status === 'upcoming' || o.status === 'snoozed' || o.status === 'missed');
  const completedList = filtered.filter((o) => o.status === 'done' || o.status === 'skipped');

  // Progress ring math
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (percent / 100) * circumference;

  const renderRow = (occ: ScheduledOccurrence, isLast: boolean) => {
    const isDone = occ.status === 'done';
    const isSkipped = occ.status === 'skipped';
    const isDue = occ.status === 'due';
    const isSnoozed = occ.status === 'snoozed';
    const isMedicine = occ.reminder.kind === 'medicine';

    return (
      <div
        key={occ.occurrenceKey}
        className={`px-4 py-3.5 transition-colors ${
          !isLast ? 'border-b border-slate-100 dark:border-white/[0.05]' : ''
        }`}
      >
        <div className="flex items-center gap-3.5">
          {/* Clean circular check button */}
          <button
            type="button"
            onClick={() => (isDone || isSkipped ? onUndo(occ) : onMarkDone(occ))}
            aria-label={isDone ? 'Undo completion' : 'Mark done'}
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90 ${
              isDone
                ? 'bg-teal-600 text-white'
                : isDue
                  ? 'border-2 border-rose-500 bg-rose-50/50 dark:bg-rose-950/30'
                  : isSkipped
                    ? 'border-2 border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800'
                    : 'border-[1.8px] border-slate-300 dark:border-slate-600 hover:border-teal-500'
            }`}
          >
            {isDone && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </button>

          {/* Content */}
          <button
            type="button"
            onClick={() => onOpenAlert(occ)}
            className="flex-1 min-w-0 text-left flex items-center gap-3"
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDone || isSkipped
                  ? 'bg-slate-100 dark:bg-slate-800/60 text-slate-400'
                  : isMedicine
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                    : 'bg-teal-50/80 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
              }`}
            >
              <ReminderIcon icon={occ.reminder.icon} className="w-[18px] h-[18px]" strokeWidth={2} />
            </span>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p
                  className={`text-[14px] font-semibold truncate ${
                    isDone || isSkipped
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {occ.reminder.title}
                </p>
                {isMedicine && !isDone && !isSkipped && (
                  <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-rose-500" title="Tablet" />
                )}
              </div>

              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {formatTime12h(occ.scheduledTime)}
                </span>
                {occ.reminder.kind === 'interval' && occ.reminder.intervalMinutes
                  ? ` · ${formatIntervalLabel(occ.reminder.intervalMinutes)}`
                  : ''}
                {isMedicine && occ.reminder.dosage ? ` · ${occ.reminder.dosage}` : ''}
                {isDue ? ' · Due now' : ''}
                {isSnoozed && occ.snoozeUntil ? ` · Snoozed ${formatCountdown(occ.snoozeUntil, nowMs)}` : ''}
                {isSkipped ? ' · Skipped' : ''}
              </p>
            </div>
          </button>

          {/* Right action */}
          {isDone || isSkipped ? (
            <button
              type="button"
              onClick={() => onUndo(occ)}
              title="Undo"
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          ) : (
            <ChevronRight
              className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0"
              onClick={() => onOpenAlert(occ)}
            />
          )}
        </div>

        {/* Clean inline actions for due items */}
        {isDue && (
          <div className="flex items-center gap-2 mt-3 pl-9">
            <button
              type="button"
              onClick={() => onMarkDone(occ)}
              className="px-3.5 py-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[12px] font-semibold active:scale-95 transition-transform"
            >
              {isMedicine ? 'Mark Taken' : 'Done'}
            </button>
            <button
              type="button"
              onClick={() => onSnooze(occ, 10)}
              className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[12px] font-medium hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors"
            >
              Snooze 10m
            </button>
            <button
              type="button"
              onClick={() => onSkip(occ)}
              className="ml-auto p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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
      {/* Minimal Header with Progress Ring */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            {getReadableToday()}
          </p>
          <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Today
          </h1>
        </div>

        <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
          <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              strokeWidth="4"
              className="stroke-slate-200 dark:stroke-slate-800"
            />
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="stroke-teal-600 dark:stroke-teal-400 transition-all duration-500"
            />
          </svg>
          <span className="absolute text-[12px] font-bold text-slate-900 dark:text-white tabular-nums">
            {percent}%
          </span>
        </div>
      </div>

      {/* Subtle Notification Prompt */}
      {notificationPermission === 'default' && (
        <div className="clean-card rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-slate-900 dark:text-white">Enable alerts</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Get timely reminders on your phone.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestPermission}
            className="shrink-0 px-3 py-1.5 rounded-full bg-teal-600 hover:bg-teal-700 text-white text-[12px] font-semibold transition-colors"
          >
            Allow
          </button>
        </div>
      )}

      {/* Clean Up Next Card */}
      {nextOccurrence ? (
        <div
          onClick={() => onOpenAlert(nextOccurrence)}
          className="clean-card rounded-3xl p-5 cursor-pointer transition-transform active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    nextOccurrence.status === 'due' ? 'bg-rose-500' : 'bg-teal-500'
                  }`}
                />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {nextOccurrence.status === 'due' ? 'Due Now' : 'Up Next'}
                </span>
              </div>

              <h2 className="text-[19px] font-bold text-slate-900 dark:text-white tracking-tight mt-2 truncate flex items-center gap-2">
                <ReminderIcon
                  icon={nextOccurrence.reminder.icon}
                  className={`w-5 h-5 shrink-0 ${
                    nextOccurrence.status === 'due'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-teal-600 dark:text-teal-400'
                  }`}
                />
                <span className="truncate">{nextOccurrence.reminder.title}</span>
              </h2>

              <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span className="tabular-nums">{formatTime12h(nextOccurrence.scheduledTime)}</span>
                {nextOccurrence.reminder.kind === 'medicine' && nextOccurrence.reminder.dosage
                  ? ` · ${nextOccurrence.reminder.dosage}`
                  : ''}
              </p>
            </div>

            <div className="text-right shrink-0">
              <p
                className={`text-[22px] font-bold tabular-nums leading-none ${
                  nextOccurrence.status === 'due'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-teal-600 dark:text-teal-400'
                }`}
              >
                {nextOccurrence.status === 'due'
                  ? 'Now'
                  : formatCountdown(
                      nextOccurrence.status === 'snoozed' && nextOccurrence.snoozeUntil
                        ? nextOccurrence.snoozeUntil
                        : nextOccurrence.scheduledTimestamp,
                      nowMs
                    )}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {nextOccurrence.status === 'due' ? 'tap to open' : 'left'}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[12px]">
            <span className="text-slate-500 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white font-semibold tabular-nums">
                {doneCount}
              </strong>{' '}
              of {totalCount} completed today
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMarkDone(nextOccurrence);
              }}
              className="px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors"
            >
              {nextOccurrence.reminder.kind === 'medicine' ? 'Mark Taken' : 'Complete'}
            </button>
          </div>
        </div>
      ) : (
        <div className="clean-card rounded-3xl p-7 text-center">
          <img
            src="/images/empty-today.svg"
            alt="No reminders"
            className="w-36 h-24 mx-auto object-contain select-none"
          />
          <h2 className="text-[16px] font-bold text-slate-900 dark:text-white mt-3">
            {totalCount === 0 ? 'No reminders yet' : 'All clear for today'}
          </h2>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
            {totalCount === 0
              ? 'Tap + to create your first reminder.'
              : 'Every task on your list is complete.'}
          </p>
        </div>
      )}

      {/* Segmented Control */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-200/60 dark:bg-slate-800/70">
        {(
          [
            { id: 'all', label: `All · ${totalCount}` },
            { id: 'pending', label: `Left · ${pendingCount}` },
            { id: 'done', label: `Done · ${doneCount}` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-2 rounded-xl text-[12px] font-semibold transition-all ${
              filter === tab.id
                ? 'bg-white dark:bg-[#1b222e] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grouped Lists */}
      {dueList.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Due Now
          </h3>
          <div className="clean-card rounded-2xl overflow-hidden">
            {dueList.map((occ, idx) => renderRow(occ, idx === dueList.length - 1))}
          </div>
        </section>
      )}

      {upcomingList.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Schedule
          </h3>
          <div className="clean-card rounded-2xl overflow-hidden">
            {upcomingList.map((occ, idx) => renderRow(occ, idx === upcomingList.length - 1))}
          </div>
        </section>
      )}

      {completedList.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Completed
          </h3>
          <div className="clean-card rounded-2xl overflow-hidden">
            {completedList.map((occ, idx) => renderRow(occ, idx === completedList.length - 1))}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className="py-12 text-center text-[13px] text-slate-400">No items here.</div>
      )}
    </div>
  );
}
