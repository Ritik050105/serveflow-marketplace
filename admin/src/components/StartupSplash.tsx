'use client';

import { useEffect, useState } from 'react';
import { getUiPrefs } from '@/lib/consent';

const SPLASH_SESSION_KEY = 'mender_story_splash_v2';

const STORY_ACTS = [
  {
    step: '01',
    title: 'Your home needs care',
    subtitle: 'AC, plumbing, electrical, cleaning & carpentry',
  },
  {
    step: '02',
    title: 'Matched with a verified pro',
    subtitle: 'Background-checked specialist on your 2-hr window',
  },
  {
    step: '03',
    title: 'Mended right on schedule',
    subtitle: 'Tracked by 2h / 6h / 24h SLA & workmanship warranty',
  },
  {
    step: '04',
    title: 'Welcome to Mender',
    subtitle: 'Trusted Home Services',
  },
];

export function StartupSplash() {
  const [phase, setPhase] = useState<'idle' | 'active' | 'exit' | 'done'>('idle');
  const [act, setAct] = useState(0);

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

    const t1 = window.setTimeout(() => setAct(1), 860);
    const t2 = window.setTimeout(() => setAct(2), 1740);
    const t3 = window.setTimeout(() => setAct(3), 2620);
    const tExit = window.setTimeout(() => setPhase('exit'), 3450);
    const tDone = window.setTimeout(() => setPhase('done'), 3980);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, []);

  const handleSkip = () => {
    setPhase('exit');
    window.setTimeout(() => setPhase('done'), 460);
  };

  if (phase === 'idle' || phase === 'done') return null;

  const current = STORY_ACTS[act];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mender story introduction"
      className={`mender-splash fixed inset-0 z-[11000] flex flex-col items-center justify-center bg-[#120813] text-[#F9F8F6] ${
        phase === 'exit' ? 'mender-splash-exit' : ''
      }`}
    >
      {/* Skip Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute right-5 top-5 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#DFD0DE] transition hover:border-[#F5BE3B]/60 hover:bg-white/10 hover:text-white"
      >
        Skip intro →
      </button>

      {/* Main Story Stage */}
      <div className="flex w-full max-w-md flex-col items-center gap-6 px-6 text-center">
        {/* Animated Narrative SVG Scene */}
        <div className="relative flex h-44 w-72 items-center justify-center">
          <svg
            viewBox="0 0 280 160"
            fill="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Subtle ground horizon */}
            <line
              x1="20"
              y1="136"
              x2="260"
              y2="136"
              stroke="rgba(223, 208, 222, 0.18)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Dispatch Route Arc (Act 2: Pro Pin -> Home) */}
            <path
              d="M52 112 C 62 42, 134 26, 174 62"
              stroke="#2244FF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="6 6"
              className={act >= 1 ? 'story-arc-draw' : 'opacity-0'}
            />

            {/* Specialist Pin (Act 2) */}
            <g
              className="story-transition"
              style={{
                opacity: act >= 1 ? 1 : 0,
                transform: act >= 1 ? 'translateY(0px)' : 'translateY(10px)',
                transformOrigin: '52px 112px',
              }}
            >
              <circle cx="52" cy="112" r="14" fill="rgba(34, 68, 255, 0.22)" />
              <circle cx="52" cy="112" r="8" fill="#2244FF" stroke="#F9F8F6" strokeWidth="2" />
              <path
                d="M49 112 L51.3 114.2 L55.5 109.8"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Architectural Home Silhouette (Act 1+) */}
            <path
              d="M152 86 L196 50 L240 86 V136 H208 V108 H184 V136 H152 V86 Z"
              stroke={act >= 2 ? '#F9F8F6' : '#DFD0DE'}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="story-house-stroke"
              fill={act >= 3 ? 'rgba(245, 190, 59, 0.1)' : 'rgba(255,255,255,0.03)'}
            />

            {/* Roof Keystone Spark: Amber Alert (Act 1) -> Gold Lock (Act 2) -> Emerald Fixed (Act 3+) */}
            <circle
              cx="196"
              cy="76"
              r={act >= 2 ? '11' : '7.5'}
              fill={act >= 2 ? '#10B981' : act === 1 ? '#2244FF' : '#F5BE3B'}
              className="story-transition"
            />
            {act >= 2 ? (
              <path
                d="M191.5 76.2 L194.6 79.4 L201 72.8"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <circle
                cx="196"
                cy="76"
                r="14"
                stroke={act === 1 ? '#2244FF' : '#F5BE3B'}
                strokeWidth="1.5"
                className="story-pulse-ring"
              />
            )}

            {/* Warm Sunlit Window Glow (Act 3+) */}
            <rect
              x="164"
              y="98"
              width="12"
              height="12"
              rx="2"
              fill={act >= 2 ? '#F5BE3B' : 'rgba(223,208,222,0.22)'}
              className="story-transition"
            />
            <rect
              x="216"
              y="98"
              width="12"
              height="12"
              rx="2"
              fill={act >= 2 ? '#F5BE3B' : 'rgba(223,208,222,0.22)'}
              className="story-transition"
            />
          </svg>
        </div>

        {/* Dynamic Story Caption */}
        <div key={current.step} className="story-caption space-y-1.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5BE3B]/40 bg-[#2A1228] px-3 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5BE3B]">
            Chapter {current.step} / 04
          </span>
          <h2 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {current.title}
          </h2>
          <p className="text-xs text-[#DFD0DE]">{current.subtitle}</p>
        </div>

        {/* Story Chapter Progress Track */}
        <div className="flex w-52 items-center gap-2">
          {STORY_ACTS.map((item, idx) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setAct(idx)}
              aria-label={`Jump to chapter ${item.step}`}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2244FF] via-[#7A3E8C] to-[#F5BE3B] transition-all duration-500"
                style={{ width: idx <= act ? '100%' : '0%' }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
