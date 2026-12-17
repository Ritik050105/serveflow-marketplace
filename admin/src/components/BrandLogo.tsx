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

  const houseColor = inverted ? '#FFFFFF' : '#123752';
  const sparkColor = inverted ? '#E06D4B' : '#C2481B';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${iconBox} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-xs ring-1 ${
          inverted
            ? 'bg-[#123752] ring-[#275170]'
            : 'bg-[#FAF7F2] ring-[#E2DAD0]'
        }`}
      >
        <svg viewBox="0 0 36 36" className="h-[74%] w-[74%]" fill="none" aria-hidden="true">
          <path
            d="M6.5 16.5L18 7L29.5 16.5V27.5C29.5 28.8807 28.3807 30 27 30H9C7.61929 30 6.5 28.8807 6.5 27.5V16.5Z"
            stroke={houseColor}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 21.5C14 21.5 14.8 24.5 17.5 24.5C20.2 24.5 21.4 18.8 24.5 17.5"
            stroke={sparkColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="25.2" cy="17.2" r="1.8" fill={sparkColor} />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`${titleSize} font-bold tracking-tight ${
            inverted ? 'text-[#FFFFFF]' : 'text-[#123752]'
          }`}
        >
          Serve<span className={inverted ? 'text-[#E06D4B]' : 'text-[#C2481B]'}>Flow</span>
        </span>
        {showSubtitle && (
          <p
            className={`text-[11px] font-medium ${
              inverted ? 'text-[#EDE8E0]' : 'text-[#685F55]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
