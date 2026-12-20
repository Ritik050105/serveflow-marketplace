'use client';

const SOUND_PREF_KEY = 'mender_sound_enabled';
const SOUND_EVENT = 'mender-sound-changed';

let audioCtx: AudioContext | null = null;
let lastHoverAt = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const raw = window.localStorage.getItem(SOUND_PREF_KEY);
  return raw === null ? true : raw === '1';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  window.dispatchEvent(new Event(SOUND_EVENT));
  if (enabled) {
    playClickSound();
  }
}

export function subscribeSoundPref(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SOUND_EVENT, cb);
  return () => window.removeEventListener(SOUND_EVENT, cb);
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.045,
  delaySec = 0,
  endFreq?: number,
): void {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playClickSound(): void {
  playTone(520, 0.055, 'triangle', 0.04, 0, 320);
}

export function playHoverSound(): void {
  const now = performance.now();
  if (now - lastHoverAt < 90) return;
  lastHoverAt = now;
  playTone(680, 0.032, 'sine', 0.016, 0, 740);
}

export function playSuccessSound(): void {
  playTone(523.25, 0.14, 'triangle', 0.045, 0); // C5
  playTone(659.25, 0.16, 'triangle', 0.045, 0.075); // E5
  playTone(783.99, 0.24, 'sine', 0.04, 0.15); // G5
}

export function playNavSound(): void {
  playTone(410, 0.07, 'sine', 0.024, 0, 560);
}

export function playModalSound(): void {
  playTone(340, 0.085, 'sine', 0.032, 0, 510);
}

export function playErrorSound(): void {
  playTone(240, 0.11, 'triangle', 0.04, 0, 190);
  playTone(180, 0.15, 'triangle', 0.035, 0.11, 145);
}

export function playWelcomeChime(): void {
  playTone(440, 0.22, 'sine', 0.03, 0);
  playTone(554.37, 0.24, 'sine', 0.028, 0.09);
  playTone(659.25, 0.34, 'sine', 0.025, 0.18);
}
