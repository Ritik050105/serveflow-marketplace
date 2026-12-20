'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

function resolveContextLabel(target: HTMLElement | null): {
  label: string;
  is3D: boolean;
  isText: boolean;
  isInteractive: boolean;
} {
  if (!target) {
    return { label: '', is3D: false, isText: false, isInteractive: false };
  }

  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
    return { label: '', is3D: false, isText: true, isInteractive: false };
  }

  const canvas3d = target.closest('[aria-label*="Interactive real-time"], canvas');
  if (canvas3d && !(canvas3d as HTMLElement).dataset.cursorIgnore) {
    return { label: 'ORBIT', is3D: true, isText: false, isInteractive: true };
  }

  const custom = target.closest('[data-cursor]') as HTMLElement | null;
  if (custom?.dataset.cursor) {
    return { label: custom.dataset.cursor, is3D: false, isText: false, isInteractive: true };
  }

  const clickable = target.closest('a, button, [role="button"], .bento-card-interactive, .editorial-card') as HTMLElement | null;
  if (clickable) {
    const txt = (clickable.textContent ?? '').trim().toLowerCase();
    let label = '';
    if (txt.includes('book') || txt.includes('slot')) label = 'BOOK';
    else if (txt.includes('explore') || txt.includes('browse')) label = 'VIEW';
    else if (txt.includes('sign in') || txt.includes('login')) label = 'LOGIN';
    else if (txt.includes('accept')) label = 'ACCEPT';
    else if (txt.includes('save') || txt.includes('submit')) label = 'SAVE';
    return { label, is3D: false, isText: false, isInteractive: true };
  }

  return { label: '', is3D: false, isText: false, isInteractive: false };
}

/**
 * Modern Awwwards-inspired interactive fluid cursor:
 * - Velocity-deforming liquid blob with mix-blend-mode: difference color inversion
 * - Soft ambient viewport spotlight mask reacting to pointer position
 * - Tactile magnetic pull on compact buttons & gentle 3D tilt on cards
 * - Respects touch devices, prefers-reduced-motion, and mender_ui_prefs
 */
export function CursorMotion() {
  const blobRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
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
    const blob = blobRef.current;
    const dot = dotRef.current;
    const labelEl = labelRef.current;
    if (!blob || !dot) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let blobX = mouseX;
    let blobY = mouseY;
    let velX = 0;
    let velY = 0;
    let visible = false;
    let pressed = false;
    let isHovering = false;
    let isText = false;
    let is3D = false;
    let currentLabel = '';
    let rafId = 0;

    let activeMagneticEl: HTMLElement | null = null;
    let activeTiltCard: HTMLElement | null = null;
    let activeSpotlightEl: HTMLElement | null = null;

    const resetMagnetic = () => {
      if (activeMagneticEl) {
        activeMagneticEl.style.transform = '';
        activeMagneticEl.style.willChange = '';
        activeMagneticEl = null;
      }
    };

    const resetTilt = () => {
      if (activeTiltCard) {
        activeTiltCard.style.transform = '';
        activeTiltCard = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      document.documentElement.style.setProperty('--cursor-x', `${mouseX}px`);
      document.documentElement.style.setProperty('--cursor-y', `${mouseY}px`);

      if (!visible) {
        visible = true;
        blobX = mouseX;
        blobY = mouseY;
        blob.style.opacity = '1';
        dot.style.opacity = '1';
      }

      const target = e.target as HTMLElement | null;
      const ctx = resolveContextLabel(target);
      isHovering = ctx.isInteractive;
      isText = ctx.isText;
      is3D = ctx.is3D;
      currentLabel = ctx.label;

      blob.dataset.hover = isHovering ? 'true' : 'false';
      blob.dataset.text = isText ? 'true' : 'false';
      blob.dataset.mode3d = is3D ? 'true' : 'false';
      blob.dataset.hasLabel = currentLabel ? 'true' : 'false';

      if (labelEl) {
        labelEl.textContent = currentLabel;
        labelEl.style.opacity = currentLabel ? '1' : '0';
      }

      // Magnetic button attraction
      const magnetic = target?.closest(
        'button:not(:disabled), a.btn-press, a.btn-sheen, [data-magnetic="true"]',
      ) as HTMLElement | null;

      if (magnetic && !is3D && magnetic.offsetWidth < 300 && magnetic.offsetHeight < 84) {
        if (activeMagneticEl && activeMagneticEl !== magnetic) resetMagnetic();
        activeMagneticEl = magnetic;
        const r = magnetic.getBoundingClientRect();
        const pullX = Math.max(-7, Math.min(7, (mouseX - (r.left + r.width / 2)) * 0.18));
        const pullY = Math.max(-5, Math.min(5, (mouseY - (r.top + r.height / 2)) * 0.18));
        magnetic.style.willChange = 'transform';
        magnetic.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0)`;
      } else {
        resetMagnetic();
      }

      // Card spotlight sheen + soft 3D micro-tilt
      const card = target?.closest(
        '.card-spotlight, .bento-card, .editorial-card, .material-card',
      ) as HTMLElement | null;

      if (activeSpotlightEl && activeSpotlightEl !== card) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
      }
      activeSpotlightEl = card;

      if (card && !is3D) {
        const r = card.getBoundingClientRect();
        const relX = mouseX - r.left;
        const relY = mouseY - r.top;
        card.style.setProperty('--mx', `${relX.toFixed(1)}px`);
        card.style.setProperty('--my', `${relY.toFixed(1)}px`);
        card.style.setProperty('--spotlight-opacity', '1');

        const canTilt =
          card.classList.contains('bento-card-interactive') ||
          card.classList.contains('card-spotlight');
        if (canTilt && r.width < 580 && r.height < 520) {
          if (activeTiltCard && activeTiltCard !== card) resetTilt();
          activeTiltCard = card;
          const nx = (relX / r.width - 0.5) * 2;
          const ny = (relY / r.height - 0.5) * 2;
          card.style.transform = `perspective(900px) rotateX(${(-ny * 3.2).toFixed(2)}deg) rotateY(${(nx * 3.2).toFixed(2)}deg) translate3d(0, -3px, 0)`;
        } else {
          resetTilt();
        }
      } else {
        resetTilt();
      }
    };

    const onPointerDown = () => {
      pressed = true;
      blob.dataset.pressed = 'true';
    };

    const onPointerUp = () => {
      pressed = false;
      blob.dataset.pressed = 'false';
    };

    const onMouseLeave = () => {
      visible = false;
      blob.style.opacity = '0';
      dot.style.opacity = '0';
      resetMagnetic();
      resetTilt();
      if (activeSpotlightEl) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
        activeSpotlightEl = null;
      }
    };

    const animate = () => {
      const dx = mouseX - blobX;
      const dy = mouseY - blobY;
      blobX += dx * 0.16;
      blobY += dy * 0.16;

      // Damped velocity vector drives organic liquid squash & stretch
      velX = velX * 0.72 + dx * 0.28;
      velY = velY * 0.72 + dy * 0.28;
      const speed = Math.hypot(velX, velY);
      const angle = (Math.atan2(velY, velX) * 180) / Math.PI;
      const stretch = Math.min(0.42, speed * 0.012);

      const baseScale = pressed ? 0.8 : isText ? 0.55 : currentLabel ? 2.15 : isHovering ? 1.65 : 1;
      const disableMorph = currentLabel.length > 0;
      const sx = disableMorph ? baseScale : baseScale * (1 + stretch);
      const sy = disableMorph ? baseScale : baseScale * (1 - stretch * 0.45);
      const rot = disableMorph ? 0 : angle;

      blob.style.transform = `translate3d(${blobX.toFixed(1)}px, ${blobY.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      dot.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pressed ? 0.6 : isHovering || isText ? 0.45 : 1})`;

      if (labelEl) {
        labelEl.style.transform = `translate3d(${blobX.toFixed(1)}px, ${blobY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pressed ? 0.92 : 1})`;
      }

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
      resetMagnetic();
      resetTilt();
      if (activeSpotlightEl) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* Subtle Awwwards radial ambient spotlight layer */}
      <div className="mender-ambient-spotlight" />
      {/* Velocity-deforming fluid difference blob */}
      <div
        ref={blobRef}
        className="mender-fluid-blob"
        data-hover="false"
        data-pressed="false"
        data-mode3d="false"
        data-text="false"
        data-has-label="false"
      />
      {/* Crisp upright contextual label floating inside expanded lens */}
      <span ref={labelRef} className="mender-fluid-label" />
      {/* Exact zero-lag precision dot */}
      <div ref={dotRef} className="mender-fluid-dot" />
    </div>
  );
}
