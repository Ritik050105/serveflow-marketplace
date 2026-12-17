import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  inverted?: boolean;
  showSubtitle?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9', icon: 26, title: 'text-base', sub: 'text-[10px]' },
  md: { box: 'h-10 w-10', icon: 28, title: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'h-12 w-12', icon: 34, title: 'text-xl', sub: 'text-xs' },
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
            ? 'border-[#2C4B75] bg-[#112138]'
            : 'border-[#DCE7F5] bg-[#1D3557]'
        }`}
      >
        {/* Home Roofline + Wrench/Flow + SF Alphanumeric Emblem */}
        <svg
          width={s.icon}
          height={s.icon}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Pitched Home Roofline */}
          <path
            d="M6.5 18.5L20 7L33.5 18.5"
            stroke="#FBF9F5"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* House Walls */}
          <path
            d="M10.5 16.5V31C10.5 32.1 11.4 33 12.5 33H27.5C28.6 33 29.5 32.1 29.5 31V16.5"
            stroke="#BBD0EA"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Precision Wrench / Service Tool Diagonal */}
          <path
            d="M23.8 18.2C22.4 17.5 20.6 17.8 19.6 19.1L15.1 24.6C14.6 25.2 14.7 26.1 15.3 26.6C15.9 27.1 16.8 27 17.3 26.4L21.8 20.9C22.7 21.3 23.9 21 24.5 20.1C24.9 19.5 24.6 18.6 23.8 18.2Z"
            fill="#E85D04"
          />
          {/* Alphanumeric SF Mark */}
          <text
            x="20"
            y="30.2"
            textAnchor="middle"
            fill="#FBF9F5"
            fontSize="7.2"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="0.8"
          >
            SF
          </text>
        </svg>
      </span>

      <div className="leading-tight">
        <div className="flex items-baseline gap-1">
          <span
            className={`${s.title} font-extrabold tracking-tight ${
              isDark ? 'text-[#FBF9F5]' : 'text-[#1D3557]'
            }`}
          >
            Serve<span className={isDark ? 'text-[#FB923C]' : 'text-[#E85D04]'}>Flow</span>
          </span>
        </div>
        {showSubtitle && (
          <p
            className={`${s.sub} font-medium ${
              isDark ? 'text-[#E2E8F0]' : 'text-[#78716C]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
