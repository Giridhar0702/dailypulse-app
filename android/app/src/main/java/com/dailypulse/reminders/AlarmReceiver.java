package com.dailypulse.reminders;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import androidx.core.app.NotificationCompat;

public class AlarmReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "dailypulse-fullscreen-alarm-v1";
    public static final String EXTRA_ID = "alarm_id";
    public static final String EXTRA_TITLE = "alarm_title";
    public static final String EXTRA_BODY = "alarm_body";
    public static final String EXTRA_REMINDER_ID = "reminder_id";
    public static final String EXTRA_TIME = "scheduled_time";
    public static final String EXTRA_KIND = "kind";
    public static final String EXTRA_HOUR = "repeat_hour";
    public static final String EXTRA_MINUTE = "repeat_minute";

    @Override
    public void onReceive(Context context, Intent intent) {
        int alarmId = intent.getIntExtra(EXTRA_ID, (int) (System.currentTimeMillis() % 100000));
        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        String reminderId = intent.getStringExtra(EXTRA_REMINDER_ID);
        String scheduledTime = intent.getStringExtra(EXTRA_TIME);
        String kind = intent.getStringExtra(EXTRA_KIND);
        int repeatHour = intent.getIntExtra(EXTRA_HOUR, -1);
        int repeatMinute = intent.getIntExtra(EXTRA_MINUTE, -1);

        if (title == null || title.isEmpty()) title = "DailyPulse Reminder";
        if (body == null || body.isEmpty()) body = "It is time for your scheduled task.";

        // Wake the CPU briefly so vibration, sound & full-screen intent fire reliably
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.PARTIAL_WAKE_LOCK,
                    "dailypulse:alarm_wakelock"
            );
            wl.acquire(10_000L);
        }

        // Trigger immediate native vibration even when the app is closed
        vibrateNow(context, "medicine".equals(kind));

        ensureAlarmChannel(context);

        // Full-screen intent opens MainActivity right over the lock screen
        Intent fullScreenIntent = new Intent(context, MainActivity.class);
        fullScreenIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        if (reminderId != null) fullScreenIntent.putExtra(EXTRA_REMINDER_ID, reminderId);
        if (scheduledTime != null) fullScreenIntent.putExtra(EXTRA_TIME, scheduledTime);
        fullScreenIntent.putExtra("from_alarm", true);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent fullScreenPi = PendingIntent.getActivity(
                context,
                alarmId,
                fullScreenIntent,
                piFlags
        );

        Uri alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (alarmSound == null) {
            alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(context.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSound(alarmSound)
                .setVibrate(new long[]{0, 450, 200, 450, 200, 600})
                .setAutoCancel(true)
                .setOngoing(false)
                .setContentIntent(fullScreenPi)
                .setFullScreenIntent(fullScreenPi, true);

        Notification notification = builder.build();
        notification.flags |= Notification.FLAG_INSISTENT; // Keep ringing until tapped/dismissed

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(alarmId, notification);
        }

        // Re-schedule for the next day if this is a daily repeating alarm
        if (repeatHour >= 0 && repeatMinute >= 0) {
            AlarmPlugin.scheduleDailyExact(
                    context,
                    alarmId,
                    title,
                    body,
                    reminderId,
                    scheduledTime,
                    kind,
                    repeatHour,
                    repeatMinute,
                    true
            );
        }
    }

    private void vibrateNow(Context context, boolean urgent) {
        try {
            long[] pattern = urgent
                    ? new long[]{0, 500, 180, 500, 180, 700, 180, 500}
                    : new long[]{0, 400, 180, 400, 180, 500};

            Vibrator vibrator = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vibrator = vm.getDefaultVibrator();
            } else {
                vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibrator != null && vibrator.hasVibrator()) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
            }
        } catch (Exception ignored) {
        }
    }

    public static void ensureAlarmChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing != null) return;

            Uri alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (alarmSound == null) {
                alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            }

            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .build();

            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "DailyPulse Full-Screen Alarms",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Rings, vibrates, and opens full-screen even when the app is closed or screen is locked.");
            channel.setSound(alarmSound, attrs);
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[]{0, 450, 200, 450, 200, 600});
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            channel.setBypassDnd(true);
            nm.createNotificationChannel(channel);
        }
    }
}
