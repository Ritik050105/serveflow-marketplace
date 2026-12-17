'use client';

import type { BookingStatus, ProviderStatus } from '@/lib/types';

const BOOKING_META: Record<
  BookingStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    badge: 'bg-amber-50/80 text-amber-800 border-amber-200/80',
    dot: 'bg-amber-500',
  },
  ACCEPTED: {
    label: 'Accepted',
    badge: 'bg-sky-50/80 text-sky-800 border-sky-200/80',
    dot: 'bg-sky-500',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badge: 'bg-teal-50/80 text-teal-800 border-teal-200/80',
    dot: 'bg-teal-600',
  },
  COMPLETED: {
    label: 'Completed',
    badge: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80',
    dot: 'bg-emerald-600',
  },
  CANCELLED: {
    label: 'Cancelled',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
};

const PROVIDER_META: Record<
  ProviderStatus,
  { label: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending Review',
    badge: 'bg-amber-50/80 text-amber-800 border-amber-200/80',
    dot: 'bg-amber-500',
  },
  APPROVED: {
    label: 'Verified',
    badge: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80',
    dot: 'bg-emerald-600',
  },
  SUSPENDED: {
    label: 'Suspended',
    badge: 'bg-rose-50/80 text-rose-700 border-rose-200/80',
    dot: 'bg-rose-500',
  },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const meta = BOOKING_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badge}`}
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
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
