let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!audioContext) {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playTone(
  frequency: number,
  endFrequency: number,
  durationMs: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const dur = durationMs / 1000;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), now + dur);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playFlipSound(muted: boolean, toPositive: boolean): void {
  if (muted) return;
  playTone(toPositive ? 330 : 250, toPositive ? 460 : 190, 58, 'triangle', 0.068);
  playTone(toPositive ? 920 : 680, toPositive ? 820 : 600, 26, 'square', 0.018, 0.01);
}

/** Adaptive pulse sound modulated by real net magnetic magnitude. */
export function playMoveSound(muted: boolean, magnitude = 0.25): void {
  if (muted) return;
  const norm = Math.max(0, Math.min(1, (magnitude - 0.03) / 1.2));
  const baseFreq = 155 + norm * 145;
  const peakGain = 0.055 + norm * 0.045;
  playTone(baseFreq, baseFreq * 1.65, 92, 'sine', peakGain);
  playTone(460 + norm * 240, 420 + norm * 180, 44, 'triangle', 0.032 + norm * 0.022, 0.045);
}

export function playBlockedSound(muted: boolean): void {
  if (muted) return;
  playTone(140, 68, 125, 'square', 0.055);
  playTone(95, 58, 70, 'triangle', 0.045, 0.02);
}

export function playZeroSound(muted: boolean): void {
  if (muted) return;
  playTone(215, 206, 150, 'sine', 0.042);
  playTone(219, 210, 150, 'sine', 0.026, 0.01);
}

export function playRelaySound(muted: boolean, includesRetractableShield = false): void {
  if (muted) return;
  playTone(420, 540, 82, 'triangle', 0.06);
  playTone(630, 760, 125, 'sine', 0.062, 0.065);
  if (includesRetractableShield) {
    playTone(150, 88, 175, 'sawtooth', 0.03, 0.04);
  }
}

export function playInverterSound(muted: boolean, toPositive: boolean): void {
  if (muted) return;
  playTone(toPositive ? 290 : 540, toPositive ? 660 : 240, 150, 'triangle', 0.065);
  playTone(toPositive ? 440 : 720, toPositive ? 880 : 320, 120, 'sine', 0.05, 0.045);
}

export function playUndoSound(muted: boolean): void {
  if (muted) return;
  playTone(300, 205, 65, 'sine', 0.048);
}

export function playWinSound(muted: boolean): void {
  if (muted) return;
  playTone(392, 392, 145, 'triangle', 0.065, 0);
  playTone(494, 494, 155, 'triangle', 0.065, 0.09);
  playTone(587, 587, 250, 'sine', 0.08, 0.18);
  playTone(784, 784, 290, 'sine', 0.055, 0.25);
}
