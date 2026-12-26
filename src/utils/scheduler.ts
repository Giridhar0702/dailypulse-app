import type { CompletionRecord, Reminder, ScheduledOccurrence, SnoozeEntry } from '../types';
import {
  getDateKeyOffset,
  getTodayKey,
  minutesToHHMM,
  parseTimeToMinutes,
  timestampForDateTime,
} from './date';

export function makeOccurrenceKey(reminderId: string, dateKey: string, hhmm: string): string {
  return `${reminderId}|${dateKey}|${hhmm}`;
}

export function isReminderActiveOnDay(reminder: Reminder, dateKey: string): boolean {
  if (!reminder.enabled) return false;
  if (!reminder.daysOfWeek || reminder.daysOfWeek.length === 0) return true;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return reminder.daysOfWeek.includes(dow);
}

/**
 * Generates all scheduled HH:MM slots for a reminder on a given dateKey.
 */
export function getReminderTimesForDate(reminder: Reminder, dateKey: string): string[] {
  if (!isReminderActiveOnDay(reminder, dateKey)) return [];

  if (reminder.kind === 'daily' || reminder.kind === 'medicine') {
    return reminder.time ? [reminder.time] : [];
  }

  // interval reminder
  const interval = Math.max(5, Math.min(720, reminder.intervalMinutes || 60));
  const startMin = parseTimeToMinutes(reminder.startTime || '08:00');
  const endMin = parseTimeToMinutes(reminder.endTime || '21:00');
  if (endMin < startMin) return [];

  const times: string[] = [];
  for (let m = startMin; m <= endMin; m += interval) {
    times.push(minutesToHHMM(m));
    if (times.length > 48) break; // safety cap
  }
  return times;
}

export function buildOccurrencesForDate(
  reminders: Reminder[],
  completions: Record<string, CompletionRecord>,
  snoozes: Record<string, SnoozeEntry>,
  dateKey: string = getTodayKey(),
  nowMs: number = Date.now()
): ScheduledOccurrence[] {
  const occurrences: ScheduledOccurrence[] = [];

  for (const reminder of reminders) {
    const times = getReminderTimesForDate(reminder, dateKey);
    for (const hhmm of times) {
      const key = makeOccurrenceKey(reminder.id, dateKey, hhmm);
      const scheduledTimestamp = timestampForDateTime(dateKey, hhmm);
      const completion = completions[key];
      const snooze = snoozes[key];

      let status: ScheduledOccurrence['status'] = 'upcoming';
      if (completion) {
        status = completion.status;
      } else if (snooze && snooze.snoozeUntil > nowMs) {
        status = 'snoozed';
      } else if (snooze && snooze.snoozeUntil <= nowMs) {
        status = 'due';
      } else {
        const diffMs = nowMs - scheduledTimestamp;
        const graceMs = reminder.kind === 'medicine' ? 4 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000;
        if (diffMs >= 0 && diffMs <= graceMs) {
          status = 'due';
        } else if (diffMs > graceMs) {
          status = 'missed';
        } else {
          status = 'upcoming';
        }
      }

      occurrences.push({
        occurrenceKey: key,
        reminder,
        date: dateKey,
        scheduledTime: hhmm,
        scheduledTimestamp,
        status,
        completedAt: completion?.completedAt,
        snoozeUntil: snooze?.snoozeUntil,
        followUpCount: snooze?.followUpCount,
      });
    }
  }

  occurrences.sort((a, b) => a.scheduledTimestamp - b.scheduledTimestamp);
  return occurrences;
}

export function findNextOccurrence(
  occurrences: ScheduledOccurrence[],
  nowMs: number = Date.now()
): ScheduledOccurrence | null {
  // Prioritize any snoozed item that is soonest, or due medicine, or upcoming
  const pending = occurrences.filter((o) => o.status === 'due' || o.status === 'snoozed' || o.status === 'upcoming');
  if (pending.length === 0) return null;

  const due = pending.filter((o) => o.status === 'due');
  if (due.length > 0) {
    // Most urgent first (medicine first, then earliest)
    due.sort((a, b) => {
      if (a.reminder.kind === 'medicine' && b.reminder.kind !== 'medicine') return -1;
      if (b.reminder.kind === 'medicine' && a.reminder.kind !== 'medicine') return 1;
      return a.scheduledTimestamp - b.scheduledTimestamp;
    });
    return due[0];
  }

  const withEffectiveTime = pending.map((o) => ({
    occ: o,
    at: o.status === 'snoozed' && o.snoozeUntil ? o.snoozeUntil : o.scheduledTimestamp,
  }));
  withEffectiveTime.sort((a, b) => Math.abs(a.at - nowMs) - Math.abs(b.at - nowMs));
  const future = withEffectiveTime.filter((x) => x.at >= nowMs).sort((a, b) => a.at - b.at);
  return future[0]?.occ || withEffectiveTime[0]?.occ || null;
}

export interface DayStat {
  dateKey: string;
  total: number;
  done: number;
  percent: number;
}

export function computeWeeklyStats(
  reminders: Reminder[],
  completions: Record<string, CompletionRecord>
): DayStat[] {
  const days: DayStat[] = [];
  for (let i = -6; i <= 0; i++) {
    const dateKey = getDateKeyOffset(i);
    let total = 0;
    let done = 0;
    for (const r of reminders) {
      const times = getReminderTimesForDate(r, dateKey);
      total += times.length;
      for (const hhmm of times) {
        const key = makeOccurrenceKey(r.id, dateKey, hhmm);
        if (completions[key]?.status === 'done') {
          done += 1;
        }
      }
    }
    days.push({
      dateKey,
      total,
      done,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    });
  }
  return days;
}

export function computeCurrentStreak(
  reminders: Reminder[],
  completions: Record<string, CompletionRecord>
): number {
  let streak = 0;
  for (let i = 0; i >= -30; i--) {
    const dateKey = getDateKeyOffset(i);
    let total = 0;
    let done = 0;
    for (const r of reminders) {
      const times = getReminderTimesForDate(r, dateKey);
      total += times.length;
      for (const hhmm of times) {
        const key = makeOccurrenceKey(r.id, dateKey, hhmm);
        if (completions[key]?.status === 'done') done += 1;
      }
    }
    if (total === 0) continue;
    if (done > 0 && done / total >= 0.5) {
      streak += 1;
    } else if (i === 0) {
      // Don't break streak on today if day is still in progress
      continue;
    } else {
      break;
    }
  }
  return streak;
}
