let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // Clear, attentive 3-note chime for medicine / tablet notifications
    playTone(ctx, 587.33, 0, 0.22, 0.22, 'triangle');
    playTone(ctx, 880, 0.22, 0.22, 0.24, 'triangle');
    playTone(ctx, 1174.66, 0.44, 0.38, 0.2, 'sine');
    playTone(ctx, 880, 0.9, 0.22, 0.2, 'triangle');
    playTone(ctx, 1174.66, 1.12, 0.42, 0.22, 'sine');
  } else {
    // Gentle 2-note chime for normal & interval reminders
    playTone(ctx, 523.25, 0, 0.28, 0.16, 'sine');
    playTone(ctx, 659.25, 0.2, 0.42, 0.16, 'sine');
  }
}

export function playDoneChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.12, 0.1, 'sine');
  playTone(ctx, 783.99, 0.1, 0.24, 0.12, 'sine');
}
