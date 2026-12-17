'use client';

import type { BookingStatus, ProviderStatus } from '@/lib/types';

const BOOKING_META: Record<
  BookingStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    badge: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#D97706]',
  },
  ACCEPTED: {
    label: 'Accepted',
    badge: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    dot: 'bg-[#0284C7]',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badge: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
    dot: 'bg-[#7C3AED]',
  },
  COMPLETED: {
    label: 'Completed',
    badge: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    dot: 'bg-[#16A34A]',
  },
  CANCELLED: {
    label: 'Cancelled',
    badge: 'bg-[#E6E1D9] text-[#4A443D] border-[#C7C0B5]',
    dot: 'bg-[#78716C]',
  },
};

const PROVIDER_META: Record<
  ProviderStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending Review',
    badge: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#D97706]',
  },
  APPROVED: {
    label: 'Verified',
    badge: 'bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]',
    dot: 'bg-[#0D9488]',
  },
  SUSPENDED: {
    label: 'Suspended',
    badge: 'bg-[#FFF1F2] text-[#BE123C] border-[#FDA4AF]',
    dot: 'bg-[#E11D48]',
  },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const meta = BOOKING_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function ProviderStatusBadge({ status }: { status: ProviderStatus }) {
  const meta = PROVIDER_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
