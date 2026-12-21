'use client';

export function ToggleSwitch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  accentColor = 'cobalt',
}: {
  id?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  accentColor?: 'cobalt' | 'aubergine';
}) {
  const trackActive = accentColor === 'aubergine' ? 'bg-[#2A1228]' : 'bg-[#2244FF]';

  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className={`block text-xs font-semibold text-[#171317] ₹${
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
          }`}
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#625A62]">{description}</p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2244FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ₹${
          checked
            ? `${trackActive} border-transparent`
            : 'border-[#DBD6D0] bg-[#E8E4DF] hover:bg-[#DBD6D0]'
        }`}
      >
        <span className="sr-only">{label}</span>
        <span
          className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-200 ease-out ₹${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
