import { useEffect, useState } from 'react';
import { BatteryCharging, Bell, CheckCircle2, Clock } from 'lucide-react';
import {
  getNativeAlarmPermissionStatus,
  isNativePlatform,
  openBatteryOptimizationSettings,
  openExactAlarmPermissionSettings,
} from '../utils/nativeNotifications';

interface PermissionGateProps {
  onEnableNotifications: () => Promise<void>;
  onContinueAnyway?: () => void;
}

export function PermissionGate({ onEnableNotifications, onContinueAnyway }: PermissionGateProps) {
  const [nativeStatus, setNativeStatus] = useState({
    notifications: false,
    exactAlarm: true,
    ignoringBattery: true,
  });
  const [busy, setBusy] = useState(false);

  const isNative = isNativePlatform();

  const refreshStatus = async () => {
    if (!isNative) return;
    const status = await getNativeAlarmPermissionStatus();
    setNativeStatus(status);
  };

  useEffect(() => {
    refreshStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnable = async () => {
    setBusy(true);
    try {
      await onEnableNotifications();
      await refreshStatus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#f6f7f9] dark:bg-[#0b0f14] text-slate-900 dark:text-white flex flex-col justify-between px-6 py-8 safe-top safe-bottom overflow-y-auto no-scrollbar">
      <div className="max-w-sm mx-auto w-full flex flex-col items-center text-center my-auto space-y-5">
        <img
          src="/images/alarm-hero.svg"
          alt="Alarm notification illustration"
          className="w-56 h-40 object-contain select-none"
        />

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Required Setup
          </p>
          <h1 className="text-[24px] font-bold tracking-tight leading-tight">
            Enable Alarms & Notifications
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
            DailyPulse needs notification permission so your reminders ring, vibrate, and pop up
            full-screen even when the app is closed or your screen is off.
          </p>
        </div>

        <div className="w-full clean-card rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.06] text-left">
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                Notifications
              </p>
              <p className="text-[11px] text-slate-400">Required for sound & pop-up alerts</p>
            </div>
            {isNative && nativeStatus.notifications && (
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            )}
          </div>

          {isNative && (
            <>
              <button
                type="button"
                onClick={async () => {
                  await openExactAlarmPermissionSettings();
                  setTimeout(refreshStatus, 800);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Exact alarms
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {nativeStatus.exactAlarm ? 'Enabled' : 'Tap to allow on-time alerts'}
                  </p>
                </div>
                {nativeStatus.exactAlarm && (
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await openBatteryOptimizationSettings();
                  setTimeout(refreshStatus, 800);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <BatteryCharging className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Unrestricted battery
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {nativeStatus.ignoringBattery
                      ? 'Enabled'
                      : 'Tap so phone won’t sleep alarms'}
                  </p>
                </div>
                {nativeStatus.ignoringBattery && (
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="max-w-sm mx-auto w-full space-y-2.5 pt-4">
        <button
          type="button"
          disabled={busy}
          onClick={handleEnable}
          className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[14px] font-semibold active:scale-[0.99] transition-transform disabled:opacity-60"
        >
          {busy ? 'Enabling…' : 'Enable Notifications & Alarms'}
        </button>

        {onContinueAnyway && (
          <button
            type="button"
            onClick={onContinueAnyway}
            className="w-full py-2 text-[12px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            Check again later
          </button>
        )}
      </div>
    </div>
  );
}
