'use client';

import React, { useState } from 'react';

export interface VelocityPoint {
  label: string;
  fullLabel: string;
  bookings: number;
  revenue: number;
}

interface RevenueVelocityChartProps {
  data: VelocityPoint[];
}

export function RevenueVelocityChart({ data }: RevenueVelocityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[#DDD6CA] bg-[#F1EDE5]/50 text-xs text-[#665F56]">
        Schedule activity will plot here as bookings arrive.
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const padX = 36;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxRev = Math.max(10, ...data.map((d) => d.revenue));
  const maxCount = Math.max(1, ...data.map((d) => d.bookings));
  const stepX = data.length > 1 ? plotW / (data.length - 1) : 0;
  const barW = Math.min(34, Math.max(14, plotW / Math.max(data.length, 3) / 1.9));

  const coords = data.map((d, i) => {
    const x = data.length === 1 ? padX + plotW / 2 : padX + i * stepX;
    const revY = padTop + plotH - (d.revenue / maxRev) * plotH;
    const barH = (d.bookings / maxCount) * (plotH * 0.78);
    const barY = padTop + plotH - barH;
    return { x, revY, barH, barY, ...d };
  });

  // Smooth SVG polyline & area
  const linePath = coords
    .map((c, i) => {
      if (i === 0) return `M ${c.x} ${c.revY}`;
      const prev = coords[i - 1];
      const cx = (prev.x + c.x) / 2;
      return `C ${cx} ${prev.revY}, ${cx} ${c.revY}, ${c.x} ${c.revY}`;
    })
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotH} L ${coords[0].x} ${padTop + plotH} Z`
      : '';

  const active = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#4A453E]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#173328]/80" />
            Bookings Volume
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#4A453E]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C23B1D]" />
            Scheduled Value ($)
          </span>
        </div>
        {active ? (
          <span className="glass-pill rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#173328] tabular-nums">
            {active.fullLabel}: {active.bookings} job{active.bookings === 1 ? '' : 's'} · $
            {active.revenue}
          </span>
        ) : (
          <span className="text-[11px] text-[#665F56]">Hover bars or points for breakdown</span>
        )}
      </div>

      <div className="tactile-well overflow-hidden rounded-xl p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full"
          role="img"
          aria-label="Booking volume and revenue velocity chart"
        >
          <defs>
            <linearGradient id="hcVelocityArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C23B1D" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#C23B1D" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padTop + plotH * t;
            return (
              <line
                key={t}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#DDD6CA"
                strokeDasharray="3 4"
                strokeWidth={1}
              />
            );
          })}

          {coords.map((c, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={c.fullLabel}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={c.x - barW / 2}
                  y={c.barY}
                  width={barW}
                  height={Math.max(4, c.barH)}
                  rx={4}
                  fill="#173328"
                  fillOpacity={isHovered ? 0.92 : 0.28}
                />
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isHovered ? '700' : '600'}
                  fill={isHovered ? '#173328' : '#665F56'}
                >
                  {c.label}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#hcVelocityArea)" />}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#C23B1D"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          )}

          {coords.map((c, idx) => (
            <circle
              key={`pt-${c.fullLabel}`}
              cx={c.x}
              cy={c.revY}
              r={hoveredIdx === idx ? 5.5 : 3.8}
              fill={hoveredIdx === idx ? '#173328' : '#C23B1D'}
              stroke="#FFFFFF"
              strokeWidth={2}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
