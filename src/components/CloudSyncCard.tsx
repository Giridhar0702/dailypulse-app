import { useState } from 'react';
import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface CloudSyncCardProps {
  userEmail: string | null;
  syncing: boolean;
  lastSyncedLabel: string | null;
  onSyncNow: () => void;
  onMessage: (msg: string) => void;
}

export function CloudSyncCard({
  userEmail,
  syncing,
  lastSyncedLabel,
  onSyncNow,
  onMessage,
}: CloudSyncCardProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || password.length < 6) {
      setAuthError('Enter a valid email and password (6+ characters).');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError(error.message);
        } else if (data.session) {
          onMessage('Account created & synced!');
          setEmail('');
          setPassword('');
        } else {
          onMessage('Check your email to confirm your account.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError(error.message);
        } else {
          onMessage('Signed in! Syncing reminders...');
          setEmail('');
          setPassword('');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onMessage('Signed out (local reminders kept).');
  };

  if (userEmail) {
    return (
      <div className="clean-card rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/[0.05]">
        <div className="px-4 py-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
            <Cloud className="w-[18px] h-[18px] text-teal-600 dark:text-teal-400" strokeWidth={1.8} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-medium text-slate-900 dark:text-white truncate">{userEmail}</p>
            <p className="text-[12px] text-slate-400">
              {syncing ? 'Syncing with Supabase…' : lastSyncedLabel ? `Synced ${lastSyncedLabel}` : 'Connected to Supabase'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-white/[0.05]">
          <button
            type="button"
            disabled={syncing}
            onClick={onSyncNow}
            className="py-3 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-teal-600 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-white/[0.02] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sync now
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="py-3 flex items-center justify-center gap-1.5 text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.02]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleAuth} className="clean-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
          <CloudOff className="w-[18px] h-[18px] text-slate-500 dark:text-slate-400" strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-slate-900 dark:text-white">Supabase Cloud Backup</p>
          <p className="text-[12px] text-slate-400">Optional — keeps your reminders synced & safe</p>
        </div>
      </div>

      <div className="grid grid-cols-2 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setAuthError('');
            }}
            className={`py-1.5 rounded-lg text-[12px] font-semibold transition-all ${
              mode === m
                ? 'bg-white dark:bg-[#1e2633] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {m === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        autoComplete="email"
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-[13px] border-0 focus:ring-2 focus:ring-teal-500 focus:outline-none"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password (min 6 characters)"
        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-[13px] border-0 focus:ring-2 focus:ring-teal-500 focus:outline-none"
      />

      {authError && (
        <p className="text-[12px] text-rose-600 dark:text-rose-400 font-medium">{authError}</p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[13px] font-semibold disabled:opacity-50"
      >
        {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in & Sync' : 'Create account & Sync'}
      </button>
    </form>
  );
}
