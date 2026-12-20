'use client';

import { useEffect, useState } from 'react';
import { getUiPrefs } from '@/lib/consent';

const SPLASH_SESSION_KEY = 'mender_splash_seen_v1';

export function StartupSplash() {
  const [phase, setPhase] = useState<'idle' | 'active' | 'exit' | 'done'>('idle');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefs = getUiPrefs();
    const reduced =
      prefs.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';

    if (reduced || seen) {
      setPhase('done');
      return;
    }

    sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    setPhase('active');

    const exitTimer = window.setTimeout(() => setPhase('exit'), 980);
    const doneTimer = window.setTimeout(() => setPhase('done'), 1480);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'idle' || phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`mender-splash fixed inset-0 z-[11000] flex flex-col items-center justify-center bg-[#120813] text-[#F9F8F6] ${
        phase === 'exit' ? 'mender-splash-exit' : ''
      }`}
    >
      <div className="relative flex flex-col items-center gap-5 px-6 text-center">
        {/* Animated Keystone Home Emblem */}
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="mender-splash-ring absolute inset-0 rounded-2xl border border-[#F5BE3B]/40" />
          <svg
            width="54"
            height="54"
            viewBox="0 0 48 48"
            fill="none"
            className="overflow-visible"
          >
            <path
              d="M8 21L24 8L40 21V39H30V28H18V39H8V21Z"
              stroke="#F9F8F6"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mender-splash-stroke"
            />
            <circle cx="24" cy="18" r="3.6" fill="#F5BE3B" className="mender-splash-dot" />
          </svg>
        </div>

        <div className="space-y-1">
          <p className="font-editorial text-3xl font-semibold tracking-tight text-white">
            Mender
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D8C7D6]">
            Trusted Home Services
          </p>
        </div>

        {/* Sleek Hairline Progress Bar */}
        <div className="h-[2px] w-44 overflow-hidden rounded-full bg-white/15">
          <div className="mender-splash-bar h-full rounded-full bg-gradient-to-r from-[#2244FF] via-[#7A3E8C] to-[#F5BE3B]" />
        </div>
      </div>
    </div>
  );
}
