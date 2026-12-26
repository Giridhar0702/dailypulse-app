import { Smartphone, X } from 'lucide-react';

interface InstallModalProps {
  onClose: () => void;
}

export function InstallModal({ onClose }: InstallModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Install on Your Phone</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-200">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 space-y-1.5">
            <p className="font-bold text-emerald-900 dark:text-emerald-200">🤖 Android (Chrome)</p>
            <ol className="list-decimal list-inside text-xs space-y-1 text-emerald-900/90 dark:text-emerald-200/90">
              <li>Open this app URL in Google Chrome.</li>
              <li>Tap the 3-dot menu (<strong>⋮</strong>) at the top right.</li>
              <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              <li>Confirm — DailyPulse appears right on your home screen!</li>
            </ol>
          </div>

          <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-900 space-y-1.5">
            <p className="font-bold text-sky-900 dark:text-sky-200">🍎 iPhone (Safari)</p>
            <ol className="list-decimal list-inside text-xs space-y-1 text-sky-900/90 dark:text-sky-200/90">
              <li>Open this app URL in Safari.</li>
              <li>Tap the <strong>Share</strong> icon (square with arrow up).</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> in the top right corner.</li>
            </ol>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            <strong>Tip for reliable alerts:</strong> When installed, keep notifications allowed in Settings. For true native Android background alarms even when the phone is locked, this same app can also be packaged as an Android APK using Capacitor.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
