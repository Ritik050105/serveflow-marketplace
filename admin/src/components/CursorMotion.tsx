'use client';

import { useEffect, useRef, useState } from 'react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

function getThemeColors(): { primary: string; secondary: string; badgeBg: string; badgeInk: string } {
  const theme = typeof document !== 'undefined' ? document.documentElement.dataset.theme : 'alabaster';
  if (theme === 'midnight') {
    return {
      primary: '#F5BE3B',
      secondary: '#C084FC',
      badgeBg: 'rgba(245, 190, 59, 0.94)',
      badgeInk: '#171317',
    };
  }
  if (theme === 'blueprint') {
    return {
      primary: '#2244FF',
      secondary: '#0EA5E9',
      badgeBg: 'rgba(22, 36, 71, 0.92)',
      badgeInk: '#F9F8F6',
    };
  }
  return {
    primary: '#2244FF',
    secondary: '#7A3E8C',
    badgeBg: 'rgba(42, 18, 40, 0.92)',
    badgeInk: '#F9F8F6',
  };
}

function resolveContextLabel(target: HTMLElement | null): { label: string; is3D: boolean; isText: boolean } {
  if (!target) return { label: '', is3D: false, is3DZone: false } as unknown as { label: string; is3D: boolean; isText: boolean };

  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
    return { label: '', is3D: false, isText: true };
  }

  const canvas3d = target.closest('[aria-label*="Interactive real-time"], canvas');
  if (canvas3d && !(canvas3d as HTMLElement).dataset.cursorIgnore) {
    return { label: 'ORBIT 3D', is3D: true, isText: false };
  }

  const custom = target.closest('[data-cursor]') as HTMLElement | null;
  if (custom?.dataset.cursor) {
    return { label: custom.dataset.cursor, is3D: false, isText: false };
  }

  const clickable = target.closest('a, button, [role="button"]') as HTMLElement | null;
  if (clickable) {
    const txt = (clickable.textContent ?? '').trim().toLowerCase();
    if (txt.includes('book') || txt.includes('slot')) return { label: 'BOOK', is3D: false, isText: false };
    if (txt.includes('explore') || txt.includes('browse')) return { label: 'EXPLORE', is3D: false, isText: false };
    if (txt.includes('sign in') || txt.includes('login')) return { label: 'SIGN IN', is3D: false, isText: false };
    if (txt.includes('accept')) return { label: 'ACCEPT', is3D: false, isText: false };
    if (txt.includes('save') || txt.includes('submit')) return { label: 'SAVE', is3D: false, isText: false };
    return { label: '', is3D: false, isText: false };
  }

  return { label: '', is3D: false, isText: false };
}

export function CursorMotion() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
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
    const reticle = reticleRef.current;
    const labelEl = labelRef.current;
    const core = coreRef.current;
    if (!canvas || !reticle || !core) return;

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

    let mouseX = -100;
    let mouseY = -100;
    let retX = -100;
    let retY = -100;
    let prevX = -100;
    let prevY = -100;
    let speed = 0;
    let visible = false;
    let pressed = false;
    let isHovering = false;
    let is3DMode = false;
    let isTextMode = false;
    let angleDeg = 0;
    let rafId = 0;

    let activeMagneticEl: HTMLElement | null = null;
    let activeTiltCard: HTMLElement | null = null;
    let activeSpotlightEl: HTMLElement | null = null;

    const trail: TrailPoint[] = [];
    const sparks: Spark[] = [];
    const pulses: PulseRing[] = [];
    const MAX_TRAIL = 20;
    const MAX_SPARKS = 54;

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
        activeTiltCard.style.removeProperty('--tilt-active');
        activeTiltCard = null;
      }
    };

    const spawnSparks = (x: number, y: number, count: number, burstSpeed: number) => {
      const colors = getThemeColors();
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        const a = Math.random() * Math.PI * 2;
        const mag = burstSpeed * (0.45 + Math.random() * 0.85);
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * mag,
          vy: Math.sin(a) * mag,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35,
          size: 1.4 + Math.random() * 2.2,
          color: i % 2 === 0 ? colors.primary : colors.secondary,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visible) {
        visible = true;
        retX = mouseX;
        retY = mouseY;
        prevX = mouseX;
        prevY = mouseY;
        reticle.style.opacity = '1';
        core.style.opacity = '1';
      }

      const dxMove = mouseX - prevX;
      const dyMove = mouseY - prevY;
      speed = Math.min(48, Math.hypot(dxMove, dyMove));
      prevX = mouseX;
      prevY = mouseY;

      trail.push({ x: mouseX, y: mouseY, age: 0 });
      if (trail.length > MAX_TRAIL) trail.shift();

      if (speed > 14 && Math.random() < 0.65) {
        const colors = getThemeColors();
        if (sparks.length < MAX_SPARKS) {
          sparks.push({
            x: mouseX,
            y: mouseY,
            vx: -dxMove * 0.14 + (Math.random() - 0.5) * 1.4,
            vy: -dyMove * 0.14 + (Math.random() - 0.5) * 1.4,
            life: 0,
            maxLife: 0.32 + Math.random() * 0.25,
            size: 1.2 + Math.random() * 1.6,
            color: Math.random() > 0.35 ? colors.primary : colors.secondary,
          });
        }
      }

      const target = e.target as HTMLElement | null;
      const ctxInfo = resolveContextLabel(target);
      is3DMode = ctxInfo.is3D;
      isTextMode = ctxInfo.isText;

      const interactive = target?.closest(
        'a, button, [role="button"], [data-cursor], .bento-card-interactive, .editorial-card',
      ) as HTMLElement | null;
      isHovering = Boolean(interactive) && !isTextMode;

      reticle.dataset.hover = isHovering ? 'true' : 'false';
      reticle.dataset.mode3d = is3DMode ? 'true' : 'false';
      reticle.dataset.text = isTextMode ? 'true' : 'false';
      reticle.dataset.hasLabel = ctxInfo.label ? 'true' : 'false';

      if (labelEl) {
        const colors = getThemeColors();
        labelEl.textContent = ctxInfo.label;
        labelEl.style.opacity = ctxInfo.label ? '1' : '0';
        labelEl.style.backgroundColor = colors.badgeBg;
        labelEl.style.color = colors.badgeInk;
      }

      // 1. Magnetic physical pull on buttons / compact nav CTAs
      const magnetic = target?.closest(
        'button:not(:disabled), a.btn-press, a.btn-sheen, [data-magnetic="true"]',
      ) as HTMLElement | null;

      if (magnetic && !is3DMode && magnetic.offsetWidth < 320 && magnetic.offsetHeight < 90) {
        if (activeMagneticEl && activeMagneticEl !== magnetic) resetMagnetic();
        activeMagneticEl = magnetic;
        const rect = magnetic.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const pullX = Math.max(-6, Math.min(6, (mouseX - cx) * 0.16));
        const pullY = Math.max(-5, Math.min(5, (mouseY - cy) * 0.18));
        magnetic.style.willChange = 'transform';
        magnetic.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0)`;
      } else {
        resetMagnetic();
      }

      // 2. Card spotlight + silky subtle 3D perspective tilt
      const card = target?.closest(
        '.card-spotlight, .bento-card, .editorial-card, .material-card',
      ) as HTMLElement | null;

      if (activeSpotlightEl && activeSpotlightEl !== card) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
      }
      activeSpotlightEl = card;

      if (card && !is3DMode) {
        const rect = card.getBoundingClientRect();
        const relX = mouseX - rect.left;
        const relY = mouseY - rect.top;
        card.style.setProperty('--mx', `${relX.toFixed(1)}px`);
        card.style.setProperty('--my', `${relY.toFixed(1)}px`);
        card.style.setProperty('--spotlight-opacity', '1');

        const canTilt =
          card.classList.contains('bento-card-interactive') ||
          card.classList.contains('card-spotlight');
        if (canTilt && rect.width < 580 && rect.height < 520) {
          if (activeTiltCard && activeTiltCard !== card) resetTilt();
          activeTiltCard = card;
          const nx = (relX / rect.width - 0.5) * 2;
          const ny = (relY / rect.height - 0.5) * 2;
          const rotY = nx * 3.8;
          const rotX = -ny * 3.8;
          card.style.setProperty('--tilt-active', '1');
          card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -3px, 0)`;
        } else {
          resetTilt();
        }
      } else {
        resetTilt();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pressed = true;
      reticle.dataset.pressed = 'true';
      const colors = getThemeColors();
      pulses.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: 58,
        alpha: 0.78,
        color: colors.primary,
      });
      spawnSparks(e.clientX, e.clientY, 10, 3.8);
    };

    const onPointerUp = () => {
      pressed = false;
      reticle.dataset.pressed = 'false';
    };

    const onMouseLeave = () => {
      visible = false;
      reticle.style.opacity = '0';
      core.style.opacity = '0';
      resetMagnetic();
      resetTilt();
      if (activeSpotlightEl) {
        activeSpotlightEl.style.removeProperty('--spotlight-opacity');
        activeSpotlightEl = null;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    let lastNow = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      // Clear canvas
      ctx.clearRect(0, 0, viewW, viewH);

      const colors = getThemeColors();

      // Draw velocity-tapered silk ribbon trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age > 0.34) trail.splice(i, 1);
      }

      if (trail.length > 2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const t = i / trail.length;
          const alpha = (1 - p1.age / 0.34) * t * 0.42;
          if (alpha <= 0.01) continue;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = i > trail.length * 0.55 ? colors.primary : colors.secondary;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = Math.max(0.8, t * (3.2 + speed * 0.05));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Draw expanding architectural click pulse rings
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pr = pulses[i];
        pr.radius += (pr.maxRadius - pr.radius) * Math.min(1, dt * 8.5) + dt * 28;
        pr.alpha -= dt * 1.9;
        if (pr.alpha <= 0.02) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = pr.alpha;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw sparks drifting smoothly
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * (dt * 60);
        sp.y += sp.vy * (dt * 60);
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        const lifeFrac = 1 - sp.life / sp.maxLife;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * lifeFrac, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = lifeFrac * 0.85;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Update precision core dot & rotating corner-bracket drafting reticle
      const ease = isHovering ? 0.28 : 0.18;
      retX += (mouseX - retX) * ease;
      retY += (mouseY - retY) * ease;
      angleDeg += dt * (is3DMode ? 65 : isHovering ? 34 : 12);

      core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.6 : isTextMode ? 0.45 : 1})`;

      const reticleScale = pressed ? 0.78 : is3DMode ? 1.48 : isHovering ? 1.28 : 1;
      const rot = isHovering || is3DMode ? angleDeg : 0;
      reticle.style.transform = `translate3d(${retX}px, ${retY}px, 0) translate(-50%, -50%) scale(${reticleScale}) rotate(${rot.toFixed(1)}deg)`;

      // Keep label upright regardless of reticle rotation
      if (labelEl) {
        labelEl.style.transform = `translate3d(${retX}px, ${retY - 30}px, 0) translate(-50%, -50%)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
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
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />
      <span ref={labelRef} className="mender-reticle-label" />
      <div
        ref={reticleRef}
        className="mender-reticle"
        data-hover="false"
        data-pressed="false"
        data-mode3d="false"
        data-text="false"
        data-has-label="false"
      >
        <i className="corner tl" />
        <i className="corner tr" />
        <i className="corner bl" />
        <i className="corner br" />
      </div>
      <div ref={coreRef} className="mender-cursor-core" />
    </div>
  );
}
