'use client';

export function BrandLogo({
  size = 'md',
  showSubtitle = false,
  subtitle = 'Home Services',
  inverted = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
  inverted?: boolean;
}) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const titleSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${iconBox} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 shadow-sm ring-1 ring-slate-900/10`}
      >
        <svg viewBox="0 0 36 36" className="h-[74%] w-[74%]" fill="none" aria-hidden="true">
          <path
            d="M6.5 16.5L18 7L29.5 16.5V27.5C29.5 28.8807 28.3807 30 27 30H9C7.61929 30 6.5 28.8807 6.5 27.5V16.5Z"
            stroke="#F8FAFC"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 21.5C14 21.5 14.8 24.5 17.5 24.5C20.2 24.5 21.4 18.8 24.5 17.5"
            stroke="#2DD4BF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="25.2" cy="17.2" r="1.7" fill="#5EEAD4" />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`${titleSize} font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          Serve<span className={inverted ? 'text-teal-300' : 'text-teal-600'}>Flow</span>
        </span>
        {showSubtitle && (
          <p className={`text-[11px] font-medium ${inverted ? 'text-slate-400' : 'text-slate-500'}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
