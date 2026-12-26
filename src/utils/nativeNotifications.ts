import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type ActionPerformed,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { Reminder } from '../types';
import { getReminderTimesForDate } from './scheduler';
import { getTodayKey } from './date';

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

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const status = await LocalNotifications.requestPermissions();
    if (status.display !== 'granted') return false;

    // On Android 12+, also request exact alarm setting if needed
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') {
        await LocalNotifications.changeExactNotificationSetting();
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

/**
 * Ensures Android 8+ MAX-importance channels & interactive pop-up action buttons exist.
 * Importance 5 (MAX) + visibility 1 (PUBLIC) guarantees heads-up pop-up banners
 * even over other apps and on the lock screen.
 */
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
    // Ignore on platforms that don't support channels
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
    // Ignore if already registered or unsupported
  }
}

/**
 * Registers a listener for when the user taps a native pop-up notification or one of its action buttons.
 */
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
 * Re-schedules native Android local notifications for all enabled reminders.
 * Fires as exact heads-up pop-up alerts even when the app is closed or screen is locked.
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

    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    await ensureChannelsAndActions();

    const todayKey = getTodayKey();
    const notifications: LocalNotificationSchema[] = [];

    for (const reminder of reminders) {
      if (!reminder.enabled) continue;
      const times = getReminderTimesForDate(reminder, todayKey);
      const isMedicine = reminder.kind === 'medicine';

      for (const hhmm of times) {
        const [hour, minute] = hhmm.split(':').map(Number);
        if (Number.isNaN(hour) || Number.isNaN(minute)) continue;

        const key = `${reminder.id}|${hhmm}`;
        notifications.push({
          id: stableNotificationId(key),
          title: isMedicine ? `💊 Time for ${reminder.title}` : `${reminder.icon} ${reminder.title}`,
          body: buildBody(reminder),
          channelId: isMedicine ? CHANNEL_MEDICINE : CHANNEL_DEFAULT,
          actionTypeId: isMedicine ? ACTION_TYPE_MEDICINE : ACTION_TYPE_TASK,
          autoCancel: true,
          schedule: {
            on: {
              hour,
              minute,
            },
            repeats: true,
            allowWhileIdle: true,
          },
          extra: {
            reminderId: reminder.id,
            scheduledTime: hhmm,
            isFollowUp: false,
          },
        });

        // Add automatic follow-up pop-up alert for tablets if configured
        if (isMedicine && reminder.followUpMinutes && reminder.followUpMinutes > 0) {
          const totalMin = (hour * 60 + minute + reminder.followUpMinutes) % 1440;
          const fHour = Math.floor(totalMin / 60);
          const fMinute = totalMin % 60;
          notifications.push({
            id: stableNotificationId(`${key}|followup`),
            title: `⏰ Follow-up: ${reminder.title}`,
            body: `Still pending? ${buildBody(reminder)}`,
            channelId: CHANNEL_MEDICINE,
            actionTypeId: ACTION_TYPE_MEDICINE,
            autoCancel: true,
            schedule: {
              on: {
                hour: fHour,
                minute: fMinute,
              },
              repeats: true,
              allowWhileIdle: true,
            },
            extra: {
              reminderId: reminder.id,
              scheduledTime: hhmm,
              isFollowUp: true,
            },
          });
        }
      }
    }

    // Android AlarmManager cap guard (schedule up to 60 daily repeating slots)
    const capped = notifications.slice(0, 60);
    if (capped.length > 0) {
      await LocalNotifications.schedule({ notifications: capped });
    }
  } catch {
    // Fail gracefully if OS denies alarm scheduling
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
          title: isMedicine ? `⏰ Snoozed: ${reminder.title}` : `⏰ ${reminder.title}`,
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
    await ensureChannelsAndActions();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: stableNotificationId(`test-${Date.now()}`),
          title: '💊 DailyPulse Pop-up Alert',
          body: 'Heads-up alerts are active! You will get pop-ups even when the app is closed.',
          channelId: CHANNEL_MEDICINE,
          actionTypeId: ACTION_TYPE_MEDICINE,
          autoCancel: true,
          schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
