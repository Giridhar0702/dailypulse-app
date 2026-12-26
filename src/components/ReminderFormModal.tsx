import { useState } from 'react';
import { CalendarClock, Pill, Plus, Repeat, Trash2, X } from 'lucide-react';
import type { FoodTiming, Reminder, ReminderKind } from '../types';
import { COLOR_OPTIONS, ICON_OPTIONS, QUICK_TEMPLATES } from '../data/presets';
import { ReminderIcon } from './ReminderIcon';

interface ReminderFormModalProps {
  initial?: Reminder | null;
  onSave: (reminder: Reminder) => void;
  onClose: () => void;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const INTERVAL_CHIPS = [15, 30, 45, 60, 90, 120, 180];
const FOLLOWUP_CHIPS = [0, 5, 10, 15, 30];

export function ReminderFormModal({ initial, onSave, onClose }: ReminderFormModalProps) {
  const [kind, setKind] = useState<ReminderKind>(initial?.kind || 'interval');
  const [title, setTitle] = useState(initial?.title || '');
  const [icon, setIcon] = useState(initial?.icon || 'droplets');
  const [color, setColor] = useState(initial?.color || 'teal');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [enabled, setEnabled] = useState(initial?.enabled ?? true);

  // Interval fields
  const [intervalMinutes, setIntervalMinutes] = useState(initial?.intervalMinutes || 60);
  const [startTime, setStartTime] = useState(initial?.startTime || '08:00');
  const [endTime, setEndTime] = useState(initial?.endTime || '21:00');

  // Daily / Medicine fields
  const [time, setTime] = useState(initial?.time || '08:00');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initial?.daysOfWeek && initial.daysOfWeek.length > 0 ? initial.daysOfWeek : [0, 1, 2, 3, 4, 5, 6]
  );

  // Medicine specifics
  const [dosage, setDosage] = useState(initial?.dosage || '1 tablet');
  const [foodTiming, setFoodTiming] = useState<FoodTiming>(initial?.foodTiming || 'after_food');
  const [steps, setSteps] = useState<string[]>(initial?.steps || []);
  const [newStep, setNewStep] = useState('');
  const [followUpMinutes, setFollowUpMinutes] = useState(initial?.followUpMinutes ?? 10);
  const [persistent, setPersistent] = useState(initial?.persistent ?? true);
  const [error, setError] = useState('');

  const applyTemplate = (draft: Omit<Reminder, 'id' | 'createdAt'>) => {
    setKind(draft.kind);
    setTitle(draft.title);
    setIcon(draft.icon);
    setColor(draft.color);
    setNotes(draft.notes || '');
    setIntervalMinutes(draft.intervalMinutes || 60);
    setStartTime(draft.startTime || '08:00');
    setEndTime(draft.endTime || '21:00');
    setTime(draft.time || '08:00');
    setDaysOfWeek(draft.daysOfWeek || [0, 1, 2, 3, 4, 5, 6]);
    setDosage(draft.dosage || '1 tablet');
    setFoodTiming(draft.foodTiming || 'after_food');
    setSteps(draft.steps || []);
    setFollowUpMinutes(draft.followUpMinutes ?? 10);
    setPersistent(draft.persistent ?? draft.kind === 'medicine');
    setError('');
  };

  const toggleDay = (d: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(d)) {
        return prev.length === 1 ? prev : prev.filter((x) => x !== d);
      }
      return [...prev, d].sort((a, b) => a - b);
    });
  };

  const addStep = () => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    setSteps((prev) => [...prev, trimmed]);
    setNewStep('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a reminder name.');
      return;
    }
    if (kind === 'interval' && startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    const reminder: Reminder = {
      id: initial?.id || `rem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      kind,
      enabled,
      icon,
      color,
      notes: notes.trim() || undefined,
      daysOfWeek,
      createdAt: initial?.createdAt || Date.now(),
    };

    if (kind === 'interval') {
      reminder.intervalMinutes = Math.max(5, Math.min(720, Number(intervalMinutes) || 60));
      reminder.startTime = startTime;
      reminder.endTime = endTime;
    } else {
      reminder.time = time;
    }

    if (kind === 'medicine') {
      reminder.dosage = dosage.trim() || undefined;
      reminder.foodTiming = foodTiming;
      reminder.steps = steps.filter((s) => s.trim().length > 0);
      reminder.followUpMinutes = followUpMinutes > 0 ? followUpMinutes : undefined;
      reminder.persistent = persistent;
    } else if (steps.length > 0) {
      reminder.steps = steps.filter((s) => s.trim().length > 0);
    }

    onSave(reminder);
  };

  const typeTabs: Array<{ id: ReminderKind; label: string; Icon: typeof Repeat }> = [
    { id: 'interval', label: 'Interval', Icon: Repeat },
    { id: 'daily', label: 'Daily Task', Icon: CalendarClock },
    { id: 'medicine', label: 'Medicine', Icon: Pill },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[3px] sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[90dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#131820] shadow-[0_24px_64px_rgba(15,23,42,0.24)] border border-slate-200/70 dark:border-white/[0.08] overflow-hidden animate-slide-up"
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-2.5 sm:hidden shrink-0">
          <span className="w-9 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Sticky Header */}
        <div className="flex items-center justify-between px-6 pt-4 pb-3.5 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              {initial ? 'Edit Reminder' : 'New Reminder'}
            </h2>
            <p className="text-[12px] text-slate-400 mt-0.5">
              {initial ? 'Update schedule or details' : 'Configure time, frequency & alerts'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body (scrollbar hidden cleanly) */}
        <form
          id="reminder-form"
          onSubmit={handleSubmit}
          className="overflow-y-auto no-scrollbar px-6 py-5 space-y-5 flex-1"
        >
          {/* Quick Templates */}
          {!initial && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Templates
              </p>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl.draft)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-[12px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <ReminderIcon icon={tpl.draft.icon} className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
                    <span>{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Segmented Reminder Type */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Type
            </p>
            <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
              {typeTabs.map(({ id, label, Icon }) => {
                const selected = kind === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setKind(id);
                      if (!initial) {
                        if (id === 'medicine') {
                          setIcon('pill');
                          setColor('rose');
                          setPersistent(true);
                        } else if (id === 'daily') {
                          setIcon('footprints');
                          setColor('emerald');
                          setPersistent(false);
                        } else {
                          setIcon('droplets');
                          setColor('teal');
                          setPersistent(false);
                        }
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[12px] font-semibold transition-all ${
                      selected
                        ? 'bg-white dark:bg-[#1e2633] text-slate-900 dark:text-white shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Reminder Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder={
                kind === 'medicine'
                  ? 'e.g., Vitamin D or Morning tablet'
                  : kind === 'interval'
                    ? 'e.g., Drink water'
                    : 'e.g., Morning walk'
              }
              className="w-full px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-teal-500/40 focus:bg-white dark:focus:bg-[#19202b] text-[14px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-500/10 transition-all"
            />
          </div>

          {/* Compact Icon & Color Row */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Appearance
            </p>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
              {ICON_OPTIONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                    icon === key
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs scale-105'
                      : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                  }`}
                >
                  <ReminderIcon icon={key} className="w-4 h-4" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5 pt-0.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  onClick={() => setColor(c.id)}
                  className={`w-6 h-6 rounded-full ${c.dot} transition-transform ${
                    color === c.id
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#131820] scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Schedule Section (Neutral, Refined Surface) */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Schedule
            </p>

            {kind === 'interval' ? (
              <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                    Repeat every
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={5}
                      max={720}
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                      className="w-20 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-center font-semibold text-[13px] tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                    <span className="text-[12px] text-slate-400">min</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {INTERVAL_CHIPS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setIntervalMinutes(m)}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${
                        intervalMinutes === m
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300'
                      }`}
                    >
                      {m < 60 ? `${m}m` : m % 60 === 0 ? `${m / 60}h` : `${Math.floor(m / 60)}h ${m % 60}m`}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200/60 dark:border-white/[0.06]">
                  <div className="pt-2">
                    <label className="text-[11px] font-medium text-slate-400">Active from</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[13px] font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                  </div>
                  <div className="pt-2">
                    <label className="text-[11px] font-medium text-slate-400">Until</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[13px] font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
                <div>
                  <label className="text-[11px] font-medium text-slate-400">Time</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[15px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400">Days</label>
                  <div className="grid grid-cols-7 gap-1.5 mt-1.5">
                    {DAY_LABELS.map((lbl, idx) => {
                      const active = daysOfWeek.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleDay(idx)}
                          className={`h-9 rounded-xl text-[12px] font-semibold transition-all ${
                            active
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                              : 'bg-white dark:bg-slate-900 text-slate-400 border border-slate-200/80 dark:border-white/[0.08]'
                          }`}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Medicine Details */}
          {kind === 'medicine' && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Medicine Details
              </p>
              <div className="rounded-2xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-slate-400">Dosage</label>
                    <input
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="1 tablet"
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-400">Timing</label>
                    <select
                      value={foodTiming}
                      onChange={(e) => setFoodTiming(e.target.value as FoodTiming)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    >
                      <option value="after_food">After food</option>
                      <option value="before_food">Before food</option>
                      <option value="with_food">With food</option>
                      <option value="anytime">Anytime</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-400">
                    Follow-up alert if not taken
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {FOLLOWUP_CHIPS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFollowUpMinutes(m)}
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-all ${
                          followUpMinutes === m
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]'
                        }`}
                      >
                        {m === 0 ? 'Off' : `Every ${m}m`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-slate-400">Checklist steps</label>
                  {steps.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex-1 text-[12px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200">
                        {idx + 1}. {s}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                        aria-label="Remove step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newStep}
                      onChange={(e) => setNewStep(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addStep();
                        }
                      }}
                      placeholder="Add step (e.g., Warm water)"
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/[0.08] text-[12px] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                    <button
                      type="button"
                      onClick={addStep}
                      className="px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/[0.06] cursor-pointer">
                  <span className="text-[12px] font-medium text-slate-700 dark:text-slate-200">
                    Keep alert open until marked taken
                  </span>
                  <input
                    type="checkbox"
                    checked={persistent}
                    onChange={(e) => setPersistent(e.target.checked)}
                    className="w-4 h-4 accent-teal-600 rounded"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Add helpful context or instructions..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-teal-500/40 focus:bg-white dark:focus:bg-[#19202b] text-[13px] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-500/10 resize-none transition-all"
            />
          </div>

          {initial && (
            <label className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 cursor-pointer">
              <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">Active</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-teal-600 rounded"
              />
            </label>
          )}

          {error && (
            <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}
        </form>

        {/* Sticky Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-white/[0.06] bg-white dark:bg-[#131820] flex gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[13px] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="reminder-form"
            className="flex-[2] py-3 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 active:scale-[0.99] text-white dark:text-slate-900 font-semibold text-[13px] transition-all"
          >
            {initial ? 'Save Changes' : 'Create Reminder'}
          </button>
        </div>
      </div>
    </div>
  );
}
