'use client';

import React, { useState } from 'react';

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  sublabel?: string;
  color: string;
}

interface DonutRingChartProps {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  emptyText?: string;
}

export function DonutRingChart({
  segments,
  centerValue,
  centerLabel,
  emptyText = 'No breakdown data yet',
}: DonutRingChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  if (total <= 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[#DBD6D0] bg-[#EFECE9]/50 text-xs text-[#625A62]">
        {emptyText}
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const activeSegment = segments.find((s) => s.key === hoveredKey) ?? null;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={centerLabel}>
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="var(--bg-muted)"
            strokeWidth="20"
          />
          {segments.map((seg) => {
            const share = Math.max(0, seg.value) / total;
            const dash = share * circumference;
            const currentOffset = offset;
            offset += dash;
            const isHovered = hoveredKey === seg.key;
            const dimmed = hoveredKey !== null && !isHovered;
            return (
              <circle
                key={seg.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 24 : 20}
                strokeDasharray={`${Math.max(0, dash - 2)} ₹${circumference}`}
                strokeDashoffset={-currentOffset}
                strokeLinecap="butt"
                style={{
                  opacity: dimmed ? 0.38 : 1,
                  transition: 'all 0.22s ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="font-display text-lg font-extrabold text-[#171317] tabular-nums">
            {activeSegment
              ? `${Math.round((activeSegment.value / total) * 100)}%`
              : centerValue}
          </p>
          <p className="max-w-[82px] truncate text-[10px] font-semibold uppercase tracking-wider text-[#625A62]">
            {activeSegment ? activeSegment.label : centerLabel}
          </p>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          const isHovered = hoveredKey === seg.key;
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ₹${
                isHovered
                  ? 'border-[#CDB8CB] bg-[#F4EDF3]'
                  : 'border-[#DBD6D0] bg-[#EFECE9]/55 hover:bg-[#EFECE9]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-semibold text-[#171317]">{seg.label}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                {seg.sublabel && <span className="text-[11px] text-[#625A62]">{seg.sublabel}</span>}
                <span className="font-bold text-[#2A1228]">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
