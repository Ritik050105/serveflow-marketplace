'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Box, CheckCircle2, Sparkles } from 'lucide-react';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';
import {
  TRADE_SPECS_BY_KEY,
  TRADE_SPECS_ORDER,
  type TradeCategoryKey,
} from '@/lib/tradeSpecs';

const HomeEcosystem3DCanvas = dynamic(
  () => import('./HomeEcosystem3DCanvas').then((m) => m.HomeEcosystem3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[380px] items-center justify-center bg-[#170816] sm:min-h-[460px]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F5BE3B] border-t-transparent" />
      </div>
    ),
  },
);

export function HomeEcosystem3DSection() {
  const [activeTrade, setActiveTrade] = useState<TradeCategoryKey>('Home Cleaning');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    function syncPrefs() {
      const media = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      setReducedMotion(media || getUiPrefs().reducedMotion);
    }
    syncPrefs();
    window.addEventListener(PREFS_CHANGED_EVENT, syncPrefs);
    return () => window.removeEventListener(PREFS_CHANGED_EVENT, syncPrefs);
  }, []);

  const spec = TRADE_SPECS_BY_KEY[activeTrade];

  return (
    <section
      aria-labelledby="ecosystem-3d-heading"
      className="animate-fade-up relative overflow-hidden rounded-2xl border border-[#4B2748] bg-[#2A1228] text-[#F9F8F6] shadow-md"
    >
      <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-15" />
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(34,68,255,0.22) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/3 h-64 w-64 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(245,190,59,0.12) 0%, transparent 70%)' }}
      />

      <div className="relative grid lg:grid-cols-12">
        {/* Left 7 Cols: Blender GLB 3D Interactive Canvas + Zone Hotkeys */}
        <div className="relative flex flex-col justify-between lg:col-span-7">
          <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4B2748] bg-[#170816]/90 px-3 py-1 text-[11px] font-semibold text-[#F9F8F6] backdrop-blur-xs">
              <Box className="h-3.5 w-3.5 text-[#F5BE3B]" />
              3D HOME ECOSYSTEM · BLENDER SCENE
            </span>
            <span className="rounded-full border border-[#4B2748] bg-[#170816]/85 px-2.5 py-1 text-[11px] text-[#D8C7D6] backdrop-blur-xs">
              Drag to orbit · Click any trade zone
            </span>
          </div>

          <HomeEcosystem3DCanvas
            activeTrade={activeTrade}
            onSelectTrade={setActiveTrade}
            reducedMotion={reducedMotion}
          />

          <div className="relative z-10 flex flex-wrap items-center gap-1.5 border-t border-[#4B2748] bg-[#170816]/90 px-4 py-3 backdrop-blur-xs">
            {TRADE_SPECS_ORDER.map((tradeKey) => {
              const item = TRADE_SPECS_BY_KEY[tradeKey];
              const isSelected = activeTrade === tradeKey;
              return (
                <button
                  key={tradeKey}
                  type="button"
                  onClick={() => setActiveTrade(tradeKey)}
                  className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    isSelected
                      ? 'bg-[#2244FF] text-white shadow-xs'
                      : 'border border-[#4B2748] bg-[#2A1228] text-[#D8C7D6] hover:bg-[#3A1B38] hover:text-white'
                  }`}
                >
                  <span className="font-mono-num text-[10px] opacity-80">{item.num}</span>
                  {item.key}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Synchronized Live Trade Inspector */}
        <div className="flex flex-col justify-between border-t border-[#4B2748] bg-[#170816]/90 p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5BE3B]">
                TRADE {spec.num} · {spec.roomZone}
              </p>
              <h2
                id="ecosystem-3d-heading"
                className="font-editorial mt-1.5 text-2xl font-semibold text-[#F9F8F6] sm:text-3xl"
              >
                {spec.key}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#D8C7D6]">{spec.warrantyCoverage}</p>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#4B2748] rounded-xl border border-[#4B2748] bg-[#2A1228]/80">
              <div className="px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Warranty</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-[#F5BE3B]">
                  {spec.warrantyDays} Days
                </p>
              </div>
              <div className="px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Range</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-[#F9F8F6]">
                  {spec.priceRange}
                </p>
              </div>
              <div className="px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Duration</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-[#F9F8F6]">
                  {spec.typicalDuration}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D8C7D6]">
                <Sparkles className="h-3.5 w-3.5 text-[#F5BE3B]" />
                Included Inspection &amp; Execution
              </p>
              <ul className="space-y-2">
                {spec.whatsIncluded.slice(0, 3).map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-[#F9F8F6]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5BE3B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#4B2748] pt-5">
            <Link
              href={`/explore?category=${encodeURIComponent(spec.key)}`}
              className="btn-press btn-sheen group inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
            >
              Book {spec.key}
              <ArrowRight className="arrow-slide h-3.5 w-3.5" />
            </Link>
            <a
              href="#trade-sla-matrix"
              className="btn-press inline-flex items-center justify-center rounded-xl border border-[#4B2748] bg-[#2A1228] px-3.5 py-2.5 text-xs font-semibold text-[#D8C7D6] hover:bg-[#3A1B38] hover:text-white"
            >
              Full SLA Matrix
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
