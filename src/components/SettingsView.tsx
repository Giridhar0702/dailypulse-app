import { useRef } from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Moon,
  RotateCcw,
  Smartphone,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import type { AppSettings } from '../types';
import { CloudSyncCard } from './CloudSyncCard';

interface SettingsViewProps {
  settings: AppSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  canInstallPwa: boolean;
  userEmail: string | null;
  syncing: boolean;
  lastSyncedLabel: string | null;
  onSyncNow: () => void;
  onShowMessage: (msg: string) => void;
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
  userEmail,
  syncing,
  lastSyncedLabel,
  onSyncNow,
  onShowMessage,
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
        checked ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-6 pb-28">
      <div className="pt-1">
        <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">Preferences</p>
        <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
          Settings
        </h1>
      </div>

      {/* Cloud Sync Section */}
      <section className="space-y-2">
        <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Cloud Sync
        </h2>
        <CloudSyncCard
          userEmail={userEmail}
          syncing={syncing}
          lastSyncedLabel={lastSyncedLabel}
          onSyncNow={onSyncNow}
          onMessage={onShowMessage}
        />
      </section>

      {/* Alerts Section */}
      <section className="space-y-2">
        <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Alerts
        </h2>
        <div className="clean-card rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Bell className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <div>
                <p className="text-[14px] font-medium text-slate-900 dark:text-white">Notifications</p>
                <p className="text-[12px] text-slate-400 capitalize">
                  {notificationPermission === 'granted' ? 'Allowed' : notificationPermission}
                </p>
              </div>
            </div>
            {notificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={onRequestPermission}
                className="px-3 py-1.5 rounded-full bg-teal-600 text-white text-[12px] font-semibold shrink-0"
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

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Volume2 className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <p className="text-[14px] font-medium text-slate-900 dark:text-white">Sound chime</p>
            </div>
            <Toggle checked={settings.soundEnabled} onChange={(v) => onUpdateSettings({ soundEnabled: v })} />
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Vibrate className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <p className="text-[14px] font-medium text-slate-900 dark:text-white">Vibration</p>
            </div>
            <Toggle
              checked={settings.vibrationEnabled}
              onChange={(v) => onUpdateSettings({ vibrationEnabled: v })}
            />
          </div>

          <button
            type="button"
            onClick={onTestNotification}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
          >
            <span className="text-[14px] font-medium text-teal-600 dark:text-teal-400">
              Send test notification
            </span>
            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
          </button>
        </div>
      </section>

      {/* Schedule & Appearance */}
      <section className="space-y-2">
        <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          General
        </h2>
        <div className="clean-card rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
          <div className="px-4 py-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Moon className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
                <div>
                  <p className="text-[14px] font-medium text-slate-900 dark:text-white">Quiet hours</p>
                  <p className="text-[12px] text-slate-400">Silence non-tablet chimes at night</p>
                </div>
              </div>
              <Toggle
                checked={settings.quietHoursEnabled}
                onChange={(v) => onUpdateSettings({ quietHoursEnabled: v })}
              />
            </div>

            {settings.quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 pl-[30px]">
                <div>
                  <label className="text-[11px] font-medium text-slate-400">Start</label>
                  <input
                    type="time"
                    value={settings.quietHoursStart}
                    onChange={(e) => onUpdateSettings({ quietHoursStart: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-[13px] font-medium border-0 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400">End</label>
                  <input
                    type="time"
                    value={settings.quietHoursEnd}
                    onChange={(e) => onUpdateSettings({ quietHoursEnd: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-[13px] font-medium border-0 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-slate-900 dark:text-white">Default snooze</span>
            <select
              value={settings.defaultSnoozeMinutes}
              onChange={(e) => onUpdateSettings({ defaultSnoozeMinutes: Number(e.target.value) })}
              className="px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-[13px] font-medium border-0 focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
              <option value={5}>5 min</option>
              <option value={10}>10 min</option>
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
            </select>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-slate-900 dark:text-white">Theme</span>
            <div className="flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['system', 'light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-[#1e2633] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Phone & Data */}
      <section className="space-y-2">
        <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          App & Backup
        </h2>
        <div className="clean-card rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
          <button
            type="button"
            onClick={canInstallPwa ? onInstallPwa : onOpenInstallGuide}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Smartphone className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <span className="text-[14px] font-medium text-slate-900 dark:text-white">
                {canInstallPwa ? 'Install app on phone' : 'How to install on phone'}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
          </button>

          <button
            type="button"
            onClick={onExportBackup}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Download className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <span className="text-[14px] font-medium text-slate-900 dark:text-white">Export backup (JSON)</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Upload className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.8} />
              <span className="text-[14px] font-medium text-slate-900 dark:text-white">Import backup (JSON)</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirm('Reset all reminders back to the starter examples?')) {
                onResetDefaults();
              }
            }}
            className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-rose-50/60 dark:hover:bg-rose-950/30 transition-colors"
          >
            <RotateCcw className="w-[18px] h-[18px] text-rose-500 shrink-0" strokeWidth={1.8} />
            <span className="text-[14px] font-medium text-rose-600 dark:text-rose-400">
              Reset starter reminders
            </span>
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
      </section>
    </div>
  );
}
