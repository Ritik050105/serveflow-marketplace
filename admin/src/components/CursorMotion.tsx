'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

export function CursorMotion() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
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
    const labelEl = labelRef.current;
    if (!dot || !ring) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let hovering = false;
    let pressed = false;
    let rafId = 0;
    let activeSpotlightEl: HTMLElement | null = null;

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        'a, button, [role="button"], input, select, textarea, [data-cursor], .bento-card-interactive, .editorial-card',
      ) as HTMLElement | null;

      hovering = Boolean(interactive);
      const customLabel = interactive?.getAttribute('data-cursor') ?? '';
      if (labelEl) {
        labelEl.textContent = customLabel;
        labelEl.style.opacity = customLabel ? '1' : '0';
      }
      ring.dataset.hover = hovering ? 'true' : 'false';
      ring.dataset.hasLabel = customLabel ? 'true' : 'false';

      // Real-time card spotlight tracking (--mx / --my)
      const card = target?.closest(
        '.card-spotlight, .bento-card, .editorial-card, .material-card',
      ) as HTMLElement | null;

      if (activeSpotlightEl && activeSpotlightEl !== card) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
      }
      activeSpotlightEl = card;
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
        card.style.setProperty('--spotlight-opacity', '1');
      }
    };

    const onPointerDown = () => {
      pressed = true;
      ring.dataset.pressed = 'true';
    };

    const onPointerUp = () => {
      pressed = false;
      ring.dataset.pressed = 'false';
    };

    const onMouseLeave = () => {
      visible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      if (activeSpotlightEl) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
        activeSpotlightEl = null;
      }
    };

    const animate = () => {
      const ease = hovering ? 0.24 : 0.16;
      ringX += (mouseX - ringX) * ease;
      ringY += (mouseY - ringY) * ease;

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.72 : 1})`;
      const ringScale = pressed ? 0.85 : hovering ? 1.55 : 1;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      if (activeSpotlightEl) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <div ref={ringRef} className="mender-cursor-ring" data-hover="false" data-pressed="false">
        <span ref={labelRef} className="mender-cursor-label" />
      </div>
      <div ref={dotRef} className="mender-cursor-dot" />
    </div>
  );
}
