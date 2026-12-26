export type ReminderKind = 'interval' | 'daily' | 'medicine';

export type FoodTiming = 'before_food' | 'after_food' | 'with_food' | 'anytime';

export interface Reminder {
  id: string;
  title: string;
  kind: ReminderKind;
  enabled: boolean;
  icon: string;
  color: string;
  notes?: string;

  /** For 'interval': repeat every N minutes */
  intervalMinutes?: number;
  /** Active window start (HH:MM) for 'interval' */
  startTime?: string;
  /** Active window end (HH:MM) for 'interval' */
  endTime?: string;

  /** For 'daily' and 'medicine': time of day (HH:MM) */
  time?: string;
  /** Days of week active: 0=Sun .. 6=Sat. Empty or undefined = every day */
  daysOfWeek?: number[];

  /** Medicine / process notification specifics */
  dosage?: string;
  foodTiming?: FoodTiming;
  /** Step-by-step instructions shown inside the alert */
  steps?: string[];
  /** Follow-up nag interval (in minutes) if not marked done */
  followUpMinutes?: number;
  /** Require explicit confirmation (persistent alert) */
  persistent?: boolean;

  createdAt: number;
}

export type CompletionStatus = 'done' | 'skipped';

export interface CompletionRecord {
  /** Unique key e.g. `${reminderId}|${YYYY-MM-DD}|${HH:MM}` */
  occurrenceKey: string;
  reminderId: string;
  date: string;
  scheduledTime: string;
  status: CompletionStatus;
  completedAt: number;
}

export interface SnoozeEntry {
  occurrenceKey: string;
  reminderId: string;
  scheduledTime: string;
  snoozeUntil: number;
  followUpCount: number;
}

export interface AppSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:MM
  quietHoursEnd: string;   // HH:MM
  defaultSnoozeMinutes: number;
  theme: 'system' | 'light' | 'dark';
  hasCompletedOnboarding: boolean;
}

export interface AppData {
  reminders: Reminder[];
  completions: Record<string, CompletionRecord>;
  snoozes: Record<string, SnoozeEntry>;
  settings: AppSettings;
}

export interface ScheduledOccurrence {
  occurrenceKey: string;
  reminder: Reminder;
  date: string;
  scheduledTime: string; // HH:MM
  scheduledTimestamp: number;
  status: 'upcoming' | 'due' | 'done' | 'skipped' | 'missed' | 'snoozed';
  completedAt?: number;
  snoozeUntil?: number;
  followUpCount?: number;
}

export interface ActiveAlert {
  occurrenceKey: string;
  reminder: Reminder;
  scheduledTime: string;
  triggeredAt: number;
  isFollowUp: boolean;
}

export type TabId = 'today' | 'reminders' | 'progress' | 'settings';
