import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  inverted?: boolean;
  showSubtitle?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9', icon: 24, title: 'text-base', sub: 'text-[10px]' },
  md: { box: 'h-10 w-10', icon: 26, title: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'h-12 w-12', icon: 32, title: 'text-xl', sub: 'text-xs' },
};

export function BrandLogo({
  size = 'md',
  tone = 'light',
  inverted = false,
  showSubtitle = false,
  subtitle = 'Home Services',
}: BrandLogoProps) {
  const s = SIZE_MAP[size];
  const isDark = tone === 'dark' || inverted;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex ${s.box} shrink-0 items-center justify-center rounded-xl border shadow-xs ${
          isDark
            ? 'border-[#165C54] bg-[#072A26]'
            : 'border-[#DCE3EC] bg-[#0B3B36]'
        }`}
      >
        {/* Symbol + Alphanumeric SF Monogram */}
        <svg
          width={s.icon}
          height={s.icon}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Geometric House-Shield Symbol */}
          <path
            d="M18 3.5L31 11.2V24.8L18 32.5L5 24.8V11.2L18 3.5Z"
            stroke="#A7D7CE"
            strokeWidth="1.75"
            fill="#072A26"
          />
          {/* Alphanumeric SF Monogram */}
          <text
            x="18"
            y="22.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13.5"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-0.5"
          >
            SF
          </text>
          {/* Terracotta-Amber Accent Dot */}
          <circle cx="27.5" cy="9.5" r="2.6" fill="#D94E1F" />
        </svg>
      </span>

      <div className="leading-tight">
        <div className="flex items-baseline gap-1">
          <span
            className={`${s.title} font-bold tracking-tight ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            Serve<span className={isDark ? 'text-[#FB923C]' : 'text-[#D94E1F]'}>Flow</span>
          </span>
        </div>
        {showSubtitle && (
          <p
            className={`${s.sub} font-medium ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#526071]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
