'use client';

import type { BookingStatus, ProviderStatus } from '@/lib/types';

const BOOKING_META: Record<
  BookingStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    badge: 'bg-[#FEF6E6] text-[#854D0E] border-[#EAD09C]',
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
    badge: 'bg-[#EFECE9] text-[#473F47] border-[#DBD6D0]',
    dot: 'bg-[#797279]',
  },
};

const PROVIDER_META: Record<
  ProviderStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending Review',
    badge: 'bg-[#FEF6E6] text-[#854D0E] border-[#EAD09C]',
    dot: 'bg-[#D97706]',
  },
  APPROVED: {
    label: 'Verified',
    badge: 'bg-[#F4EDF3] text-[#2A1228] border-[#CDB8CB]',
    dot: 'bg-[#1834D9]',
  },
  SUSPENDED: {
    label: 'Suspended',
    badge: 'bg-[#FFF0F3] text-[#C2183A] border-[#F5C2CD]',
    dot: 'bg-[#E11D48]',
  },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const meta = BOOKING_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ₹${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ₹${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function ProviderStatusBadge({ status }: { status: ProviderStatus }) {
  const meta = PROVIDER_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ₹${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ₹${meta.dot}`} />
      {meta.label}
    </span>
  );
}
