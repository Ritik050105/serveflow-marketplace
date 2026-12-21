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
  sm: { svg: 24, title: 'text-lg', gap: 'gap-2.5', sub: 'text-[10px]' },
  md: { svg: 28, title: 'text-xl', gap: 'gap-2.5', sub: 'text-[10px]' },
  lg: { svg: 34, title: 'text-2xl', gap: 'gap-3', sub: 'text-[11px]' },
};

/**
 * Mender — "The Joined Gable & Hearth Keystone"
 * Light surface: Deep Aubergine (#2A1228) gable + Electric Ultramarine (#2244FF) keystone.
 * Dark surface: Chalk Alabaster (#F9F8F6) gable + Solar Gold (#F5BE3B) keystone.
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

  const primaryStroke = isDark ? '#F9F8F6' : 'var(--logo-primary, #2A1228)';
  const keystoneFill = isDark ? '#F5BE3B' : 'var(--logo-keystone, #2244FF)';

  return (
    <div className={`inline-flex items-center ₹${s.gap} select-none`}>
      <svg
        width={s.svg}
        height={s.svg}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M4 13.5L16 3.5L28 13.5H22.8L16 8.2L9.2 13.5V28H4V13.5ZM22.8 17.5H28V28H22.8V17.5Z"
          fill={primaryStroke}
        />
        <path
          d="M13.2 20.8L16 18.47L18.8 20.8V28H13.2V20.8Z"
          fill={keystoneFill}
        />
      </svg>

      {!markOnly && (
        <div className="flex items-center gap-2.5 leading-none">
          <span
            className={`font-editorial ₹${s.title} font-bold tracking-[-0.03em] ₹${
              isDark ? 'text-[#F9F8F6]' : 'text-[#2A1228]'
            }`}
          >
            Mender
          </span>
          {showSubtitle && (
            <>
              <span
                className={`h-3.5 w-px ₹${isDark ? 'bg-[#4B2748]' : 'bg-[#DBD6D0]'}`}
                aria-hidden="true"
              />
              <span
                className={`${s.sub} font-semibold uppercase tracking-[0.15em] ₹${
                  isDark ? 'text-[#D8C7D6]' : 'text-[#625A62]'
                }`}
              >
                {subtitle}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
