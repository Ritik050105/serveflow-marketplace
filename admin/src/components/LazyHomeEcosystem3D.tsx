'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Box } from 'lucide-react';

const HomeEcosystem3DSection = dynamic(
  () =>
    import('@/components/HomeEcosystem3DSection').then((m) => ({
      default: m.HomeEcosystem3DSection,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] flex-col items-center justify-center gap-3 rounded-3xl border border-[#4B2748] bg-[#170816] text-center text-[#F9F8F6]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#4B2748] border-t-[#F5BE3B]" />
        <p className="text-xs font-semibold text-[#D8C7D6]">Loading Real-Time Property Twin…</p>
      </div>
    ),
  },
);

export function LazyHomeEcosystem3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || shouldMount) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div ref={hostRef} className="min-h-[460px]">
      {shouldMount ? (
        <HomeEcosystem3DSection />
      ) : (
        <div className="flex h-[460px] flex-col items-center justify-center gap-3 rounded-3xl border border-[#4B2748] bg-[#170816] px-6 text-center text-[#F9F8F6]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#4B2748] bg-[#2A1228] text-[#F5BE3B]">
            <Box className="h-6 w-6" />
          </span>
          <p className="font-editorial text-xl font-semibold text-white">
            Interactive Real-Time Property Twin
          </p>
          <p className="max-w-md text-xs text-[#D8C7D6]">
            Scroll here or click below to stream the live sunlit home &amp; courtyard simulation.
          </p>
          <button
            type="button"
            onClick={() => setShouldMount(true)}
            className="btn-press rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
          >
            Launch 3D View
          </button>
        </div>
      )}
    </div>
  );
}
