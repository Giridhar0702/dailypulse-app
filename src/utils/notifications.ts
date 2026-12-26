import type { Reminder } from '../types';
import { formatTime12h } from './date';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function triggerVibration(urgent: boolean): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(urgent ? [220, 100, 220, 100, 320] : [160, 80, 160]);
    } catch {
      // Ignore vibration errors on unsupported devices
    }
  }
}

function buildNotificationBody(reminder: Reminder, scheduledTime: string, isFollowUp: boolean): string {
  const parts: string[] = [];
  if (isFollowUp) parts.push('Follow-up reminder — still pending');
  if (reminder.kind === 'medicine') {
    if (reminder.dosage) parts.push(reminder.dosage);
    if (reminder.foodTiming && reminder.foodTiming !== 'anytime') {
      parts.push(reminder.foodTiming.replace('_', ' '));
    }
  }
  if (reminder.notes) parts.push(reminder.notes);
  if (parts.length === 0) {
    parts.push(`Scheduled for ${formatTime12h(scheduledTime)}`);
  }
  return parts.join(' • ');
}

export async function sendSystemNotification(
  reminder: Reminder,
  occurrenceKey: string,
  scheduledTime: string,
  isFollowUp: boolean = false
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  const title = isFollowUp
    ? `⏰ Reminder: ${reminder.title}`
    : reminder.kind === 'medicine'
      ? `💊 Time for ${reminder.title}`
      : `${reminder.icon} ${reminder.title}`;

  const body = buildNotificationBody(reminder, scheduledTime, isFollowUp);

  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    actions?: Array<{ action: string; title: string }>;
  } = {
    body,
    icon: '/icons/icon.svg',
    badge: '/icons/icon.svg',
    tag: occurrenceKey,
    renotify: isFollowUp,
    requireInteraction: reminder.kind === 'medicine' || reminder.persistent,
    vibrate: reminder.kind === 'medicine' ? [220, 100, 220, 100, 320] : [160, 80, 160],
    data: {
      reminderId: reminder.id,
      occurrenceKey,
    },
    actions: [
      { action: 'done', title: reminder.kind === 'medicine' ? 'Mark Taken' : 'Done' },
      { action: 'snooze', title: 'Snooze 10m' },
    ],
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, {
      body: options.body,
      icon: options.icon,
      tag: options.tag,
      requireInteraction: options.requireInteraction,
    });
    return true;
  } catch {
    return false;
  }
}
