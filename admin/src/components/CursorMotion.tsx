'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

interface CachedNode {
  x: number;
  y: number;
  el: HTMLElement;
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
      accentSoft: 'rgba(245, 190, 59, 0.32)',
      tether: 'rgba(245, 190, 59, 0.24)',
      secondary: '#C084FC',
      pillBg: 'rgba(28, 13, 30, 0.88)',
      pillBorder: 'rgba(245, 190, 59, 0.45)',
      pillText: '#F9F8F6',
    };
  }
  if (theme === 'blueprint') {
    return {
      accent: '#2244FF',
      accentSoft: 'rgba(34, 68, 255, 0.26)',
      tether: 'rgba(14, 165, 233, 0.28)',
      secondary: '#0EA5E9',
      pillBg: 'rgba(22, 36, 71, 0.88)',
      pillBorder: 'rgba(14, 165, 233, 0.5)',
      pillText: '#F9F8F6',
    };
  }
  return {
    accent: '#2244FF',
    accentSoft: 'rgba(34, 68, 255, 0.24)',
    tether: 'rgba(42, 18, 40, 0.16)',
    secondary: '#7A3E8C',
    pillBg: 'rgba(255, 255, 255, 0.9)',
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
 * Orbital Constellation & Live DOM Tether Cursor
 * - 4 orbiting satellite beads revolve smoothly around the pointer
 * - Dynamically draws hairline constellation tethers to nearby buttons/links
 * - Floats a crisp frosted-glass action pill beside (never obscuring) elements
 * - Click emits an elastic ripple wave + scatters the orbiting satellites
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let nodes: CachedNode[] = [];
    let lastScan = 0;

    const scanInteractiveNodes = (now: number) => {
      if (now - lastScan < 280) return;
      lastScan = now;
      const list = document.querySelectorAll('a, button:not(:disabled), [role="button"]');
      const next: CachedNode[] = [];
      for (let i = 0; i < list.length && next.length < 48; i++) {
        const el = list[i] as HTMLElement;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.bottom < -40 || r.top > viewH + 40 || r.right < -40 || r.left > viewW + 40) continue;
        next.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, el });
      }
      nodes = next;
    };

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

    let activeMagnetic: HTMLElement | null = null;
    let activeCard: HTMLElement | null = null;
    const ripples: RippleWave[] = [];

    const resetMagnetic = () => {
      if (activeMagnetic) {
        activeMagnetic.style.transform = '';
        activeMagnetic.style.willChange = '';
        activeMagnetic = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      document.documentElement.style.setProperty('--cursor-x', `${mouseX}px`);
      document.documentElement.style.setProperty('--cursor-y', `${mouseY}px`);

      if (!visible) {
        visible = true;
        orbX = mouseX;
        orbY = mouseY;
        pillX = mouseX + 20;
        pillY = mouseY + 20;
      }

      const target = e.target as HTMLElement | null;
      const info = resolveTag(target);
      is3D = info.is3D;
      isInput = info.isInput;
      hovering = Boolean(info.tag);

      const palette = getPalette();
      if (info.tag) {
        pill.textContent = info.tag;
        pill.style.opacity = '1';
        pill.style.background = palette.pillBg;
        pill.style.borderColor = palette.pillBorder;
        pill.style.color = palette.pillText;
      } else {
        pill.style.opacity = '0';
      }

      // Soft magnetic pull on compact CTAs
      const mag = target?.closest('button:not(:disabled), a.btn-press, a.btn-sheen') as HTMLElement | null;
      if (mag && !is3D && mag.offsetWidth < 290 && mag.offsetHeight < 80) {
        if (activeMagnetic && activeMagnetic !== mag) resetMagnetic();
        activeMagnetic = mag;
        const r = mag.getBoundingClientRect();
        const px = Math.max(-6, Math.min(6, (mouseX - (r.left + r.width / 2)) * 0.16));
        const py = Math.max(-4, Math.min(4, (mouseY - (r.top + r.height / 2)) * 0.16));
        mag.style.willChange = 'transform';
        mag.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      } else {
        resetMagnetic();
      }

      // Spotlight glow tracking on cards
      const card = target?.closest('.card-spotlight, .bento-card, .editorial-card, .material-card') as HTMLElement | null;
      if (activeCard && activeCard !== card) {
        activeCard.style.removeProperty('--spotlight-opacity');
      }
      activeCard = card;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(mouseX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(mouseY - r.top).toFixed(1)}px`);
        card.style.setProperty('--spotlight-opacity', '1');
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      scatterImpulse = 1.0;
      ripples.push({ x: e.clientX, y: e.clientY, r: 6, alpha: 0.75 });
    };

    const onMouseLeave = () => {
      visible = false;
      pill.style.opacity = '0';
      resetMagnetic();
      if (activeCard) {
        activeCard.style.removeProperty('--spotlight-opacity');
        activeCard = null;
      }
    };

    const onScroll = () => {
      lastScan = 0; // force quick node refresh on scroll
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    let lastTime = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, viewW, viewH);

      if (visible) {
        scanInteractiveNodes(now);
        const palette = getPalette();

        // Smooth orbital anchor & side-docked glass pill
        orbX += (mouseX - orbX) * 0.22;
        orbY += (mouseY - orbY) * 0.22;
        const targetPillX = Math.min(viewW - 110, mouseX + 22);
        const targetPillY = Math.min(viewH - 42, mouseY + 22);
        pillX += (targetPillX - pillX) * 0.18;
        pillY += (targetPillY - pillY) * 0.18;
        pill.style.transform = `translate3d(${pillX.toFixed(1)}px, ${pillY.toFixed(1)}px, 0)`;

        // Live hairline constellation tethers to nearby interactive DOM elements
        if (!isInput && !is3D) {
          let drawn = 0;
          for (let i = 0; i < nodes.length && drawn < 3; i++) {
            const n = nodes[i];
            const dist = Math.hypot(n.x - orbX, n.y - orbY);
            if (dist < 145 && dist > 16) {
              const strength = 1 - dist / 145;
              ctx.beginPath();
              ctx.moveTo(orbX, orbY);
              ctx.lineTo(n.x, n.y);
              ctx.strokeStyle = palette.tether;
              ctx.globalAlpha = strength * 0.9;
              ctx.lineWidth = 1;
              ctx.stroke();

              // Tiny anchor pin dot on the tethered element
              ctx.beginPath();
              ctx.arc(n.x, n.y, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = palette.accent;
              ctx.globalAlpha = strength * 0.55;
              ctx.fill();
              drawn++;
            }
          }
          ctx.globalAlpha = 1;
        }

        // Elastic click ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += (68 - rp.r) * Math.min(1, dt * 8) + dt * 22;
          rp.alpha -= dt * 1.7;
          if (rp.alpha <= 0.02) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = palette.accent;
          ctx.globalAlpha = rp.alpha;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // 4 orbiting satellite beads (calm gravity well around the pointer)
        scatterImpulse = Math.max(0, scatterImpulse - dt * 2.8);
        orbitAngle += dt * (is3D ? 3.2 : hovering ? 2.4 : 1.15);
        const orbitR = (isInput ? 8 : hovering ? 22 : 14) + scatterImpulse * 26;

        for (let k = 0; k < 4; k++) {
          const ang = orbitAngle + (k * Math.PI) / 2;
          const sx = orbX + Math.cos(ang) * orbitR;
          const sy = orbY + Math.sin(ang) * orbitR;
          const size = k % 2 === 0 ? 2.6 : 1.8;

          ctx.beginPath();
          ctx.arc(sx, sy, size, 0, Math.PI * 2);
          ctx.fillStyle = k % 2 === 0 ? palette.accent : palette.secondary;
          ctx.globalAlpha = isInput ? 0.25 : hovering ? 0.92 : 0.72;
          ctx.fill();
        }

        // Crisp subtle hairline halo when hovering interactive target
        if (hovering && !isInput) {
          ctx.beginPath();
          ctx.arc(orbX, orbY, orbitR, 0, Math.PI * 2);
          ctx.strokeStyle = palette.accentSoft;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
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
      <div className="mender-ambient-spotlight" />
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />
      <div ref={pillRef} className="mender-orbit-pill" />
    </div>
  );
}
