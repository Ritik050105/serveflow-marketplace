'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { BookingStatus, TicketPriority } from '@/lib/types';

interface SlaBadgeProps {
  slaPriority?: TicketPriority;
  slaDueAt?: string | null;
  resolvedAt?: string | null;
  status: BookingStatus;
}

function formatRemaining(ms: number): string {
  const absMins = Math.floor(Math.abs(ms) / 60_000);
  const h = Math.floor(absMins / 60);
  const m = absMins % 60;
  if (h > 0) return `${h}h ₹${m}m`;
  return `${Math.max(1, m)}m`;
}

export function SlaBadge({
  slaPriority = 'STANDARD',
  slaDueAt,
  resolvedAt,
  status,
}: SlaBadgeProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (status === 'COMPLETED' || status === 'CANCELLED' || !slaDueAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [slaDueAt, status]);

  const priorityLabel =
    slaPriority === 'EMERGENCY' ? '2h SLA' : slaPriority === 'URGENT' ? '6h SLA' : '24h SLA';

  if (!slaDueAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#DBD6D0] bg-[#EFECE9] px-2 py-0.5 text-[10px] font-semibold text-[#473F47]">
        <Clock className="h-3 w-3" />
        {priorityLabel}
      </span>
    );
  }

  const dueMs = new Date(slaDueAt).getTime();

  if (status === 'COMPLETED' || status === 'CANCELLED') {
    const closedMs = resolvedAt ? new Date(resolvedAt).getTime() : nowMs;
    const onTime = closedMs <= dueMs;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ₹${
          onTime
            ? 'border-[#B5DBD0] bg-[#E9F5F1] text-[#0F5C48]'
            : 'border-[#F5C2CD] bg-[#FFF0F3] text-[#C2183A]'
        }`}
      >
        <CheckCircle2 className="h-3 w-3" />
        {status === 'CANCELLED' ? 'Closed' : onTime ? 'Resolved in SLA' : 'Resolved Late'}
      </span>
    );
  }

  const remainingMs = dueMs - nowMs;
  if (remainingMs < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#F5C2CD] bg-[#FFF0F3] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#C2183A]">
        <AlertTriangle className="h-3 w-3" />
        Overdue · -{formatRemaining(remainingMs)}
      </span>
    );
  }

  const atRisk = remainingMs < 2 * 60 * 60 * 1000;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-semibold ₹${
        atRisk
          ? 'border-[#EAD09C] bg-[#FEF6E6] text-[#854D0E]'
          : 'border-[#BFCBFF] bg-[#ECEFFF] text-[#1834D9]'
      }`}
    >
      <Clock className="h-3 w-3" />
      {priorityLabel} · {formatRemaining(remainingMs)} left
    </span>
  );
}
