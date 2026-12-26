import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  ActiveAlert,
  AppData,
  AppSettings,
  Reminder,
  ScheduledOccurrence,
  TabId,
} from './types';
import { DEFAULT_SETTINGS, STARTER_REMINDERS } from './data/presets';
import { getTodayKey, isTimeInQuietHours } from './utils/date';
import { buildOccurrencesForDate, findNextOccurrence } from './utils/scheduler';
import { exportAppDataJson, loadAppData, parseImportedData, saveAppData } from './utils/storage';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendSystemNotification,
  triggerVibration,
} from './utils/notifications';
import {
  addNativeNotificationActionListener,
  getNativeNotificationPermission,
  isNativePlatform,
  requestNativeNotificationPermission,
  scheduleNativeSnoozeNotification,
  sendNativeTestNotification,
  syncNativeScheduledNotifications,
} from './utils/nativeNotifications';
import { playDoneChime, playReminderChime } from './utils/sound';
import { supabase } from './lib/supabase';
import {
  deleteCompletionFromCloud,
  deleteReminderFromCloud,
  pushCompletionToCloud,
  pushReminderToCloud,
  pushSettingsToCloud,
  syncAppDataWithCloud,
} from './utils/cloudSync';
import type { User } from '@supabase/supabase-js';
import { BottomNav } from './components/BottomNav';
import { TodayView } from './components/TodayView';
import { RemindersView } from './components/RemindersView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { ReminderFormModal } from './components/ReminderFormModal';
import { AlertModal } from './components/AlertModal';
import { InstallModal } from './components/InstallModal';
import { PermissionGate } from './components/PermissionGate';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [activeAlert, setActiveAlert] = useState<ActiveAlert | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const [gateDismissed, setGateDismissed] = useState(false);

  const notifiedKeysRef = useRef<Map<string, number>>(new Map());
  const dataRef = useRef<AppData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const performCloudSync = useCallback(
    async (userId: string) => {
      setSyncing(true);
      try {
        const result = await syncAppDataWithCloud(userId, dataRef.current);
        if (result.error) {
          showToast(`Sync issue: ${result.error}`);
        } else {
          setData(result.data);
          setLastSyncedLabel(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          );
        }
      } finally {
        setSyncing(false);
      }
    },
    [showToast]
  );

  // Supabase auth session listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const user = sessionData.session?.user ?? null;
      setAuthUser(user);
      if (user) {
        performCloudSync(user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      if (user) {
        performCloudSync(user.id);
      } else {
        setLastSyncedLabel(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [performCloudSync]);

  // Persist data
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const mode = data.settings.theme;
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const useDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', useDark);
    };
    apply();
    if (data.settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [data.settings.theme]);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Quick-add URL shortcut (?action=add)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'add') {
      setEditingReminder(null);
      setFormOpen(true);
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Live clock tick every 10 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10_000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getTodayKey(new Date(nowMs));

  const todayOccurrences = useMemo(
    () => buildOccurrencesForDate(data.reminders, data.completions, data.snoozes, todayKey, nowMs),
    [data.reminders, data.completions, data.snoozes, todayKey, nowMs]
  );

  const nextOccurrence = useMemo(
    () => findNextOccurrence(todayOccurrences, nowMs),
    [todayOccurrences, nowMs]
  );

  const dueCount = useMemo(
    () => todayOccurrences.filter((o) => o.status === 'due').length,
    [todayOccurrences]
  );

  const markDone = useCallback(
    (occ: { occurrenceKey: string; reminder: Reminder; scheduledTime: string }) => {
      const record = {
        occurrenceKey: occ.occurrenceKey,
        reminderId: occ.reminder.id,
        date: todayKey,
        scheduledTime: occ.scheduledTime,
        status: 'done' as const,
        completedAt: Date.now(),
      };
      setData((prev) => {
        const nextSnoozes = { ...prev.snoozes };
        delete nextSnoozes[occ.occurrenceKey];
        return {
          ...prev,
          snoozes: nextSnoozes,
          completions: {
            ...prev.completions,
            [occ.occurrenceKey]: record,
          },
        };
      });
      if (authUser) pushCompletionToCloud(authUser.id, record);
      if (data.settings.soundEnabled) playDoneChime();
      setActiveAlert((prev) => (prev?.occurrenceKey === occ.occurrenceKey ? null : prev));
      showToast(occ.reminder.kind === 'medicine' ? 'Tablet marked taken!' : 'Marked as done!');
    },
    [authUser, data.settings.soundEnabled, showToast, todayKey]
  );

  const skipOccurrence = useCallback(
    (occ: { occurrenceKey: string; reminder: Reminder; scheduledTime: string }) => {
      const record = {
        occurrenceKey: occ.occurrenceKey,
        reminderId: occ.reminder.id,
        date: todayKey,
        scheduledTime: occ.scheduledTime,
        status: 'skipped' as const,
        completedAt: Date.now(),
      };
      setData((prev) => {
        const nextSnoozes = { ...prev.snoozes };
        delete nextSnoozes[occ.occurrenceKey];
        return {
          ...prev,
          snoozes: nextSnoozes,
          completions: {
            ...prev.completions,
            [occ.occurrenceKey]: record,
          },
        };
      });
      if (authUser) pushCompletionToCloud(authUser.id, record);
      setActiveAlert((prev) => (prev?.occurrenceKey === occ.occurrenceKey ? null : prev));
      showToast('Skipped for today.');
    },
    [authUser, showToast, todayKey]
  );

  const undoOccurrence = useCallback(
    (occ: ScheduledOccurrence) => {
      setData((prev) => {
        const next = { ...prev.completions };
        delete next[occ.occurrenceKey];
        return { ...prev, completions: next };
      });
      if (authUser) deleteCompletionFromCloud(occ.occurrenceKey);
      showToast('Restored to pending.');
    },
    [authUser, showToast]
  );

  const snoozeOccurrence = useCallback(
    (occ: { occurrenceKey: string; reminder: Reminder; scheduledTime: string }, minutes: number) => {
      const until = Date.now() + minutes * 60 * 1000;
      setData((prev) => ({
        ...prev,
        snoozes: {
          ...prev.snoozes,
          [occ.occurrenceKey]: {
            occurrenceKey: occ.occurrenceKey,
            reminderId: occ.reminder.id,
            scheduledTime: occ.scheduledTime,
            snoozeUntil: until,
            followUpCount: (prev.snoozes[occ.occurrenceKey]?.followUpCount || 0) + 1,
          },
        },
      }));
      notifiedKeysRef.current.delete(occ.occurrenceKey);
      if (isNativePlatform()) {
        scheduleNativeSnoozeNotification(occ.reminder, occ.scheduledTime, minutes);
      }
      setActiveAlert((prev) => (prev?.occurrenceKey === occ.occurrenceKey ? null : prev));
      showToast(`Snoozed for ${minutes} min.`);
    },
    [showToast]
  );

  // Listen for native Android pop-up notification taps & action buttons (even after cold start)
  useEffect(() => {
    if (!isNativePlatform()) return;
    return addNativeNotificationActionListener(({ actionId, reminderId, scheduledTime, isFollowUp }) => {
      if (!reminderId) return;
      const reminder = data.reminders.find((r) => r.id === reminderId);
      if (!reminder) return;
      const hhmm = scheduledTime || reminder.time || '00:00';
      const occurrenceKey = `${reminder.id}|${todayKey}|${hhmm}`;

      if (actionId === 'done') {
        markDone({ occurrenceKey, reminder, scheduledTime: hhmm });
      } else if (actionId === 'snooze') {
        snoozeOccurrence({ occurrenceKey, reminder, scheduledTime: hhmm }, data.settings.defaultSnoozeMinutes);
      } else {
        setActiveAlert({
          occurrenceKey,
          reminder,
          scheduledTime: hhmm,
          triggeredAt: Date.now(),
          isFollowUp: Boolean(isFollowUp),
        });
      }
    });
  }, [data.reminders, data.settings.defaultSnoozeMinutes, markDone, snoozeOccurrence, todayKey]);

  // Listen for Service Worker notification clicks
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg?.type !== 'NOTIFICATION_ACTION') return;
      const occ = todayOccurrences.find((o) => o.occurrenceKey === msg.occurrenceKey);
      if (!occ) return;
      if (msg.action === 'done') {
        markDone(occ);
      } else if (msg.action === 'snooze') {
        snoozeOccurrence(occ, data.settings.defaultSnoozeMinutes);
      } else {
        setActiveAlert({
          occurrenceKey: occ.occurrenceKey,
          reminder: occ.reminder,
          scheduledTime: occ.scheduledTime,
          triggeredAt: Date.now(),
          isFollowUp: false,
        });
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [data.settings.defaultSnoozeMinutes, markDone, snoozeOccurrence, todayOccurrences]);

  // Trigger alerts when reminders become due (and follow-up alerts for medicines)
  useEffect(() => {
    const inQuietHours =
      data.settings.quietHoursEnabled &&
      isTimeInQuietHours(new Date(nowMs), data.settings.quietHoursStart, data.settings.quietHoursEnd);

    for (const occ of todayOccurrences) {
      if (occ.status !== 'due') continue;

      const lastNotified = notifiedKeysRef.current.get(occ.occurrenceKey);
      const isMedicine = occ.reminder.kind === 'medicine';
      const followUpMs = isMedicine && occ.reminder.followUpMinutes ? occ.reminder.followUpMinutes * 60 * 1000 : 0;

      // Only alert if freshly due (within 25m) or overdue follow-up for medicine
      const dueTime = occ.snoozeUntil && occ.snoozeUntil <= nowMs ? occ.snoozeUntil : occ.scheduledTimestamp;
      const sinceDueMs = nowMs - dueTime;

      const shouldFirstNotify = lastNotified === undefined && sinceDueMs >= 0 && sinceDueMs <= 25 * 60 * 1000;
      const shouldFollowUp =
        lastNotified !== undefined && followUpMs > 0 && nowMs - lastNotified >= followUpMs;

      if (!shouldFirstNotify && !shouldFollowUp) continue;

      notifiedKeysRef.current.set(occ.occurrenceKey, nowMs);

      const silentByQuietHours = inQuietHours && !isMedicine;
      if (!silentByQuietHours) {
        if (data.settings.soundEnabled) playReminderChime(isMedicine);
        if (data.settings.vibrationEnabled) triggerVibration(isMedicine);
        if (data.settings.notificationsEnabled) {
          sendSystemNotification(occ.reminder, occ.occurrenceKey, occ.scheduledTime, shouldFollowUp);
        }
      }

      setActiveAlert((curr) =>
        curr
          ? curr
          : {
              occurrenceKey: occ.occurrenceKey,
              reminder: occ.reminder,
              scheduledTime: occ.scheduledTime,
              triggeredAt: nowMs,
              isFollowUp: shouldFollowUp,
            }
      );
      break;
    }
  }, [data.settings, nowMs, todayOccurrences]);

  // Check native notification permission on Capacitor Android
  useEffect(() => {
    if (!isNativePlatform()) return;
    getNativeNotificationPermission().then((perm) => setNotifPermission(perm));
  }, []);

  // Re-schedule native Android alarms whenever reminders or notification setting changes
  useEffect(() => {
    if (!isNativePlatform()) return;
    syncNativeScheduledNotifications(data.reminders, data.settings.notificationsEnabled);
  }, [data.reminders, data.settings.notificationsEnabled]);

  const handleRequestPermission = async () => {
    if (isNativePlatform()) {
      const granted = await requestNativeNotificationPermission();
      setNotifPermission(granted ? 'granted' : 'denied');
      if (granted) {
        showToast('Android notifications enabled!');
        setData((prev) => ({
          ...prev,
          settings: { ...prev.settings, notificationsEnabled: true },
        }));
      } else {
        showToast('Please allow notifications in Android Settings.');
      }
      return;
    }
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      showToast('Notifications enabled!');
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, notificationsEnabled: true },
      }));
    } else if (result === 'denied') {
      showToast('Notifications blocked in browser settings.');
    }
  };

  const handleTestNotification = async () => {
    const sample: Reminder = {
      id: 'test-alert',
      title: 'Test Tablet Reminder',
      kind: 'medicine',
      enabled: true,
      icon: 'pill',
      color: 'rose',
      dosage: '1 tablet',
      foodTiming: 'after_food',
      notes: 'Great! Your sound, vibration & process alert are working.',
      steps: ['Check notification sound', 'Verify pop-up card looks clear'],
      persistent: false,
      createdAt: Date.now(),
    };
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (data.settings.soundEnabled) playReminderChime(true);
    if (data.settings.vibrationEnabled) triggerVibration(true);
    if (isNativePlatform()) {
      await sendNativeTestNotification();
    } else if (notifPermission === 'granted') {
      await sendSystemNotification(sample, `test-${Date.now()}`, hhmm, false);
    }
    setActiveAlert({
      occurrenceKey: `test-${Date.now()}`,
      reminder: sample,
      scheduledTime: hhmm,
      triggeredAt: Date.now(),
      isFollowUp: false,
    });
  };

  const handleSaveReminder = (reminder: Reminder) => {
    setData((prev) => {
      const exists = prev.reminders.some((r) => r.id === reminder.id);
      return {
        ...prev,
        reminders: exists
          ? prev.reminders.map((r) => (r.id === reminder.id ? reminder : r))
          : [...prev.reminders, reminder],
      };
    });
    if (authUser) pushReminderToCloud(authUser.id, reminder);
    setFormOpen(false);
    setEditingReminder(null);
    showToast(editingReminder ? 'Reminder updated!' : 'Reminder added!');
  };

  const handleToggleEnabled = (id: string) => {
    setData((prev) => {
      const updated = prev.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
      if (authUser) {
        const target = updated.find((r) => r.id === id);
        if (target) pushReminderToCloud(authUser.id, target);
      }
      return { ...prev, reminders: updated };
    });
  };

  const handleDeleteReminder = (id: string) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
    if (authUser) deleteReminderFromCloud(id);
    showToast('Reminder deleted.');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      if (authUser) pushSettingsToCloud(authUser.id, nextSettings);
      return { ...prev, settings: nextSettings };
    });
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) {
      setInstallGuideOpen(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      showToast('DailyPulse installed!');
    }
    setInstallPrompt(null);
  };

  const handleExportBackup = () => {
    const json = exportAppDataJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailypulse-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported.');
  };

  const handleImportBackup = (rawJson: string) => {
    const parsed = parseImportedData(rawJson);
    if (!parsed) {
      showToast('Invalid backup file.');
      return;
    }
    setData(parsed);
    showToast('Backup restored!');
  };

  const handleResetDefaults = () => {
    setData({
      reminders: STARTER_REMINDERS,
      completions: {},
      snoozes: {},
      settings: DEFAULT_SETTINGS,
    });
    showToast('All reminders cleared.');
  };

  return (
    <div className="min-h-dvh bg-[#f6f7f9] dark:bg-[#0b0f14] text-slate-900 dark:text-slate-100">
      <main className="max-w-lg mx-auto px-5 pt-4 safe-top">
        {activeTab === 'today' && (
          <TodayView
            occurrences={todayOccurrences}
            nextOccurrence={nextOccurrence}
            nowMs={nowMs}
            notificationPermission={notifPermission}
            onRequestPermission={handleRequestPermission}
            onMarkDone={markDone}
            onUndo={undoOccurrence}
            onSkip={skipOccurrence}
            onSnooze={snoozeOccurrence}
            onOpenAlert={(occ) =>
              setActiveAlert({
                occurrenceKey: occ.occurrenceKey,
                reminder: occ.reminder,
                scheduledTime: occ.scheduledTime,
                triggeredAt: Date.now(),
                isFollowUp: false,
              })
            }
          />
        )}

        {activeTab === 'reminders' && (
          <RemindersView
            reminders={data.reminders}
            onToggleEnabled={handleToggleEnabled}
            onEdit={(r) => {
              setEditingReminder(r);
              setFormOpen(true);
            }}
            onDelete={handleDeleteReminder}
            onPreviewAlert={(reminder) => {
              const now = new Date();
              const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
              if (data.settings.soundEnabled) playReminderChime(reminder.kind === 'medicine');
              setActiveAlert({
                occurrenceKey: `preview-${reminder.id}`,
                reminder,
                scheduledTime: reminder.time || hhmm,
                triggeredAt: Date.now(),
                isFollowUp: false,
              });
            }}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView reminders={data.reminders} completions={data.completions} />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={data.settings}
            notificationPermission={notifPermission}
            canInstallPwa={Boolean(installPrompt)}
            userEmail={authUser?.email ?? null}
            syncing={syncing}
            lastSyncedLabel={lastSyncedLabel}
            onSyncNow={() => authUser && performCloudSync(authUser.id)}
            onShowMessage={showToast}
            onUpdateSettings={handleUpdateSettings}
            onRequestPermission={handleRequestPermission}
            onTestNotification={handleTestNotification}
            onInstallPwa={handleInstallPwa}
            onOpenInstallGuide={() => setInstallGuideOpen(true)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Floating Add Button */}
      {(activeTab === 'today' || activeTab === 'reminders') && (
        <button
          type="button"
          aria-label="Add reminder"
          onClick={() => {
            setEditingReminder(null);
            setFormOpen(true);
          }}
          className="fixed right-5 bottom-[92px] sm:right-[calc(50%-15rem)] z-20 w-13 h-13 rounded-full bg-teal-600 hover:bg-teal-700 active:scale-95 text-white shadow-[0_8px_24px_rgba(13,148,136,0.35)] flex items-center justify-center transition-all"
        >
          <Plus className="w-6 h-6" strokeWidth={2.4} />
        </button>
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} dueCount={dueCount} />

      {/* Reminder Create / Edit Modal */}
      {formOpen && (
        <ReminderFormModal
          initial={editingReminder}
          onSave={handleSaveReminder}
          onClose={() => {
            setFormOpen(false);
            setEditingReminder(null);
          }}
        />
      )}

      {/* Full-Screen Alarm Page */}
      {activeAlert && (
        <AlertModal
          alert={activeAlert}
          defaultSnoozeMinutes={data.settings.defaultSnoozeMinutes}
          soundEnabled={data.settings.soundEnabled}
          vibrationEnabled={data.settings.vibrationEnabled}
          onDone={() => {
            if (activeAlert.occurrenceKey.startsWith('test-') || activeAlert.occurrenceKey.startsWith('preview-')) {
              if (data.settings.soundEnabled) playDoneChime();
              setActiveAlert(null);
              showToast('Great! Alert preview completed.');
              return;
            }
            markDone(activeAlert);
          }}
          onSnooze={(mins) => {
            if (activeAlert.occurrenceKey.startsWith('test-') || activeAlert.occurrenceKey.startsWith('preview-')) {
              setActiveAlert(null);
              showToast(`Test snooze: +${mins}m`);
              return;
            }
            snoozeOccurrence(activeAlert, mins);
          }}
          onSkip={() => {
            if (activeAlert.occurrenceKey.startsWith('test-') || activeAlert.occurrenceKey.startsWith('preview-')) {
              setActiveAlert(null);
              return;
            }
            skipOccurrence(activeAlert);
          }}
          onClose={() => setActiveAlert(null)}
        />
      )}

      {/* Phone Install Guide Modal */}
      {installGuideOpen && <InstallModal onClose={() => setInstallGuideOpen(false)} />}

      {/* Mandatory Notification & Alarm Permission Gate on launch */}
      {!gateDismissed && notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
        <PermissionGate
          onEnableNotifications={handleRequestPermission}
          onContinueAnyway={isNativePlatform() ? undefined : () => setGateDismissed(true)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none">
          <div className="px-4 py-2.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg animate-slide-up">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
