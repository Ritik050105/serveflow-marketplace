'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getUiPrefs } from '@/lib/consent';
import { playWelcomeChime } from '@/lib/sound';

const SPLASH_SESSION_KEY = 'mender_video_splash_v5';

const STORY_CHAPTERS = [
  {
    step: '01',
    start: 0,
    title: 'Your home deserves trusted care',
    subtitle: 'Cleaning, plumbing, electrical, AC & carpentry',
  },
  {
    step: '02',
    start: 1.75,
    title: 'Verified specialists dispatched',
    subtitle: 'Admin-approved pros on your 2-hour window',
  },
  {
    step: '03',
    start: 3.5,
    title: 'Precision work, SLA backed',
    subtitle: '24h Standard · 6h Urgent · 2h Emergency',
  },
  {
    step: '04',
    start: 5.25,
    title: 'Welcome home to Mender',
    subtitle: 'Upfront pricing · 30–90 day warranty',
  },
];

export function StartupSplash() {
  const pathname = usePathname();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const [phase, setPhase] = useState<'idle' | 'active' | 'exit' | 'done'>('idle');
  const [act, setAct] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Play intro story video only on the home landing page so all subpages open instantaneously
    if (pathname !== '/') {
      setPhase('done');
      return;
    }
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

    // Fast 1.6s ceiling so initial load feels snappy and never blocks the user
    const maxTimer = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      playWelcomeChime();
      setPhase('exit');
      window.setTimeout(() => setPhase('done'), 280);
    }, 1600);

    return () => window.clearTimeout(maxTimer);
  }, [pathname]);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playWelcomeChime();
    setPhase('exit');
    window.setTimeout(() => setPhase('done'), 380);
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (v) {
      // Smooth 2x cinema pace: all 4 animated acts play crisply in ~3.5s
      v.playbackRate = 3.0;
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const cur = v.currentTime;
    setProgress(Math.min(100, (cur / v.duration) * 100));

    let nextAct = 0;
    for (let i = STORY_CHAPTERS.length - 1; i >= 0; i--) {
      if (cur >= STORY_CHAPTERS[i].start) {
        nextAct = i;
        break;
      }
    }
    if (nextAct !== act) setAct(nextAct);
  };

  const jumpToChapter = (idx: number) => {
    setAct(idx);
    const v = videoRef.current;
    if (v) {
      v.currentTime = STORY_CHAPTERS[idx].start;
      v.play().catch(() => {});
    }
  };

  if (phase === 'idle' || phase === 'done') return null;

  const current = STORY_CHAPTERS[act];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mender introductory story video"
      className={`mender-splash fixed inset-0 z-[11000] overflow-hidden bg-[#120813] text-[#F9F8F6] ₹${
        phase === 'exit' ? 'mender-splash-exit' : ''
      }`}
    >
      {/* Preload=metadata avoids competing with initial page JS/CSS hydration */}
      <video
        ref={videoRef}
        src="/videos/mender-story.mp4"
        autoPlay
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishIntro}
        className="h-full w-full object-cover"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120813]/92 via-[#120813]/36 to-[#120813]/62"
      />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-6">
        <div className="flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path
              d="M8 21L24 8L40 21V39H30V28H18V39H8V21Z"
              stroke="#F9F8F6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="18" r="4" fill="#F5BE3B" />
          </svg>
          <span className="font-editorial text-lg font-semibold tracking-tight text-white">
            Mender
          </span>
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="rounded-full border border-white/25 bg-[#120813]/60 px-4 py-1.5 text-[11px] font-semibold tracking-wide text-[#F9F8F6] transition hover:border-[#F5BE3B]/70 hover:bg-[#120813]/85"
        >
          Skip intro →
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-4xl space-y-4 px-5 pb-8 sm:px-8 sm:pb-12">
        <div key={current.step} className="story-caption space-y-1.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5BE3B]/45 bg-[#120813]/70 px-3 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5BE3B]">
            Chapter {current.step} / 04
          </span>
          <h2 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            {current.title}
          </h2>
          <p className="max-w-xl text-xs text-[#DFD0DE] sm:text-sm">{current.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {STORY_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.step}
              type="button"
              onClick={() => jumpToChapter(idx)}
              aria-label={`Jump to chapter ₹${ch.step}`}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2244FF] via-[#7A3E8C] to-[#F5BE3B] transition-[width] duration-200"
                style={{
                  width:
                    idx < act
                      ? '100%'
                      : idx === act
                        ? `${Math.min(100, Math.max(8, ((progress - idx * 25) / 25) * 100))}%`
                        : '0%',
                }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
