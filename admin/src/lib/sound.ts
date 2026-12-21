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

/**
 * Soft, warm marimba-style sine chime with gentle attack/release
 * (no harsh square/sawtooth or abrupt clicks)
 */
function playWarmNote(freq: number, durationSec: number, gainPeak = 0.022, delaySec = 0): void {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playClickSound(): void {
  playWarmNote(587.33, 0.055, 0.018, 0); // Soft D5 tap
}

export function playHoverSound(): void {
  const now = performance.now();
  if (now - lastHoverAt < 120) return;
  lastHoverAt = now;
  playWarmNote(783.99, 0.035, 0.008, 0); // Whisper-soft G5
}

export function playSuccessSound(): void {
  playWarmNote(523.25, 0.16, 0.022, 0); // C5
  playWarmNote(659.25, 0.18, 0.022, 0.08); // E5
  playWarmNote(783.99, 0.28, 0.02, 0.16); // G5
}

export function playNavSound(): void {
  playWarmNote(493.88, 0.075, 0.012, 0); // Gentle B4
}

export function playModalSound(): void {
  playWarmNote(440, 0.09, 0.016, 0); // A4
  playWarmNote(554.37, 0.11, 0.014, 0.045); // C#5
}

export function playErrorSound(): void {
  playWarmNote(329.63, 0.12, 0.02, 0); // E4
  playWarmNote(293.66, 0.18, 0.018, 0.11); // D4
}

export function playWelcomeChime(): void {
  playWarmNote(523.25, 0.22, 0.018, 0); // C5
  playWarmNote(659.25, 0.24, 0.016, 0.09); // E5
  playWarmNote(783.99, 0.32, 0.014, 0.18); // G5
}
