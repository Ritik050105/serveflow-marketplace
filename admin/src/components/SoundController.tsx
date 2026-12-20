'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Volume2, VolumeX } from 'lucide-react';
import {
  isSoundEnabled,
  playClickSound,
  playHoverSound,
  playNavSound,
  setSoundEnabled,
  subscribeSoundPref,
} from '@/lib/sound';

/** Global delegated UI sound hooks (zero per-component wiring required) */
export function SoundEffectsListener() {
  const pathname = usePathname();

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, [role="button"]')) {
        playClickSound();
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a.btn-press, button.btn-press, button[type="submit"], nav a')) {
        playHoverSound();
      }
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerover', onPointerOver);
    };
  }, []);

  useEffect(() => {
    playNavSound();
  }, [pathname]);

  return null;
}

/** Compact header toggle button for muting/unmuting site sound effects */
export function SoundToggleButton() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(isSoundEnabled());
    return subscribeSoundPref(() => setEnabled(isSoundEnabled()));
  }, []);

  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!enabled)}
      aria-label={enabled ? 'Mute sound effects' : 'Enable sound effects'}
      title={enabled ? 'Sound effects ON' : 'Sound effects OFF'}
      className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DBD6D0] bg-white text-[#473F47] transition hover:bg-[#EFECE9] hover:text-[#171317]"
    >
      {enabled ? <Volume2 className="h-3.5 w-3.5 text-[#2244FF]" /> : <VolumeX className="h-3.5 w-3.5" />}
    </button>
  );
}
