'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

interface CachedNode {
  x: number;
  y: number;
}

interface RippleWave {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

function getPalette() {
  const theme = typeof document !== 'undefined' ? document.documentElement.dataset.theme : 'alabaster';
  if (theme === 'midnight') {
    return {
      accent: '#F5BE3B',
      accentSoft: 'rgba(245, 190, 59, 0.34)',
      tether: 'rgba(245, 190, 59, 0.24)',
      secondary: '#C084FC',
      pillBg: 'rgba(28, 13, 30, 0.94)',
      pillBorder: 'rgba(245, 190, 59, 0.5)',
      pillText: '#F9F8F6',
    };
  }
  if (theme === 'blueprint') {
    return {
      accent: '#2244FF',
      accentSoft: 'rgba(34, 68, 255, 0.28)',
      tether: 'rgba(14, 165, 233, 0.28)',
      secondary: '#0EA5E9',
      pillBg: 'rgba(22, 36, 71, 0.94)',
      pillBorder: 'rgba(14, 165, 233, 0.5)',
      pillText: '#F9F8F6',
    };
  }
  return {
    accent: '#2244FF',
    accentSoft: 'rgba(34, 68, 255, 0.25)',
    tether: 'rgba(42, 18, 40, 0.16)',
    secondary: '#7A3E8C',
    pillBg: 'rgba(255, 255, 255, 0.95)',
    pillBorder: 'rgba(42, 18, 40, 0.2)',
    pillText: '#171317',
  };
}

function resolveTag(target: HTMLElement | null): { tag: string; is3D: boolean; isInput: boolean } {
  if (!target) return { tag: '', is3D: false, isInput: false };
  const t = target.tagName.toLowerCase();
  if (t === 'input' || t === 'textarea' || t === 'select' || target.isContentEditable) {
    return { tag: '', is3D: false, isInput: true };
  }
  if (target.closest('[aria-label*="Interactive real-time"], canvas')) {
    return { tag: '◈ Orbit 3D', is3D: true, isInput: false };
  }
  const custom = target.closest('[data-cursor]') as HTMLElement | null;
  if (custom?.dataset.cursor) {
    return { tag: `↗ ${custom.dataset.cursor}`, is3D: false, isInput: false };
  }
  const interactive = target.closest('a, button, [role="button"], .bento-card-interactive') as HTMLElement | null;
  if (!interactive) return { tag: '', is3D: false, isInput: false };

  const txt = (interactive.textContent ?? '').trim().toLowerCase();
  if (txt.includes('book') || txt.includes('slot')) return { tag: '↗ Book', is3D: false, isInput: false };
  if (txt.includes('explore') || txt.includes('browse')) return { tag: '✦ Explore', is3D: false, isInput: false };
  if (txt.includes('sign in') || txt.includes('login')) return { tag: '→ Sign In', is3D: false, isInput: false };
  if (txt.includes('accept')) return { tag: '✓ Accept', is3D: false, isInput: false };
  if (txt.includes('save') || txt.includes('submit')) return { tag: '✓ Save', is3D: false, isInput: false };
  return { tag: '• Select', is3D: false, isInput: false };
}

/**
 * Lag-Free Orbital Constellation & Live DOM Tether Cursor
 * Same rich interactive experience, engineered for rock-solid 60fps:
 * - 1x CSS pixel canvas (4x fewer pixels than DPR 2x, ultra-fast clear/stroke)
 * - No backdrop-filter blur on moving pill, no full-viewport spotlight repaint
 * - Lazy DOM node cache refreshed only on idle scroll/resize (never mid-move)
 * - Cached palette refreshed on theme change (not per frame)
 */
export function CursorMotion() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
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
    const canvas = canvasRef.current;
    const pill = pillRef.current;
    if (!canvas || !pill) return;
    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) return;

    let palette = getPalette();
    const syncPalette = () => {
      palette = getPalette();
    };
    window.addEventListener(PREFS_CHANGED_EVENT, syncPalette);

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let nodes: CachedNode[] = [];
    let scanTimer = 0;

    const scanNodes = () => {
      const els = document.querySelectorAll('a, button:not(:disabled), [role="button"]');
      const next: CachedNode[] = [];
      for (let i = 0; i < els.length && next.length < 28; i++) {
        const r = (els[i] as HTMLElement).getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.bottom < 0 || r.top > viewH || r.right < 0 || r.left > viewW) continue;
        next.push({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 });
      }
      nodes = next;
    };

    const scheduleScan = () => {
      if (scanTimer) window.clearTimeout(scanTimer);
      scanTimer = window.setTimeout(scanNodes, 120);
    };

    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      // 1x CSS pixel buffer keeps hairline orbits crisp with 4x lower fill cost
      canvas.width = viewW;
      canvas.height = viewH;
      scheduleScan();
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', scheduleScan, { passive: true });

    let mouseX = -200;
    let mouseY = -200;
    let orbX = -200;
    let orbY = -200;
    let pillX = -200;
    let pillY = -200;
    let visible = false;
    let hovering = false;
    let is3D = false;
    let isInput = false;
    let scatterImpulse = 0;
    let orbitAngle = 0;
    let rafId = 0;
    let lastTag = '';
    let lastTime = performance.now();

    let activeMagnetic: HTMLElement | null = null;
    let activeCard: HTMLElement | null = null;
    const ripples: RippleWave[] = [];

    const resetMagnetic = () => {
      if (activeMagnetic) {
        activeMagnetic.style.transform = '';
        activeMagnetic = null;
      }
    };

    const startLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visible) {
        visible = true;
        orbX = mouseX;
        orbY = mouseY;
        pillX = mouseX + 20;
        pillY = mouseY + 20;
        if (nodes.length === 0) scanNodes();
      }

      const target = e.target as HTMLElement | null;
      const info = resolveTag(target);
      is3D = info.is3D;
      isInput = info.isInput;
      hovering = Boolean(info.tag);

      if (info.tag !== lastTag) {
        lastTag = info.tag;
        if (info.tag) {
          pill.textContent = info.tag;
          pill.style.opacity = '1';
          pill.style.backgroundColor = palette.pillBg;
          pill.style.borderColor = palette.pillBorder;
          pill.style.color = palette.pillText;
        } else {
          pill.style.opacity = '0';
        }
      }

      // Soft magnetic pull on compact CTAs (no will-change thrash)
      const mag = target?.closest('button:not(:disabled), a.btn-press, a.btn-sheen') as HTMLElement | null;
      if (mag && !is3D && mag.offsetWidth < 290 && mag.offsetHeight < 80) {
        if (activeMagnetic && activeMagnetic !== mag) resetMagnetic();
        activeMagnetic = mag;
        const r = mag.getBoundingClientRect();
        const px = Math.max(-5, Math.min(5, (mouseX - (r.left + r.width * 0.5)) * 0.14));
        const py = Math.max(-4, Math.min(4, (mouseY - (r.top + r.height * 0.5)) * 0.14));
        mag.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      } else {
        resetMagnetic();
      }

      // Lightweight single-card spotlight tracking
      const card = target?.closest('.card-spotlight, .bento-card, .editorial-card') as HTMLElement | null;
      if (activeCard && activeCard !== card) {
        activeCard.style.removeProperty('--spotlight-opacity');
      }
      activeCard = card;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(mouseX - r.left).toFixed(0)}px`);
        card.style.setProperty('--my', `${(mouseY - r.top).toFixed(0)}px`);
        card.style.setProperty('--spotlight-opacity', '1');
      }

      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      scatterImpulse = 1.0;
      if (ripples.length < 4) {
        ripples.push({ x: e.clientX, y: e.clientY, r: 6, alpha: 0.72 });
      }
      startLoop();
    };

    const onMouseLeave = () => {
      visible = false;
      lastTag = '';
      pill.style.opacity = '0';
      resetMagnetic();
      if (activeCard) {
        activeCard.style.removeProperty('--spotlight-opacity');
        activeCard = null;
      }
      ctx.clearRect(0, 0, viewW, viewH);
    };

    const animate = (now: number) => {
      if (!visible && ripples.length === 0) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, viewW, viewH);

      orbX += (mouseX - orbX) * 0.24;
      orbY += (mouseY - orbY) * 0.24;

      if (lastTag) {
        const targetPillX = Math.min(viewW - 110, mouseX + 20);
        const targetPillY = Math.min(viewH - 40, mouseY + 20);
        pillX += (targetPillX - pillX) * 0.22;
        pillY += (targetPillY - pillY) * 0.22;
        pill.style.transform = `translate3d(${pillX.toFixed(1)}px, ${pillY.toFixed(1)}px, 0)`;
      }

      // Live hairline constellation tethers (capped to 3 nearest nodes)
      if (!isInput && !is3D) {
        ctx.strokeStyle = palette.tether;
        ctx.fillStyle = palette.accent;
        ctx.lineWidth = 1;
        let drawn = 0;
        for (let i = 0; i < nodes.length && drawn < 3; i++) {
          const n = nodes[i];
          const dx = n.x - orbX;
          const dy = n.y - orbY;
          const dSq = dx * dx + dy * dy;
          if (dSq < 19600 && dSq > 256) {
            const strength = 1 - Math.sqrt(dSq) / 140;
            ctx.globalAlpha = strength * 0.85;
            ctx.beginPath();
            ctx.moveTo(orbX, orbY);
            ctx.lineTo(n.x, n.y);
            ctx.stroke();

            ctx.globalAlpha = strength * 0.55;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 2, 0, Math.PI * 2);
            ctx.fill();
            drawn++;
          }
        }
      }

      // Elastic click ripples
      if (ripples.length > 0) {
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 1.5;
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += (64 - rp.r) * Math.min(1, dt * 9) + dt * 22;
          rp.alpha -= dt * 1.9;
          if (rp.alpha <= 0.02) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = rp.alpha;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 4 orbiting satellite beads
      scatterImpulse = Math.max(0, scatterImpulse - dt * 3.0);
      orbitAngle += dt * (is3D ? 3.1 : hovering ? 2.3 : 1.1);
      const orbitR = (isInput ? 8 : hovering ? 21 : 14) + scatterImpulse * 24;

      for (let k = 0; k < 4; k++) {
        const ang = orbitAngle + (k * Math.PI) / 2;
        ctx.globalAlpha = isInput ? 0.25 : hovering ? 0.92 : 0.72;
        ctx.fillStyle = k % 2 === 0 ? palette.accent : palette.secondary;
        ctx.beginPath();
        ctx.arc(
          orbX + Math.cos(ang) * orbitR,
          orbY + Math.sin(ang) * orbitR,
          k % 2 === 0 ? 2.5 : 1.8,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      if (hovering && !isInput) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = palette.accentSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(orbX, orbY, orbitR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (scanTimer) window.clearTimeout(scanTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', scheduleScan);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener(PREFS_CHANGED_EVENT, syncPalette);
      document.removeEventListener('mouseleave', onMouseLeave);
      resetMagnetic();
      if (activeCard) {
        activeCard.style.removeProperty('--spotlight-opacity');
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />
      <div ref={pillRef} className="mender-orbit-pill" />
    </div>
  );
}
