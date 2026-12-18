'use client';

import { useEffect } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

export interface AmbientBackgroundProps {
  variant?: 'portal' | 'admin' | 'hero';
  showScrollProgress?: boolean;
  className?: string;
}

export function AmbientBackground({
  variant = 'portal',
  showScrollProgress = true,
  className = '',
}: AmbientBackgroundProps) {
  useEffect(() => {
    function syncReducedMotion() {
      const prefs = getUiPrefs();
      document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
    }
    syncReducedMotion();
    window.addEventListener(PREFS_CHANGED_EVENT, syncReducedMotion);
    return () => window.removeEventListener(PREFS_CHANGED_EVENT, syncReducedMotion);
  }, []);

  useEffect(() => {
    if (!showScrollProgress) return;
    if (typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: scroll()')) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      doc.style.setProperty('--scroll-progress', ratio.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [showScrollProgress]);

  return (
    <>
      {showScrollProgress && (
        <div
          aria-hidden="true"
          className="scroll-progress-bar pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left"
        />
      )}

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${
          variant === 'admin' ? 'bg-blueprint-grid-subtle' : 'bg-dot-grid'
        } ${className}`}
      >
        {/* L1: Breathing Chalk / Aubergine / Ultramarine Washes */}
        <div className="ambient-wash-aubergine absolute -left-32 -top-40 h-[560px] w-[560px] rounded-full" />
        <div className="ambient-wash-cobalt absolute right-[-120px] -top-24 h-[520px] w-[520px] rounded-full" />
        {variant !== 'admin' && (
          <div className="ambient-wash-chalk absolute bottom-[-180px] left-1/3 h-[460px] w-[720px] rounded-full" />
        )}

        {/* L2: Slow Drifting Drafting Lines */}
        <svg
          className="ambient-drift-x absolute inset-0 h-full w-full opacity-80"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <line
            x1="0"
            y1="148"
            x2="100%"
            y2="148"
            stroke="rgba(42, 18, 40, 0.055)"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <line
            x1="12%"
            y1="0"
            x2="12%"
            y2="100%"
            stroke="rgba(42, 18, 40, 0.045)"
            strokeWidth="1"
          />
          <line
            x1="88%"
            y1="0"
            x2="88%"
            y2="100%"
            stroke="rgba(34, 68, 255, 0.05)"
            strokeWidth="1"
            strokeDasharray="2 12"
          />
        </svg>

        {/* L3: Orbital & Gable Watermark Vector (Portal & Hero only) */}
        {variant !== 'admin' && (
          <svg
            viewBox="0 0 420 420"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -right-24 top-20 h-[420px] w-[420px] opacity-90 lg:right-8"
          >
            <g className="ambient-orbit-slow origin-center" style={{ transformOrigin: '210px 210px' }}>
              <circle
                cx="210"
                cy="210"
                r="176"
                stroke="rgba(42, 18, 40, 0.06)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              <circle cx="210" cy="34" r="2.5" fill="rgba(34, 68, 255, 0.24)" />
              <circle cx="386" cy="210" r="2" fill="rgba(42, 18, 40, 0.18)" />
            </g>
            <circle cx="210" cy="210" r="128" stroke="rgba(34, 68, 255, 0.065)" strokeWidth="1" />
            {/* BrandLogo Gable Silhouette Watermark */}
            <path
              d="M138 192L210 132L282 192H251L210 160L169 192V278H138V192ZM251 216H282V278H251V216Z"
              stroke="rgba(42, 18, 40, 0.06)"
              strokeWidth="1.25"
            />
            <path
              d="M193 236L210 222L227 236V278H193V236Z"
              stroke="rgba(34, 68, 255, 0.095)"
              strokeWidth="1.25"
            />
          </svg>
        )}

        {/* L4: Hero Architectural Floorplan Contours */}
        {variant === 'hero' && (
          <svg
            viewBox="0 0 1200 520"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="hero-floorplan-mask absolute inset-x-0 top-16 mx-auto h-[520px] w-full max-w-7xl"
          >
            <g className="floorplan-stroke" stroke="rgba(42, 18, 40, 0.065)" strokeWidth="1">
              <rect x="640" y="56" width="460" height="340" rx="2" />
              <path d="M640 210 H870 V56 M870 210 V396 M870 265 H1100" />
              <path d="M770 210 A46 46 0 0 1 816 164 V210" strokeDasharray="3 3" />
              <path d="M870 305 A42 42 0 0 0 912 347 H870" strokeDasharray="3 3" />
              <circle cx="755" cy="132" r="14" stroke="rgba(34, 68, 255, 0.14)" />
              <circle cx="985" cy="158" r="18" stroke="rgba(34, 68, 255, 0.12)" />
              <path d="M640 36 H1100 M640 30 V42 M1100 30 V42" stroke="rgba(34, 68, 255, 0.12)" />
            </g>
          </svg>
        )}
      </div>
    </>
  );
}
