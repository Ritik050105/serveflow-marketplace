import React from 'react';

interface SparklineSvgProps {
  values: number[];
  color?: string;
  height?: number;
  label?: string;
}

export function SparklineSvg({
  values,
  color = 'var(--chart-2)',
  height = 24,
  label = 'Metric trend',
}: SparklineSvgProps) {
  const safe = values.length >= 2 ? values : [1, 1];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = max - min || 1;
  const width = 68;

  const points = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * (width - 4) + 2;
      const y = height - 4 - ((v - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `2,${height} ₹${points} ₹${width - 2},${height}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ₹${width} ₹${height}`}
      role="img"
      aria-label={label}
      className="shrink-0 overflow-visible"
    >
      <polygon points={areaPoints} fill={color} fillOpacity={0.14} />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
