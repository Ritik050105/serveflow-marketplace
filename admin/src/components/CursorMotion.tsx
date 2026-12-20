'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

/**
 * Zero-Lag Compositor-Only Cursor Accent
 * - Pure transform: translate3d() on 2 tiny GPU layers (no full-screen canvas, no DOM polling)
 * - No backdrop-filter churn, no viewport-wide radial repaint on mousemove
 * - Automatically sleeps when pointer stops & disabled on touch / reducedMotion
 */
export function CursorMotion() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const prefs = getUiPrefs();
      const allow = pointerQuery.matches && !motionQuery.matches && !prefs.reducedMotion;
      setEnabled(allow);
      document.documentElement.dataset.cursorMotion = allow ? 'on' : 'off';
    };

    evaluate();
    pointerQuery.addEventListener('change', evaluate);
    motionQuery.addEventListener('change', evaluate);
    window.addEventListener(PREFS_CHANGED_EVENT, evaluate);

    return () => {
      pointerQuery.removeEventListener('change', evaluate);
      motionQuery.removeEventListener('change', evaluate);
      window.removeEventListener(PREFS_CHANGED_EVENT, evaluate);
      delete document.documentElement.dataset.cursorMotion;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let hovering = false;
    let rafId = 0;

    const tick = () => {
      const dx = targetX - ringX;
      const dy = targetY - ringY;
      ringX += dx * 0.24;
      ringY += dy * 0.24;

      ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${hovering ? 1.55 : 1})`;

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;

      const el = e.target as HTMLElement | null;
      const nextHover = Boolean(el?.closest('a, button, [role="button"], input, select'));
      if (nextHover !== hovering) {
        hovering = nextHover;
        ring.dataset.hover = hovering ? 'true' : 'false';
      }
      scheduleTick();
    };

    const onLeave = () => {
      visible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <div ref={ringRef} className="mender-fast-ring" data-hover="false" />
      <div ref={dotRef} className="mender-fast-dot" />
    </div>
  );
}
