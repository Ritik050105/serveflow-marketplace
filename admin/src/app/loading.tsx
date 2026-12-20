export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-6 py-16"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-[#DBD6D0] border-t-[#2244FF]" />
        <div
          className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-b-[#2A1228]"
          style={{ animationDirection: 'reverse', animationDuration: '1.4s' }}
        />
        <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path
            d="M8 21L24 8L40 21V39H30V28H18V39H8V21Z"
            stroke="var(--logo-primary, #2A1228)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="18" r="4" fill="var(--logo-keystone, #2244FF)" />
        </svg>
      </div>

      <div className="space-y-1.5 text-center">
        <p className="font-editorial text-lg font-semibold text-[#171317]">
          Preparing your workspace…
        </p>
        <p className="text-xs text-[#625A62]">Syncing live schedules, catalogs, and availability</p>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="skeleton-shimmer h-24 rounded-2xl border border-[#DBD6D0]" />
        <div className="skeleton-shimmer h-24 rounded-2xl border border-[#DBD6D0]" />
        <div className="skeleton-shimmer h-24 rounded-2xl border border-[#DBD6D0]" />
      </div>
    </div>
  );
}
