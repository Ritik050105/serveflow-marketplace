'use client';

import { useState } from 'react';
import { CalendarCheck, Compass, ShieldCheck, Star } from 'lucide-react';

const STAGES = [
  {
    id: 'request',
    step: '01',
    label: 'Request',
    detail: 'Select trade & 2h window',
    cx: 110,
    icon: Compass,
  },
  {
    id: 'match',
    step: '02',
    label: 'Match',
    detail: 'Verified Pro assigned',
    cx: 330,
    icon: CalendarCheck,
  },
  {
    id: 'track',
    step: '03',
    label: 'Track',
    detail: 'Arrival & job status',
    cx: 550,
    icon: ShieldCheck,
  },
  {
    id: 'rate',
    step: '04',
    label: 'Rate',
    detail: '1–5★ ledger review',
    cx: 770,
    icon: Star,
  },
] as const;

export function ServiceFlowMotion({ className = '' }: { className?: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <div className={`bento-card rounded-2xl p-5 sm:p-6 ₹${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#625A62]">
            Service Lifecycle Telemetry
          </p>
          <h3 className="font-editorial text-lg font-bold text-[#2A1228]">
            Request &rarr; Match &rarr; Track &rarr; Rate
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFCBFF] bg-[#ECEFFF] px-2.5 py-1 text-[11px] font-semibold text-[#1834D9]">
          <span className="flow-live-dot h-1.5 w-1.5 rounded-full bg-[#2244FF]" />
          Live Dispatch Loop
        </span>
      </div>

      {/* Recessed Tactile Motion Graphic Stage */}
      <div className="tactile-well relative overflow-hidden rounded-xl p-3 sm:p-4">
        <svg
          viewBox="0 0 880 156"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Kinetic service lifecycle from Request to Match to Track to Rate"
          className="h-auto w-full"
        >
          <defs>
            <linearGradient id="sf-cobalt-pulse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2244FF" stopOpacity="0" />
              <stop offset="50%" stopColor="#2244FF" stopOpacity="1" />
              <stop offset="100%" stopColor="#1834D9" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          <line
            x1="56"
            y1="68"
            x2="824"
            y2="68"
            stroke="var(--border-subtle)"
            strokeWidth="1"
            strokeDasharray="3 6"
          />

          <path
            d="M110 68 C185 68, 255 68, 330 68 C405 68, 475 68, 550 68 C625 68, 695 68, 770 68"
            stroke="var(--border-subtle)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <path
            d="M110 68 C185 68, 255 68, 330 68 C405 68, 475 68, 550 68 C625 68, 695 68, 770 68"
            stroke="var(--chart-2)"
            strokeOpacity="0.22"
            strokeWidth="7"
            strokeLinecap="round"
            className="flow-pulse-path"
          />
          <path
            d="M110 68 C185 68, 255 68, 330 68 C405 68, 475 68, 550 68 C625 68, 695 68, 770 68"
            stroke="url(#sf-cobalt-pulse)"
            strokeWidth="3"
            strokeLinecap="round"
            className="flow-pulse-path"
          />

          {STAGES.map((stage, idx) => {
            const isHovered = activeIndex === idx;
            return (
              <g key={stage.id} transform={`translate(${stage.cx}, 68)`}>
                <circle
                  r="24"
                  fill="none"
                  stroke="var(--chart-2)"
                  strokeWidth="1.5"
                  className={`flow-node-beacon flow-delay-${idx}`}
                />
                <circle
                  r="18"
                  fill={isHovered ? 'var(--chart-2)' : 'var(--bg-surface)'}
                  stroke={isHovered ? 'var(--cta-hover)' : 'var(--chart-1)'}
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill={isHovered ? '#FFFFFF' : 'var(--ink-primary)'}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                >
                  {stage.step}
                </text>
                <text x="0" y="42" textAnchor="middle" fill="var(--ink-primary)" fontSize="13" fontWeight="700">
                  {stage.label}
                </text>
                <text x="0" y="60" textAnchor="middle" fill="var(--ink-muted)" fontSize="10.5" fontWeight="500">
                  {stage.detail}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Accessible Step Pills */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const active = activeIndex === idx;
          return (
            <button
              key={stage.id}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(idx)}
              onBlur={() => setActiveIndex(null)}
              className={`btn-press flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ₹${
                active
                  ? 'border-[#2244FF] bg-[#ECEFFF] text-[#1834D9]'
                  : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#171317] hover:border-[#CDB8CB] hover:bg-[#F4EDF3]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ₹${active ? 'text-[#2244FF]' : 'text-[#2A1228]'}`} />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{stage.label}</p>
                <p className="truncate text-[10px] text-[#625A62]">{stage.detail}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
