'use client';

import { useEffect, useState } from 'react';
import { applyDocumentPreferences, getUiPrefs, PREFS_CHANGED_EVENT, type MenderTheme } from '@/lib/consent';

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
  const [theme, setTheme] = useState<MenderTheme>('alabaster');

  useEffect(() => {
    function syncPrefs() {
      const prefs = getUiPrefs();
      setTheme(prefs.theme);
      applyDocumentPreferences(prefs);
    }
    syncPrefs();
    window.addEventListener(PREFS_CHANGED_EVENT, syncPrefs);
    return () => window.removeEventListener(PREFS_CHANGED_EVENT, syncPrefs);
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

  const strokePrimary =
    theme === 'midnight'
      ? 'rgba(216, 199, 214, 0.16)'
      : theme === 'blueprint'
        ? 'rgba(22, 36, 71, 0.13)'
        : 'rgba(42, 18, 40, 0.11)';

  const strokeCobalt =
    theme === 'midnight' ? 'rgba(130, 155, 255, 0.34)' : 'rgba(34, 68, 255, 0.24)';

  const strokeGold =
    theme === 'midnight' ? 'rgba(245, 190, 59, 0.28)' : 'rgba(168, 98, 7, 0.18)';

  return (
    <>
      {showScrollProgress && (
        <div
          aria-hidden="true"
          className="scroll-progress-bar pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left"
        />
      )}

      <div
        aria-hidden="true"
        style={{ contain: 'strict', transform: 'translateZ(0)' }}
        className={`ambient-layer-root pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${
          variant === 'admin' ? 'bg-blueprint-grid-subtle' : 'bg-dot-grid'
        } ${className}`}
      >
        {/* L1 & L2: GPU-composited motion orbs & signal trace (isolated via contain: strict for 60fps zero-lag) */}
        <div className="ambient-wash-aubergine absolute -left-32 -top-36 h-[540px] w-[540px] rounded-full" style={{ willChange: 'transform' }} />
        <div className="ambient-wash-cobalt absolute right-[-110px] top-12 h-[500px] w-[500px] rounded-full" style={{ willChange: 'transform' }} />
        <div className="ambient-wash-chalk absolute bottom-[-160px] left-1/4 h-[460px] w-[680px] rounded-full" style={{ willChange: 'transform' }} />

        <svg
          className="ambient-drift-x absolute inset-0 h-full w-full"
          style={{ willChange: 'transform' }}
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          viewBox="0 0 1440 900"
        >
              <path
                d="M0 165 H420 L480 225 H1440"
                fill="none"
                stroke={strokePrimary}
                strokeWidth="1"
                strokeDasharray="6 10"
              />
              <path
                d="M0 165 H420 L480 225 H1440"
                fill="none"
                stroke={strokeCobalt}
                strokeWidth="1.75"
                strokeLinecap="round"
                className="ambient-signal-trace"
              />

              <path
                d="M1440 690 H980 L920 630 H0"
                fill="none"
                stroke={strokePrimary}
                strokeWidth="1"
                strokeDasharray="4 10"
              />
              <path
                d="M1440 690 H980 L920 630 H0"
                fill="none"
                stroke={strokeGold}
                strokeWidth="1.75"
                strokeLinecap="round"
                className="ambient-signal-trace"
                style={{ animationDelay: '-3.5s' }}
              />

              <line x1="160" y1="0" x2="160" y2="900" stroke={strokePrimary} strokeWidth="1" />
              <line
                x1="1280"
                y1="0"
                x2="1280"
                y2="900"
                stroke={strokeCobalt}
                strokeWidth="1"
                strokeDasharray="3 12"
              />
            </svg>

        {/* L3: Rotating Architectural Compass & Floating Wireframe Gable Prism */}
            <svg
              viewBox="0 0 460 460"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="absolute -right-20 top-14 h-[460px] w-[460px] lg:right-4"
            >
              <g className="ambient-orbit-slow" style={{ transformOrigin: '230px 230px' }}>
                <circle
                  cx="230"
                  cy="230"
                  r="192"
                  stroke={strokePrimary}
                  strokeWidth="1.25"
                  strokeDasharray="6 10"
                />
                <circle cx="230" cy="38" r="4" fill={strokeCobalt} />
                <circle cx="422" cy="230" r="3.5" fill={strokeGold} />
              </g>
              <g className="ambient-orbit-reverse" style={{ transformOrigin: '230px 230px' }}>
                <circle
                  cx="230"
                  cy="230"
                  r="142"
                  stroke={strokeCobalt}
                  strokeWidth="1.2"
                  strokeDasharray="2 12"
                />
                <circle cx="88" cy="230" r="3" fill={strokeCobalt} />
              </g>
              <path
                d="M150 208L230 140L310 208H275L230 172L185 208V302H150V208ZM275 234H310V302H275V234Z"
                stroke={strokePrimary}
                strokeWidth="1.4"
              />
              <path
                d="M210 254L230 238L250 254V302H210V254Z"
                stroke={strokeCobalt}
                strokeWidth="1.5"
              />
            </svg>

            {/* Floating Isometric Cube Motif (Bottom-Left Ambient Motion Graphic) */}
            <svg
              viewBox="0 0 180 180"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="ambient-prism-float absolute bottom-20 left-6 hidden h-40 w-40 md:block"
            >
              <polygon
                points="90,22 152,58 152,126 90,162 28,126 28,58"
                stroke={strokeCobalt}
                strokeWidth="1.25"
              />
              <path d="M90 22V92M90 92L152 58M90 92L28 58M90 92V162" stroke={strokePrimary} strokeWidth="1.2" />
              <circle cx="90" cy="92" r="4" fill={strokeGold} />
            </svg>

        {/* L4: Hero Architectural Floorplan Contours */}
        {variant === 'hero' && (
          <svg
            viewBox="0 0 1200 520"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="hero-floorplan-mask absolute inset-x-0 top-16 mx-auto h-[520px] w-full max-w-7xl"
          >
            <g className="floorplan-stroke" stroke={strokePrimary} strokeWidth="1.25">
              <rect x="640" y="56" width="460" height="340" rx="2" />
              <path d="M640 210 H870 V56 M870 210 V396 M870 265 H1100" />
              <path d="M770 210 A46 46 0 0 1 816 164 V210" strokeDasharray="3 3" />
              <path d="M870 305 A42 42 0 0 0 912 347 H870" strokeDasharray="3 3" />
              <circle cx="755" cy="132" r="14" stroke={strokeCobalt} />
              <circle cx="985" cy="158" r="18" stroke={strokeCobalt} />
              <path d="M640 36 H1100 M640 30 V42 M1100 30 V42" stroke={strokeCobalt} />
            </g>
          </svg>
        )}
      </div>
    </>
  );
}
