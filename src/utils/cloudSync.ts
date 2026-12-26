import { supabase } from '../lib/supabase';
import type { AppData, AppSettings, CompletionRecord, FoodTiming, Reminder, ReminderKind } from '../types';
import { computeCurrentStreak, computeWeeklyStats } from './scheduler';

interface DbReminderRow {
  id: string;
  user_id: string;
  title: string;
  kind: ReminderKind;
  enabled: boolean;
  icon: string;
  color: string;
  notes: string | null;
  interval_minutes: number | null;
  start_time: string | null;
  end_time: string | null;
  time: string | null;
  days_of_week: number[] | null;
  dosage: string | null;
  food_timing: FoodTiming | null;
  steps: string[] | null;
  follow_up_minutes: number | null;
  persistent: boolean | null;
  created_at: number;
}

interface DbCompletionRow {
  occurrence_key: string;
  user_id: string;
  reminder_id: string;
  date: string;
  scheduled_time: string;
  status: 'done' | 'skipped';
  completed_at: number;
}

function reminderToDb(reminder: Reminder, userId: string): DbReminderRow {
  return {
    id: reminder.id,
    user_id: userId,
    title: reminder.title,
    kind: reminder.kind,
    enabled: reminder.enabled,
    icon: reminder.icon,
    color: reminder.color,
    notes: reminder.notes ?? null,
    interval_minutes: reminder.intervalMinutes ?? null,
    start_time: reminder.startTime ?? null,
    end_time: reminder.endTime ?? null,
    time: reminder.time ?? null,
    days_of_week: reminder.daysOfWeek ?? null,
    dosage: reminder.dosage ?? null,
    food_timing: reminder.foodTiming ?? null,
    steps: reminder.steps ?? [],
    follow_up_minutes: reminder.followUpMinutes ?? null,
    persistent: reminder.persistent ?? false,
    created_at: reminder.createdAt,
  };
}

function dbToReminder(row: DbReminderRow): Reminder {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    enabled: row.enabled,
    icon: row.icon,
    color: row.color,
    notes: row.notes ?? undefined,
    intervalMinutes: row.interval_minutes ?? undefined,
    startTime: row.start_time ?? undefined,
    endTime: row.end_time ?? undefined,
    time: row.time ?? undefined,
    daysOfWeek: row.days_of_week ?? undefined,
    dosage: row.dosage ?? undefined,
    foodTiming: row.food_timing ?? undefined,
    steps: Array.isArray(row.steps) ? row.steps : undefined,
    followUpMinutes: row.follow_up_minutes ?? undefined,
    persistent: row.persistent ?? undefined,
    createdAt: Number(row.created_at),
  };
}

export async function pushReminderToCloud(userId: string, reminder: Reminder): Promise<void> {
  await supabase.from('reminders').upsert(reminderToDb(reminder, userId), { onConflict: 'id' });
}

export async function deleteReminderFromCloud(reminderId: string): Promise<void> {
  await supabase.from('reminders').delete().eq('id', reminderId);
}

export async function pushCompletionToCloud(
  userId: string,
  record: CompletionRecord
): Promise<void> {
  const row: DbCompletionRow = {
    occurrence_key: record.occurrenceKey,
    user_id: userId,
    reminder_id: record.reminderId,
    date: record.date,
    scheduled_time: record.scheduledTime,
    status: record.status,
    completed_at: record.completedAt,
  };
  await supabase.from('completions').upsert(row, { onConflict: 'occurrence_key' });
}

export async function deleteCompletionFromCloud(occurrenceKey: string): Promise<void> {
  await supabase.from('completions').delete().eq('occurrence_key', occurrenceKey);
}

export async function pushDailyProgressToCloud(
  userId: string,
  reminders: Reminder[],
  completions: Record<string, CompletionRecord>
): Promise<void> {
  try {
    const weekly = computeWeeklyStats(reminders, completions);
    const streak = computeCurrentStreak(reminders, completions);
    const rows = weekly.map((day) => ({
      id: `${userId}|${day.dateKey}`,
      user_id: userId,
      date: day.dateKey,
      total_tasks: day.total,
      completed_tasks: day.done,
      percent: day.percent,
      streak,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length > 0) {
      await supabase.from('daily_progress').upsert(rows, { onConflict: 'id' });
    }
  } catch {
    // Ignore if optional daily_progress table hasn't been created yet
  }
}

export async function pushSettingsToCloud(userId: string, settings: AppSettings): Promise<void> {
  await supabase.from('user_settings').upsert(
    {
      user_id: userId,
      settings,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
}

/**
 * Performs a two-way merge between local app data and Supabase for the signed-in user.
 * Keeps local reminders on first sign-in so nothing is ever lost.
 */
export async function syncAppDataWithCloud(
  userId: string,
  localData: AppData
): Promise<{ data: AppData; error: string | null }> {
  try {
    const [remRes, compRes, setRes] = await Promise.all([
      supabase.from('reminders').select('*').eq('user_id', userId),
      supabase.from('completions').select('*').eq('user_id', userId),
      supabase.from('user_settings').select('settings').eq('user_id', userId).maybeSingle(),
    ]);

    if (remRes.error) return { data: localData, error: remRes.error.message };
    if (compRes.error) return { data: localData, error: compRes.error.message };

    const cloudReminders = (remRes.data as DbReminderRow[] | null)?.map(dbToReminder) || [];
    const cloudCompletions: Record<string, CompletionRecord> = {};
    for (const row of (compRes.data as DbCompletionRow[] | null) || []) {
      cloudCompletions[row.occurrence_key] = {
        occurrenceKey: row.occurrence_key,
        reminderId: row.reminder_id,
        date: row.date,
        scheduledTime: row.scheduled_time,
        status: row.status,
        completedAt: Number(row.completed_at),
      };
    }

    // If cloud is empty, push all local reminders & completions up
    if (cloudReminders.length === 0 && localData.reminders.length > 0) {
      await supabase
        .from('reminders')
        .upsert(localData.reminders.map((r) => reminderToDb(r, userId)), { onConflict: 'id' });
    }

    const mergedRemindersMap = new Map<string, Reminder>();
    for (const r of cloudReminders) mergedRemindersMap.set(r.id, r);
    for (const r of localData.reminders) {
      if (!mergedRemindersMap.has(r.id)) {
        mergedRemindersMap.set(r.id, r);
        await pushReminderToCloud(userId, r);
      }
    }

    const mergedCompletions: Record<string, CompletionRecord> = {
      ...localData.completions,
      ...cloudCompletions,
    };

    // Push any local completions missing in the cloud (e.g., done offline or before signing in)
    const missingCompletions = Object.values(localData.completions).filter(
      (rec) => !cloudCompletions[rec.occurrenceKey]
    );
    if (missingCompletions.length > 0) {
      await supabase.from('completions').upsert(
        missingCompletions.map((record) => ({
          occurrence_key: record.occurrenceKey,
          user_id: userId,
          reminder_id: record.reminderId,
          date: record.date,
          scheduled_time: record.scheduledTime,
          status: record.status,
          completed_at: record.completedAt,
        })),
        { onConflict: 'occurrence_key' }
      );
    }

    const mergedSettings: AppSettings = setRes.data?.settings
      ? { ...localData.settings, ...(setRes.data.settings as Partial<AppSettings>) }
      : localData.settings;

    if (!setRes.data?.settings) {
      await pushSettingsToCloud(userId, mergedSettings);
    }

    const finalReminders = Array.from(mergedRemindersMap.values()).sort(
      (a, b) => a.createdAt - b.createdAt
    );

    // Best-effort sync of aggregated daily progress summary table
    await pushDailyProgressToCloud(userId, finalReminders, mergedCompletions);

    return {
      data: {
        ...localData,
        reminders: finalReminders,
        completions: mergedCompletions,
        settings: mergedSettings,
      },
      error: null,
    };
  } catch (err) {
    return {
      data: localData,
      error: err instanceof Error ? err.message : 'Sync failed',
    };
  }
}
