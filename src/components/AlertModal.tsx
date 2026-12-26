import { useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  CheckSquare,
  Clock,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ActiveAlert } from '../types';
import { formatTime12h } from '../utils/date';
import { startAlarmLoop } from '../utils/sound';
import { ReminderIcon } from './ReminderIcon';

interface AlertModalProps {
  alert: ActiveAlert;
  defaultSnoozeMinutes: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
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

function getCurrentClockLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function AlertModal({
  alert,
  defaultSnoozeMinutes,
  soundEnabled,
  vibrationEnabled,
  onDone,
  onSnooze,
  onSkip,
  onClose,
}: AlertModalProps) {
  const { reminder, scheduledTime, isFollowUp } = alert;
  const steps = reminder.steps?.filter((s) => s.trim().length > 0) || [];
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([]);
  const [muted, setMuted] = useState(false);
  const [clockLabel, setClockLabel] = useState(() => getCurrentClockLabel());

  const isMedicine = reminder.kind === 'medicine';

  useEffect(() => {
    setCheckedSteps(steps.map(() => false));
    setMuted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert.occurrenceKey]);

  // Keep live alarm clock updated
  useEffect(() => {
    const id = window.setInterval(() => setClockLabel(getCurrentClockLabel()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  // Continuous looping vibration & chime until dismissed or muted
  useEffect(() => {
    if (muted) return;
    return startAlarmLoop(isMedicine, soundEnabled, vibrationEnabled);
  }, [alert.occurrenceKey, isMedicine, muted, soundEnabled, vibrationEnabled]);

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const snoozeOptions = Array.from(new Set([5, defaultSnoozeMinutes, 15])).sort((a, b) => a - b);

  const bgGradient = isMedicine
    ? 'from-[#2a0f18] via-[#1c1018] to-[#0b0f14]'
    : 'from-[#072625] via-[#0b1b1d] to-[#0b0f14]';

  const ringColor = isMedicine ? 'bg-rose-500/25' : 'bg-teal-400/25';
  const accentText = isMedicine ? 'text-rose-300' : 'text-teal-300';
  const primaryBtn = isMedicine
    ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-[0_12px_32px_rgba(244,63,94,0.35)]'
    : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-[0_12px_32px_rgba(20,184,166,0.35)]';

  return (
    <div
      className={`fixed inset-0 z-50 bg-gradient-to-b ${bgGradient} text-white flex flex-col justify-between safe-top safe-bottom px-6 overflow-y-auto no-scrollbar animate-slide-up`}
    >
      {/* Top Bar */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between pt-3">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-[11px] font-semibold uppercase tracking-wider ${accentText}`}
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>
            {isFollowUp
              ? 'Follow-up Alarm'
              : isMedicine
                ? 'Medicine Alarm'
                : reminder.kind === 'interval'
                  ? 'Interval Alarm'
                  : 'Daily Alarm'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute alarm' : 'Silence alarm'}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4 text-white/70" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {!reminder.persistent && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Center Hero Alarm Display */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center text-center my-auto py-8">
        <p className="text-[44px] sm:text-[52px] font-bold tracking-tight tabular-nums leading-none text-white/95">
          {clockLabel}
        </p>

        <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-white/10 mt-8 mb-7">
          {!muted && (
            <>
              <span className={`absolute inset-0 rounded-full ${ringColor} animate-pulse-ring`} />
              <span
                className={`absolute -inset-4 rounded-full ${ringColor} animate-pulse-ring`}
                style={{ animationDelay: '0.6s' }}
              />
            </>
          )}
          <ReminderIcon icon={reminder.icon} className={`relative w-12 h-12 ${accentText}`} strokeWidth={1.8} />
        </div>

        <h1 className="text-[28px] font-bold tracking-tight leading-tight text-white">
          {reminder.title}
        </h1>

        <p className="text-[14px] text-white/70 mt-2 flex items-center gap-1.5 tabular-nums">
          <Clock className="w-3.5 h-3.5" />
          Scheduled for {formatTime12h(scheduledTime)}
        </p>

        {isMedicine && (reminder.dosage || reminder.foodTiming) && (
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {reminder.dosage && (
              <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-white/12 text-white">
                {reminder.dosage}
              </span>
            )}
            {reminder.foodTiming && (
              <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-white/12 text-white">
                {FOOD_LABELS[reminder.foodTiming] || reminder.foodTiming}
              </span>
            )}
          </div>
        )}

        {reminder.notes && (
          <p className="text-[14px] text-white/75 mt-4 max-w-xs leading-relaxed">
            {reminder.notes}
          </p>
        )}

        {steps.length > 0 && (
          <div className="w-full mt-6 rounded-2xl bg-white/[0.07] border border-white/10 overflow-hidden divide-y divide-white/10 text-left">
            {steps.map((step, idx) => {
              const checked = checkedSteps[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleStep(idx)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-white/[0.05]"
                >
                  {checked ? (
                    <CheckSquare className={`w-4 h-4 shrink-0 ${accentText}`} />
                  ) : (
                    <Square className="w-4 h-4 text-white/40 shrink-0" />
                  )}
                  <span className={checked ? 'line-through text-white/45' : 'text-white/90'}>
                    {step}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Action Controls */}
      <div className="w-full max-w-md mx-auto pb-5 space-y-3">
        <button
          type="button"
          onClick={onDone}
          className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-[16px] active:scale-[0.98] transition-all ${primaryBtn}`}
        >
          <Check className="w-5 h-5" strokeWidth={2.8} />
          <span>{isMedicine ? 'Mark Tablet Taken' : 'Mark as Done'}</span>
        </button>

        <div className="grid grid-cols-3 gap-2">
          {snoozeOptions.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onSnooze(mins)}
              className="py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-[13px] font-semibold transition-colors"
            >
              Snooze {mins}m
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="w-full py-2 text-[13px] text-white/55 hover:text-white/85 font-medium transition-colors"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
