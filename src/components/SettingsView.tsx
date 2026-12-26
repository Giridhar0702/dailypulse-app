import { useRef } from 'react';
import {
  Bell,
  Download,
  Moon,
  RotateCcw,
  Smartphone,
  Upload,
  Volume2,
  Vibrate,
} from 'lucide-react';
import type { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  canInstallPwa: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRequestPermission: () => void;
  onTestNotification: () => void;
  onInstallPwa: () => void;
  onOpenInstallGuide: () => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetDefaults: () => void;
}

export function SettingsView({
  settings,
  notificationPermission,
  canInstallPwa,
  onUpdateSettings,
  onRequestPermission,
  onTestNotification,
  onInstallPwa,
  onOpenInstallGuide,
  onExportBackup,
  onImportBackup,
  onResetDefaults,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
        checked ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-5 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Alerts, quiet hours, phone installation & backup.
        </p>
      </div>

      {/* Install on Phone Card */}
      <div className="rounded-3xl p-5 bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-md">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold">Install DailyPulse on Your Phone</h2>
            <p className="text-xs text-white/85 mt-1">
              Add it to your home screen so it works offline like a real phone app.
            </p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex-1 py-2.5 rounded-xl bg-white text-teal-700 text-xs font-bold shadow-xs"
            >
              Install App Now
            </button>
          )}
          <button
            type="button"
            onClick={onOpenInstallGuide}
            className={`${canInstallPwa ? 'px-4' : 'flex-1'} py-2.5 rounded-xl bg-white/20 hover:bg-white/25 text-white text-xs font-semibold`}
          >
            How to Install
          </button>
        </div>
      </div>

      {/* Notifications & Sound */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Bell className="w-5 h-5 text-teal-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Browser / Phone Notifications</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Status:{' '}
                <span className="font-semibold capitalize">
                  {notificationPermission === 'granted' ? 'Enabled' : notificationPermission}
                </span>
              </p>
            </div>
          </div>
          {notificationPermission !== 'granted' ? (
            <button
              type="button"
              onClick={onRequestPermission}
              className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-semibold shrink-0"
            >
              Enable
            </button>
          ) : (
            <Toggle
              checked={settings.notificationsEnabled}
              onChange={(v) => onUpdateSettings({ notificationsEnabled: v })}
            />
          )}
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-sky-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Reminder Sound</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Play a gentle chime when due</p>
            </div>
          </div>
          <Toggle checked={settings.soundEnabled} onChange={(v) => onUpdateSettings({ soundEnabled: v })} />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Vibrate className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Vibration</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Vibrate on supported phones</p>
            </div>
          </div>
          <Toggle
            checked={settings.vibrationEnabled}
            onChange={(v) => onUpdateSettings({ vibrationEnabled: v })}
          />
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={onTestNotification}
            className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
          >
            Test Notification & Sound Now
          </button>
        </div>
      </section>

      {/* Quiet Hours & Snooze */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Moon className="w-5 h-5 text-violet-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Quiet Hours (Sleep Mode)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Silence non-medicine chimes at night</p>
            </div>
          </div>
          <Toggle
            checked={settings.quietHoursEnabled}
            onChange={(v) => onUpdateSettings({ quietHoursEnabled: v })}
          />
        </div>

        {settings.quietHoursEnabled && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Sleep Start</label>
              <input
                type="time"
                value={settings.quietHoursStart}
                onChange={(e) => onUpdateSettings({ quietHoursStart: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Wake Up</label>
              <input
                type="time"
                value={settings.quietHoursEnd}
                onChange={(e) => onUpdateSettings({ quietHoursEnd: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
              />
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">Default Snooze</span>
          <select
            value={settings.defaultSnoozeMinutes}
            onChange={(e) => onUpdateSettings({ defaultSnoozeMinutes: Number(e.target.value) })}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium"
          >
            <option value={5}>5 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
          </select>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</span>
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['system', 'light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ theme: mode })}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                  settings.theme === mode
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Backup & Data */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
        <p className="text-sm font-bold text-slate-900 dark:text-white">Backup & Data</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <Upload className="w-4 h-4" /> Import JSON
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
        <button
          type="button"
          onClick={() => {
            if (confirm('Reset all reminders back to the starter examples?')) {
              onResetDefaults();
            }
          }}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset to Starter Reminders
        </button>
      </section>
    </div>
  );
}
