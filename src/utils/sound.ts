let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playReminderChime(urgent: boolean = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (urgent) {
    playTone(ctx, 587.33, 0, 0.22, 0.24, 'triangle');
    playTone(ctx, 880, 0.22, 0.22, 0.26, 'triangle');
    playTone(ctx, 1174.66, 0.44, 0.38, 0.22, 'sine');
    playTone(ctx, 880, 0.9, 0.22, 0.22, 'triangle');
    playTone(ctx, 1174.66, 1.12, 0.42, 0.24, 'sine');
  } else {
    playTone(ctx, 523.25, 0, 0.28, 0.18, 'sine');
    playTone(ctx, 659.25, 0.2, 0.42, 0.18, 'sine');
  }
}

export function playDoneChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.12, 0.1, 'sine');
  playTone(ctx, 783.99, 0.1, 0.24, 0.12, 'sine');
}

function pulseVibration(urgent: boolean): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(urgent ? [350, 160, 350, 160, 500] : [250, 140, 250]);
    } catch {
      // Ignore vibration errors on unsupported devices
    }
  }
}

export function stopVibration(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

/**
 * Repeats sound and vibration while the full-screen alarm page is active.
 * Returns a cleanup function that stops the loop and cancels vibration.
 */
export function startAlarmLoop(
  urgent: boolean,
  soundEnabled: boolean,
  vibrationEnabled: boolean
): () => void {
  if (!soundEnabled && !vibrationEnabled) return () => {};

  const fire = () => {
    if (soundEnabled) playReminderChime(urgent);
    if (vibrationEnabled) pulseVibration(urgent);
  };

  fire();
  const intervalId = window.setInterval(fire, urgent ? 2800 : 3600);

  return () => {
    window.clearInterval(intervalId);
    stopVibration();
  };
}
