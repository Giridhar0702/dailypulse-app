import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  LocalNotifications,
  type ActionPerformed,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { Reminder } from '../types';
import { getReminderTimesForDate } from './scheduler';
import { getTodayKey } from './date';

interface DailyPulseAlarmPlugin {
  scheduleAlarms(options: {
    alarms: Array<{
      id: number;
      title: string;
      body: string;
      reminderId: string;
      scheduledTime: string;
      kind: string;
      hour: number;
      minute: number;
    }>;
  }): Promise<{ scheduled: number }>;
  cancelAll(): Promise<void>;
  testAlarm(options?: { delayMs?: number; title?: string; body?: string }): Promise<void>;
  getPermissionsStatus(): Promise<{
    notifications: boolean;
    exactAlarm: boolean;
    ignoringBattery: boolean;
  }>;
  openBatterySettings(): Promise<void>;
  openExactAlarmSettings(): Promise<void>;
}

const DailyPulseAlarm = registerPlugin<DailyPulseAlarmPlugin>('DailyPulseAlarm');

export const CHANNEL_DEFAULT = 'dailypulse-alerts-v2';
export const CHANNEL_MEDICINE = 'dailypulse-medicine-v2';

const ACTION_TYPE_TASK = 'DAILYPULSE_TASK_ACTIONS';
const ACTION_TYPE_MEDICINE = 'DAILYPULSE_MEDICINE_ACTIONS';

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

function stableNotificationId(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2_000_000_000) + 1;
}

export async function getNativeAlarmPermissionStatus(): Promise<{
  notifications: boolean;
  exactAlarm: boolean;
  ignoringBattery: boolean;
}> {
  if (!isNativePlatform()) {
    return { notifications: false, exactAlarm: true, ignoringBattery: true };
  }
  try {
    return await DailyPulseAlarm.getPermissionsStatus();
  } catch {
    return { notifications: false, exactAlarm: true, ignoringBattery: true };
  }
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await DailyPulseAlarm.openBatterySettings();
  } catch {
    // Ignore
  }
}

export async function openExactAlarmPermissionSettings(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await DailyPulseAlarm.openExactAlarmSettings();
  } catch {
    // Ignore
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const status = await LocalNotifications.requestPermissions();
    if (status.display !== 'granted') return false;

    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') {
        await DailyPulseAlarm.openExactAlarmSettings();
      }
    } catch {
      // Older Android or unsupported
    }

    return true;
  } catch {
    return false;
  }
}

export async function getNativeNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNativePlatform()) return 'unsupported';
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return 'granted';
    if (status.display === 'denied') return 'denied';
    return 'default';
  } catch {
    return 'unsupported';
  }
}

async function ensureChannelsAndActions(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_DEFAULT,
      name: 'DailyPulse Pop-up Reminders',
      description: 'Heads-up pop-up reminders for intervals and daily tasks',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#0D9488',
    });
    await LocalNotifications.createChannel({
      id: CHANNEL_MEDICINE,
      name: 'DailyPulse Tablet & Medicine Alerts',
      description: 'Urgent heads-up pop-up alerts for tablets and medicines',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#F43F5E',
    });
  } catch {
    // Ignore
  }

  try {
    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: ACTION_TYPE_TASK,
          actions: [
            { id: 'done', title: 'Done' },
            { id: 'snooze', title: 'Snooze 10m' },
          ],
        },
        {
          id: ACTION_TYPE_MEDICINE,
          actions: [
            { id: 'done', title: 'Mark Taken' },
            { id: 'snooze', title: 'Snooze 10m' },
          ],
        },
      ],
    });
  } catch {
    // Ignore
  }
}

export function addNativeNotificationActionListener(
  callback: (payload: {
    actionId: string;
    reminderId?: string;
    scheduledTime?: string;
    isFollowUp?: boolean;
  }) => void
): () => void {
  if (!isNativePlatform()) return () => {};

  let removeFn: (() => void) | null = null;
  LocalNotifications.addListener('localNotificationActionPerformed', (event: ActionPerformed) => {
    const extra = (event.notification.extra || {}) as {
      reminderId?: string;
      scheduledTime?: string;
      isFollowUp?: boolean;
    };
    callback({
      actionId: event.actionId,
      reminderId: extra.reminderId,
      scheduledTime: extra.scheduledTime,
      isFollowUp: extra.isFollowUp,
    });
  })
    .then((handle) => {
      removeFn = () => handle.remove();
    })
    .catch(() => {});

  return () => {
    if (removeFn) removeFn();
  };
}

function buildBody(reminder: Reminder): string {
  const parts: string[] = [];
  if (reminder.kind === 'medicine') {
    if (reminder.dosage) parts.push(reminder.dosage);
    if (reminder.foodTiming && reminder.foodTiming !== 'anytime') {
      parts.push(reminder.foodTiming.replace('_', ' '));
    }
  }
  if (reminder.notes) parts.push(reminder.notes);
  return parts.length > 0 ? parts.join(' • ') : 'Tap to view & mark done';
}

/**
 * Schedules BOTH native AlarmManager exact full-screen alarms (ring + vibrate + wake lock screen
 * even when the app is completely closed) AND Capacitor local notifications.
 */
export async function syncNativeScheduledNotifications(
  reminders: Reminder[],
  enabled: boolean
): Promise<void> {
  if (!isNativePlatform()) return;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    if (!enabled) {
      try {
        await DailyPulseAlarm.cancelAll();
      } catch {
        // Ignore
      }
      return;
    }

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    await ensureChannelsAndActions();

    const todayKey = getTodayKey();
    const notifications: LocalNotificationSchema[] = [];
    const exactAlarms: Array<{
      id: number;
      title: string;
      body: string;
      reminderId: string;
      scheduledTime: string;
      kind: string;
      hour: number;
      minute: number;
    }> = [];

    for (const reminder of reminders) {
      if (!reminder.enabled) continue;
      const times = getReminderTimesForDate(reminder, todayKey);
      const isMedicine = reminder.kind === 'medicine';
      const titleText = isMedicine ? `Medicine: ${reminder.title}` : reminder.title;
      const bodyText = buildBody(reminder);

      for (const hhmm of times) {
        const [hour, minute] = hhmm.split(':').map(Number);
        if (Number.isNaN(hour) || Number.isNaN(minute)) continue;

        const key = `${reminder.id}|${hhmm}`;
        const id = stableNotificationId(key);

        exactAlarms.push({
          id,
          title: titleText,
          body: bodyText,
          reminderId: reminder.id,
          scheduledTime: hhmm,
          kind: reminder.kind,
          hour,
          minute,
        });

        notifications.push({
          id,
          title: titleText,
          body: bodyText,
          channelId: isMedicine ? CHANNEL_MEDICINE : CHANNEL_DEFAULT,
          actionTypeId: isMedicine ? ACTION_TYPE_MEDICINE : ACTION_TYPE_TASK,
          autoCancel: true,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
          extra: {
            reminderId: reminder.id,
            scheduledTime: hhmm,
            isFollowUp: false,
          },
        });

        if (isMedicine && reminder.followUpMinutes && reminder.followUpMinutes > 0) {
          const totalMin = (hour * 60 + minute + reminder.followUpMinutes) % 1440;
          const fHour = Math.floor(totalMin / 60);
          const fMinute = totalMin % 60;
          const fId = stableNotificationId(`${key}|followup`);
          const fTitle = `Follow-up: ${reminder.title}`;
          const fBody = `Still pending. ${bodyText}`;

          exactAlarms.push({
            id: fId,
            title: fTitle,
            body: fBody,
            reminderId: reminder.id,
            scheduledTime: hhmm,
            kind: 'medicine',
            hour: fHour,
            minute: fMinute,
          });
        }
      }
    }

    // Schedule native Android AlarmClock alarms (rings, vibrates & wakes screen even when app is closed!)
    try {
      await DailyPulseAlarm.scheduleAlarms({ alarms: exactAlarms.slice(0, 60) });
    } catch {
      // Fallback to Capacitor LocalNotifications below
      const capped = notifications.slice(0, 60);
      if (capped.length > 0) {
        await LocalNotifications.schedule({ notifications: capped });
      }
    }
  } catch {
    // Fail gracefully
  }
}

export async function scheduleNativeSnoozeNotification(
  reminder: Reminder,
  scheduledTime: string,
  minutes: number
): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await ensureChannelsAndActions();
    const isMedicine = reminder.kind === 'medicine';
    await LocalNotifications.schedule({
      notifications: [
        {
          id: stableNotificationId(`snooze-${reminder.id}-${scheduledTime}-${Date.now()}`),
          title: `Snoozed: ${reminder.title}`,
          body: buildBody(reminder),
          channelId: isMedicine ? CHANNEL_MEDICINE : CHANNEL_DEFAULT,
          actionTypeId: isMedicine ? ACTION_TYPE_MEDICINE : ACTION_TYPE_TASK,
          autoCancel: true,
          schedule: {
            at: new Date(Date.now() + minutes * 60 * 1000),
            allowWhileIdle: true,
          },
          extra: {
            reminderId: reminder.id,
            scheduledTime,
            isFollowUp: true,
          },
        },
      ],
    });
  } catch {
    // Fail gracefully
  }
}

export async function sendNativeTestNotification(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) return false;
    await DailyPulseAlarm.testAlarm({
      delayMs: 4000,
      title: 'DailyPulse Alarm Test',
      body: 'Full-screen alarm with ringtone & vibration works even when closed.',
    });
    return true;
  } catch {
    return false;
  }
}
