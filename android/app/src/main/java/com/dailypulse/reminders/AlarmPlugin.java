package com.dailypulse.reminders;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

@CapacitorPlugin(name = "DailyPulseAlarm")
public class AlarmPlugin extends Plugin {
    private static final String PREFS_NAME = "dailypulse_alarm_ids";
    private static final String KEY_IDS = "scheduled_ids";

    @PluginMethod
    public void scheduleAlarms(PluginCall call) {
        JSArray alarms = call.getArray("alarms");
        Context ctx = getContext();
        AlarmReceiver.ensureAlarmChannel(ctx);

        // Cancel previously scheduled alarms
        cancelAllInternal(ctx);

        if (alarms == null) {
            call.resolve();
            return;
        }

        Set<String> ids = new HashSet<>();
        for (int i = 0; i < alarms.length(); i++) {
            try {
                JSONObject item = alarms.getJSONObject(i);
                int id = item.getInt("id");
                String title = item.optString("title", "DailyPulse Reminder");
                String body = item.optString("body", "Time for your task");
                String reminderId = item.optString("reminderId", "");
                String scheduledTime = item.optString("scheduledTime", "");
                String kind = item.optString("kind", "daily");
                int hour = item.getInt("hour");
                int minute = item.getInt("minute");

                scheduleDailyExact(ctx, id, title, body, reminderId, scheduledTime, kind, hour, minute, false);
                ids.add(String.valueOf(id));
            } catch (Exception ignored) {
            }
        }

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putStringSet(KEY_IDS, ids).apply();

        JSObject ret = new JSObject();
        ret.put("scheduled", ids.size());
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        cancelAllInternal(getContext());
        call.resolve();
    }

    @PluginMethod
    public void testAlarm(PluginCall call) {
        Context ctx = getContext();
        AlarmReceiver.ensureAlarmChannel(ctx);
        int delayMs = call.getInt("delayMs", 4000);
        String title = call.getString("title", "DailyPulse Alarm Test");
        String body = call.getString("body", "Full-screen alarm with sound & vibration is working!");

        Intent intent = new Intent(ctx, AlarmReceiver.class);
        intent.putExtra(AlarmReceiver.EXTRA_ID, 999001);
        intent.putExtra(AlarmReceiver.EXTRA_TITLE, title);
        intent.putExtra(AlarmReceiver.EXTRA_BODY, body);
        intent.putExtra(AlarmReceiver.EXTRA_REMINDER_ID, "test-alarm");
        intent.putExtra(AlarmReceiver.EXTRA_TIME, "");
        intent.putExtra(AlarmReceiver.EXTRA_KIND, "medicine");

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 999001, intent, flags);

        long triggerAt = System.currentTimeMillis() + delayMs;
        setAlarmClock(ctx, triggerAt, pi, 999001);
        call.resolve();
    }

    @PluginMethod
    public void getPermissionsStatus(PluginCall call) {
        Context ctx = getContext();
        boolean notificationsGranted = true;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            notificationsGranted = nm.areNotificationsEnabled();
        }

        boolean exactAlarmGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) exactAlarmGranted = am.canScheduleExactAlarms();
        }

        boolean ignoringBattery = true;
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        if (pm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            ignoringBattery = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }

        JSObject ret = new JSObject();
        ret.put("notifications", notificationsGranted);
        ret.put("exactAlarm", exactAlarmGranted);
        ret.put("ignoringBattery", ignoringBattery);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(Uri.parse("package:" + ctx.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Context ctx = getContext();
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    public static void scheduleDailyExact(
            Context ctx,
            int id,
            String title,
            String body,
            String reminderId,
            String scheduledTime,
            String kind,
            int hour,
            int minute,
            boolean forceTomorrow
    ) {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        if (forceTomorrow || cal.getTimeInMillis() <= System.currentTimeMillis() + 5000L) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent intent = new Intent(ctx, AlarmReceiver.class);
        intent.putExtra(AlarmReceiver.EXTRA_ID, id);
        intent.putExtra(AlarmReceiver.EXTRA_TITLE, title);
        intent.putExtra(AlarmReceiver.EXTRA_BODY, body);
        intent.putExtra(AlarmReceiver.EXTRA_REMINDER_ID, reminderId);
        intent.putExtra(AlarmReceiver.EXTRA_TIME, scheduledTime);
        intent.putExtra(AlarmReceiver.EXTRA_KIND, kind);
        intent.putExtra(AlarmReceiver.EXTRA_HOUR, hour);
        intent.putExtra(AlarmReceiver.EXTRA_MINUTE, minute);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getBroadcast(ctx, id, intent, flags);

        setAlarmClock(ctx, cal.getTimeInMillis(), pi, id);
    }

    private static void setAlarmClock(Context ctx, long triggerAtMs, PendingIntent alarmPi, int id) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent showIntent = new Intent(ctx, MainActivity.class);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent showPi = PendingIntent.getActivity(ctx, id + 100000, showIntent, flags);

        try {
            AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAtMs, showPi);
            am.setAlarmClock(info, alarmPi);
        } catch (SecurityException se) {
            // Fallback if exact alarm permission was revoked
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, alarmPi);
        }
    }

    private static void cancelAllInternal(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        Set<String> ids = prefs.getStringSet(KEY_IDS, new HashSet<>());
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;

        for (String idStr : ids) {
            try {
                int id = Integer.parseInt(idStr);
                Intent intent = new Intent(ctx, AlarmReceiver.class);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, id, intent, flags);
                am.cancel(pi);
            } catch (Exception ignored) {
            }
        }
        prefs.edit().remove(KEY_IDS).apply();
    }
}
