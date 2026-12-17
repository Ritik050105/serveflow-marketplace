'use client';

import React, { useState } from 'react';

export interface LtvBucket {
  label: string;
  count: number;
  revenue: number;
  highlight?: boolean;
}

interface LtvDistributionChartProps {
  buckets: LtvBucket[];
}

export function LtvDistributionChart({ buckets }: LtvDistributionChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const totalCustomers = buckets.reduce((s, b) => s + b.count, 0);

  if (totalCustomers === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[#DCE3EC] bg-[#EAEFF5]/50 text-xs text-[#475467]">
        Customer spend buckets populate as accounts register.
      </div>
    );
  }

  const width = 460;
  const height = 175;
  const padX = 28;
  const padTop = 24;
  const padBottom = 30;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const colW = plotW / buckets.length;
  const barW = Math.min(46, colW * 0.56);

  const active = hoveredIdx !== null ? buckets[hoveredIdx] : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#475467]">Spend distribution across registered accounts</span>
        {active ? (
          <span className="rounded-lg border border-[#C7CDF0] bg-[#EEF0FB] px-2 py-0.5 text-[11px] font-bold text-[#1B1F4B] tabular-nums">
            {active.label}: {active.count} customer{active.count === 1 ? '' : 's'} ($
            {active.revenue})
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-[#087F72] tabular-nums">
            {totalCustomers} total accounts
          </span>
        )}
      </div>

      <div className="tactile-well rounded-xl p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full"
          role="img"
          aria-label="Customer lifetime spend distribution chart"
        >
          {[0.25, 0.5, 0.75, 1].map((t) => (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={padTop + plotH * t}
              y2={padTop + plotH * t}
              stroke="#DCE3EC"
              strokeDasharray="3 4"
              strokeWidth={1}
            />
          ))}

          {buckets.map((b, i) => {
            const cx = padX + colW * i + colW / 2;
            const barH = b.count > 0 ? Math.max(8, (b.count / maxCount) * plotH) : 4;
            const y = padTop + plotH - barH;
            const isHovered = hoveredIdx === i;
            const fill = b.highlight ? '#087F72' : '#1B1F4B';
            return (
              <g
                key={b.label}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={6}
                  fill={fill}
                  fillOpacity={b.count === 0 ? 0.16 : isHovered ? 1 : 0.82}
                />
                <text
                  x={cx}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#101828"
                >
                  {b.count}
                </text>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isHovered ? '700' : '600'}
                  fill={isHovered ? '#1B1F4B' : '#475467'}
                >
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
