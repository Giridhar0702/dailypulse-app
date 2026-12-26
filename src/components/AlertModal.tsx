import { useState, useEffect } from 'react';
import { BellRing, Check, CheckSquare, Clock, Square, X } from 'lucide-react';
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
  const accentBg = isMedicine
    ? 'bg-rose-500'
    : reminder.kind === 'interval'
      ? 'bg-sky-500'
      : 'bg-teal-600';

  const snoozeOptions = Array.from(new Set([5, defaultSnoozeMinutes, 15])).sort((a, b) => a - b);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-slide-up">
        <div className={`${accentBg} px-6 pt-6 pb-5 text-white relative`}>
          {!reminder.persistent && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-4">
            <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 text-3xl shrink-0">
              <span className={`absolute inset-0 rounded-2xl ${accentBg} opacity-40 animate-pulse-ring`} />
              <span className="relative">{reminder.icon}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-white/90 text-xs font-semibold uppercase tracking-wide">
                <BellRing className="w-3.5 h-3.5" />
                <span>
                  {isFollowUp
                    ? 'Follow-up Reminder'
                    : isMedicine
                      ? 'Medicine / Tablet Time'
                      : reminder.kind === 'interval'
                        ? 'Repeating Reminder'
                        : 'Daily Task'}
                </span>
              </div>
              <h2 className="text-xl font-bold leading-tight mt-1 truncate">{reminder.title}</h2>
              <p className="text-sm text-white/85 mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Scheduled for {formatTime12h(scheduledTime)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {isMedicine && (reminder.dosage || reminder.foodTiming) && (
            <div className="flex flex-wrap gap-2">
              {reminder.dosage && (
                <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900">
                  Dose: {reminder.dosage}
                </span>
              )}
              {reminder.foodTiming && (
                <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900">
                  {FOOD_LABELS[reminder.foodTiming] || reminder.foodTiming}
                </span>
              )}
            </div>
          )}

          {reminder.notes && (
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-2xl px-4 py-3">
              {reminder.notes}
            </p>
          )}

          {steps.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Process Checklist
              </p>
              <div className="space-y-1.5">
                {steps.map((step, idx) => {
                  const checked = checkedSteps[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleStep(idx)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm transition-colors border ${
                        checked
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 line-through'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>{step}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onDone}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white font-semibold text-base shadow-sm transition-all"
          >
            <Check className="w-5 h-5" strokeWidth={2.6} />
            <span>{isMedicine ? 'Mark Tablet Taken' : 'Mark as Done'}</span>
          </button>

          <div className="space-y-2">
            <p className="text-xs text-center text-slate-500 dark:text-slate-400">Remind me again in</p>
            <div className="grid grid-cols-3 gap-2">
              {snoozeOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onSnooze(mins)}
                  className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-colors"
                >
                  +{mins}m
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 font-medium"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
