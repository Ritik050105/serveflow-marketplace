'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

export function RouteProgressBar() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<'idle' | 'loading' | 'finishing'>('idle');
  const finishTimerRef = useRef<number | null>(null);
  const lastPathRef = useRef(pathname);

  useEffect(() => {
    const clearTimer = () => {
      if (finishTimerRef.current) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href') ?? '';
      if (!href.startsWith('/') || href.startsWith('//')) return;

      const targetPath = href.split('?')[0].split('#')[0] || '/';
      if (targetPath === pathname) return;

      clearTimer();
      setPhase('loading');
    };

    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clearTimer();
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname !== lastPathRef.current) {
      lastPathRef.current = pathname;
      setPhase('finishing');
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = window.setTimeout(() => {
        setPhase('idle');
        finishTimerRef.current = null;
      }, 280);
    }
  }, [pathname]);

  if (phase === 'idle') return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[10500] h-[2.5px]">
      <div
        className={`route-progress-bar h-full origin-left ₹${
          phase === 'loading' ? 'route-progress-loading' : 'route-progress-finishing'
        }`}
      />
    </div>
  );
}
