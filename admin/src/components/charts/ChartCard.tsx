import React from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  badge,
  rightSlot,
  children,
  className = '',
}: ChartCardProps) {
  return (
    <div className={`bento-card rounded-2xl p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold text-[#101828]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#475467]">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {badge && (
            <span className="rounded-lg border border-[#C7CDF0] bg-[#EEF0FB] px-2.5 py-1 text-[11px] font-bold text-[#1B1F4B] tabular-nums">
              {badge}
            </span>
          )}
          {rightSlot}
        </div>
      </div>
      {children}
    </div>
  );
}
