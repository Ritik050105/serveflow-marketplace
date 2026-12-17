import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  inverted?: boolean;
  markOnly?: boolean;
  showSubtitle?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9', icon: 26, title: 'text-base', sub: 'text-[10px]' },
  md: { box: 'h-10 w-10', icon: 28, title: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'h-12 w-12', icon: 34, title: 'text-xl', sub: 'text-xs' },
};

/**
 * HomeCraft "Gable-H Hex-Wrench" Monogram:
 * Pure-vector architectural Home silhouette + "H" pillars with an open-end
 * Craftsman Teal "C" wrench-jaw crossbar & Brass cleanliness spark.
 */
export function BrandLogo({
  size = 'md',
  tone = 'light',
  inverted = false,
  markOnly = false,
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
            ? 'border-[#C7CDF0]/25 bg-gradient-to-br from-[#1B1F4B] to-[#0E102B] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
            : 'border-[#C7CDF0] bg-gradient-to-br from-[#1B1F4B] to-[#14173A] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
        }`}
      >
        <svg
          width={s.icon}
          height={s.icon}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Left & Right Architectural Gable Pillars forming "H" + Roofline */}
          <path
            d="M11 32V17.5L20 9.5L29 17.5V32"
            stroke="#F5F7FA"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Crossbar shaped into a Craftsman Teal C-Wrench Jaw cradling a Hex Nut */}
          <path
            d="M11 22.5H16.2C17.1 20.4 19.2 19.3 21.4 19.7C22.6 19.9 23.6 20.6 24.3 21.5H20.8L19.6 23L20.8 24.5H24.3C23.5 25.5 22.3 26.1 20.9 26.1C18.8 26.1 17 24.8 16.2 22.9"
            stroke="#2DD4BF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24.2 23H29"
            stroke="#2DD4BF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* 4-Point Brass Cleanliness & Quality Spark */}
          <path
            d="M31.5 6.5L32.4 9.1L35 10L32.4 10.9L31.5 13.5L30.6 10.9L28 10L30.6 9.1L31.5 6.5Z"
            fill="#F59E0B"
          />
        </svg>
      </span>

      {!markOnly && (
        <div className="leading-tight">
          <div className="flex items-baseline">
            <span
              className={`font-display ${s.title} font-extrabold tracking-[-0.03em] ${
                isDark ? 'text-[#F5F7FA]' : 'text-[#1B1F4B]'
              }`}
            >
              Home
              <span className={isDark ? 'text-[#2DD4BF]' : 'text-[#087F72]'}>Craft</span>
            </span>
          </div>
          {showSubtitle && (
            <p
              className={`${s.sub} font-semibold uppercase tracking-[0.12em] ${
                isDark ? 'text-[#CBD5E1]' : 'text-[#475467]'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
