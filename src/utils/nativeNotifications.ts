import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { Reminder } from '../types';
import { getReminderTimesForDate } from './scheduler';
import { getTodayKey } from './date';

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
    return status.display === 'granted';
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
 * Ensures notification channels exist on Android 8+ for normal vs tablet/urgent alerts.
 */
async function ensureChannels(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: 'dailypulse-default',
      name: 'Daily Reminders',
      description: 'Repeating habits and daily one-time tasks',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
    await LocalNotifications.createChannel({
      id: 'dailypulse-medicine',
      name: 'Tablets & Medicine Alerts',
      description: 'High-priority medicine and process notifications',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Ignore on platforms that don't support channels
  }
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
 * Runs only on native Capacitor platforms; safe no-op in browsers.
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

    await ensureChannels();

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
          channelId: isMedicine ? 'dailypulse-medicine' : 'dailypulse-default',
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
          },
        });

        // Add one automatic follow-up alert for tablets if configured
        if (isMedicine && reminder.followUpMinutes && reminder.followUpMinutes > 0) {
          const totalMin = (hour * 60 + minute + reminder.followUpMinutes) % 1440;
          const fHour = Math.floor(totalMin / 60);
          const fMinute = totalMin % 60;
          notifications.push({
            id: stableNotificationId(`${key}|followup`),
            title: `⏰ Follow-up: ${reminder.title}`,
            body: `Still pending? ${buildBody(reminder)}`,
            channelId: 'dailypulse-medicine',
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

export async function sendNativeTestNotification(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) return false;
    await ensureChannels();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: stableNotificationId(`test-${Date.now()}`),
          title: '💊 DailyPulse Test Alert',
          body: 'Native Android notifications are working! You will get alerts even when the app is closed.',
          channelId: 'dailypulse-medicine',
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
