'use client';

export function RadialGaugeSvg({
  percentage,
  label,
  valueText,
  size = 86,
  strokeColor = '#F5BE3B',
  trackColor = 'rgba(216, 199, 214, 0.2)',
  textColor = '#F9F8F6',
}: {
  percentage: number;
  label: string;
  valueText: string;
  size?: number;
  strokeColor?: string;
  trackColor?: string;
  textColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ₹${size} ₹${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-num text-sm font-bold" style={{ color: textColor }}>
          {valueText}
        </span>
        <span className="text-[9px] font-semibold uppercase tracking-wider opacity-80" style={{ color: textColor }}>
          {label}
        </span>
      </div>
    </div>
  );
}
