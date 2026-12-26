import { useState, useEffect } from 'react';
import { BellRing, Check, Clock, Square, CheckSquare, X } from 'lucide-react';
import type { ActiveAlert } from '../types';
import { formatTime12h } from '../utils/date';

interface AlertModalProps {
  alert: ActiveAlert;
  defaultSnoozeMinutes: number;
  onDone: () => void;
  onSnooze: (minutes: number) => void;
  onSkip: () => void;
  onClose: () => void;
}

const FOOD_LABELS: Record<string, string> = {
  before_food: 'Before food',
  after_food: 'After food',
  with_food: 'With food',
  anytime: 'Anytime',
};

export function AlertModal({
  alert,
  defaultSnoozeMinutes,
  onDone,
  onSnooze,
  onSkip,
  onClose,
}: AlertModalProps) {
  const { reminder, scheduledTime, isFollowUp } = alert;
  const steps = reminder.steps?.filter((s) => s.trim().length > 0) || [];
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([]);

  useEffect(() => {
    setCheckedSteps(steps.map(() => false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert.occurrenceKey]);

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const isMedicine = reminder.kind === 'medicine';
  const snoozeOptions = Array.from(new Set([5, defaultSnoozeMinutes, 15])).sort((a, b) => a - b);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131820] shadow-2xl border border-slate-200/70 dark:border-white/[0.08] overflow-hidden animate-slide-up">
        <div className="px-6 pt-6 pb-4 relative">
          {!reminder.persistent && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="flex flex-col items-center text-center pt-2">
            <div
              className={`relative flex items-center justify-center w-16 h-16 rounded-2xl text-3xl mb-4 ${
                isMedicine
                  ? 'bg-rose-50 dark:bg-rose-950/50'
                  : 'bg-teal-50 dark:bg-teal-950/50'
              }`}
            >
              <span
                className={`absolute inset-0 rounded-2xl animate-pulse-ring ${
                  isMedicine ? 'bg-rose-400/25' : 'bg-teal-400/25'
                }`}
              />
              <span className="relative">{reminder.icon}</span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
                isMedicine ? 'text-rose-600 dark:text-rose-400' : 'text-teal-600 dark:text-teal-400'
              }`}
            >
              <BellRing className="w-3 h-3" />
              <span>
                {isFollowUp
                  ? 'Follow-up Reminder'
                  : isMedicine
                    ? 'Medicine Time'
                    : reminder.kind === 'interval'
                      ? 'Interval Reminder'
                      : 'Daily Task'}
              </span>
            </div>

            <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight mt-1.5">
              {reminder.title}
            </h2>

            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {formatTime12h(scheduledTime)}
            </p>

            {isMedicine && (reminder.dosage || reminder.foodTiming) && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {reminder.dosage && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    {reminder.dosage}
                  </span>
                )}
                {reminder.foodTiming && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    {FOOD_LABELS[reminder.foodTiming] || reminder.foodTiming}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 pb-6 space-y-4">
          {reminder.notes && (
            <p className="text-[13px] text-center text-slate-500 dark:text-slate-400 px-2">
              {reminder.notes}
            </p>
          )}

          {steps.length > 0 && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-white/[0.05] overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
              {steps.map((step, idx) => {
                const checked = checkedSteps[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleStep(idx)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[13px] transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.03]"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    )}
                    <span
                      className={
                        checked
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }
                    >
                      {step}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onDone}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-slate-900 dark:bg-white hover:opacity-90 active:scale-[0.99] text-white dark:text-slate-900 font-semibold text-[15px] transition-all"
          >
            <Check className="w-4 h-4" strokeWidth={2.8} />
            <span>{isMedicine ? 'Mark Tablet Taken' : 'Mark as Done'}</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            {snoozeOptions.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onSnooze(mins)}
                className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[13px] font-semibold transition-colors"
              >
                +{mins}m
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="w-full py-1 text-[12px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
