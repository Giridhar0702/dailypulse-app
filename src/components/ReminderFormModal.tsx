import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { FoodTiming, Reminder, ReminderKind } from '../types';
import { COLOR_OPTIONS, ICON_OPTIONS, QUICK_TEMPLATES } from '../data/presets';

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
  const [icon, setIcon] = useState(initial?.icon || '💧');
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131820] shadow-2xl border border-slate-200/70 dark:border-white/[0.08] animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {initial ? 'Edit Reminder' : 'New Reminder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {!initial && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Quick Templates
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl.draft)}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition-colors"
                  >
                    <span>{tpl.draft.icon}</span>
                    <span>{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Reminder Type */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Reminder Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'interval', label: 'Repeat Interval', emoji: '🔁' },
                  { id: 'daily', label: 'Daily Task', emoji: '✅' },
                  { id: 'medicine', label: 'Tablet / Meds', emoji: '💊' },
                ] as const
              ).map((opt) => {
                const selected = kind === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setKind(opt.id);
                      if (!initial) {
                        if (opt.id === 'medicine') {
                          setIcon('💊');
                          setColor('rose');
                          setPersistent(true);
                        } else if (opt.id === 'daily') {
                          setIcon('🚶');
                          setColor('emerald');
                          setPersistent(false);
                        } else {
                          setIcon('💧');
                          setColor('sky');
                          setPersistent(false);
                        }
                      }
                    }}
                    className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-2xl border text-xs font-semibold transition-all ${
                      selected
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-lg">{opt.emoji}</span>
                    <span className="text-center leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              What should I remind you?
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
                  ? 'e.g., Vitamin D / Morning tablet'
                  : kind === 'interval'
                    ? 'e.g., Drink water'
                    : 'e.g., Morning walk or Eat greens'
              }
              className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Icon & Color */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Icon & Color
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all ${
                    icon === em
                      ? 'bg-teal-100 dark:bg-teal-900/70 ring-2 ring-teal-500 scale-105'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="flex gap-2.5 pt-1">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  onClick={() => setColor(c.id)}
                  className={`w-7 h-7 rounded-full ${c.dot} transition-transform ${
                    color === c.id ? 'ring-2 ring-offset-2 ring-slate-700 dark:ring-white dark:ring-offset-slate-900 scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Schedule fields */}
          {kind === 'interval' ? (
            <div className="space-y-3 p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/60">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Repeat Every
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={5}
                    max={720}
                    value={intervalMinutes}
                    onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                    className="w-20 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center font-semibold text-sm"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">min</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INTERVAL_CHIPS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setIntervalMinutes(m)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      intervalMinutes === m
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {m < 60 ? `${m}m` : m % 60 === 0 ? `${m / 60}h` : `${Math.floor(m / 60)}h ${m % 60}m`}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Reminder Time
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="mt-1.5 w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Active Days</label>
                <div className="grid grid-cols-7 gap-1.5 mt-1.5">
                  {DAY_LABELS.map((lbl, idx) => {
                    const active = daysOfWeek.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className={`h-9 rounded-xl text-xs font-bold transition-colors ${
                          active
                            ? 'bg-teal-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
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

          {/* Medicine / Process notification fields */}
          {kind === 'medicine' && (
            <div className="space-y-3 p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/60">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Dosage</label>
                  <input
                    type="text"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="1 tablet"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Food Timing</label>
                  <select
                    value={foodTiming}
                    onChange={(e) => setFoodTiming(e.target.value as FoodTiming)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="after_food">After food</option>
                    <option value="before_food">Before food</option>
                    <option value="with_food">With food</option>
                    <option value="anytime">Anytime</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Follow-up alert if not taken
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FOLLOWUP_CHIPS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFollowUpMinutes(m)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        followUpMinutes === m
                          ? 'bg-rose-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {m === 0 ? 'Off' : `Every ${m}m`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Process Checklist Steps
                </label>
                {steps.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex-1 text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      {idx + 1}. {s}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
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
                    placeholder="Add step (e.g., Drink warm water)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addStep}
                    className="px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Keep alert on screen until marked taken
                </span>
                <input
                  type="checkbox"
                  checked={persistent}
                  onChange={(e) => setPersistent(e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
              </label>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Helpful instruction or motivation..."
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
            />
          </div>

          {initial && (
            <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 cursor-pointer">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Enabled</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-teal-600"
              />
            </label>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-[2] py-3 rounded-2xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-900 font-semibold text-sm transition-opacity"
            >
              {initial ? 'Save Changes' : 'Create Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
