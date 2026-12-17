'use client';

import React from 'react';
import { Award, CheckCircle2, Clock, DollarSign, Star } from 'lucide-react';
import type { BookingItem } from '@/lib/types';

interface ProviderAnalyticsCardsProps {
  incoming: BookingItem[];
  assigned: BookingItem[];
  slots?: string[];
}

const DEFAULT_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
];

export function ProviderAnalyticsCards({
  incoming,
  assigned,
  slots = DEFAULT_SLOTS,
}: ProviderAnalyticsCardsProps) {
  const completed = assigned.filter((b) => b.status === 'COMPLETED');
  const active = assigned.filter(
    (b) => b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS',
  );

  const earnedTotal = completed.reduce((s, b) => s + b.totalPrice, 0);
  const scheduledPipeline = active.reduce((s, b) => s + b.totalPrice, 0);
  const openPoolTotal = incoming.reduce((s, b) => s + b.totalPrice, 0);
  const grandTotal = earnedTotal + scheduledPipeline + openPoolTotal;

  const reviews = assigned
    .map((b) => b.review?.rating)
    .filter((r): r is number => typeof r === 'number');
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((a, b) => a + b, 0) / reviews.length).toFixed(1)
      : '—';

  const nonCancelledCount = assigned.filter((b) => b.status !== 'CANCELLED').length;
  const completionPct =
    nonCancelledCount > 0 ? Math.round((completed.length / nonCancelledCount) * 100) : 0;

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (completionPct / 100) * circumference;

  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-12">
      {/* Left 7 Cols: Earnings Pipeline & 5-Slot Daily Capacity */}
      <div className="bento-card rounded-2xl p-5 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#1C1A17]">
              Earnings &amp; Pipeline Velocity
            </h2>
            <p className="text-xs text-[#665F56]">
              Completed payouts, scheduled backlog, and open dispatch pool
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#B8CCC1] bg-[#E9F0EC] px-2.5 py-1 text-xs font-bold text-[#A82F15] tabular-nums">
            <DollarSign className="h-3.5 w-3.5" />
            ${earnedTotal} Earned
          </span>
        </div>

        {/* Stacked SVG Pipeline Bar */}
        <div className="tactile-well rounded-xl p-3">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#DDD6CA]">
            {grandTotal > 0 ? (
              <>
                <div
                  className="h-full bg-[#C23B1D] transition-all duration-500"
                  style={{ width: `${(earnedTotal / grandTotal) * 100}%` }}
                  title={`Earned: $${earnedTotal}`}
                />
                <div
                  className="h-full bg-[#173328] transition-all duration-500"
                  style={{ width: `${(scheduledPipeline / grandTotal) * 100}%` }}
                  title={`Scheduled: $${scheduledPipeline}`}
                />
                <div
                  className="h-full bg-[#B5780C] transition-all duration-500"
                  style={{ width: `${(openPoolTotal / grandTotal) * 100}%` }}
                  title={`Open Pool: $${openPoolTotal}`}
                />
              </>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg bg-white px-2.5 py-2 shadow-2xs">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#665F56]">
                <span className="h-2 w-2 rounded-full bg-[#C23B1D]" />
                Earned
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#1C1A17] tabular-nums">
                ${earnedTotal}
              </p>
            </div>
            <div className="rounded-lg bg-white px-2.5 py-2 shadow-2xs">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#665F56]">
                <span className="h-2 w-2 rounded-full bg-[#173328]" />
                Scheduled
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#1C1A17] tabular-nums">
                ${scheduledPipeline}
              </p>
            </div>
            <div className="rounded-lg bg-white px-2.5 py-2 shadow-2xs">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#665F56]">
                <span className="h-2 w-2 rounded-full bg-[#B5780C]" />
                Open Pool
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#1C1A17] tabular-nums">
                ${openPoolTotal}
              </p>
            </div>
          </div>
        </div>

        {/* Daily 5-Slot Capacity Matrix */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#4A453E]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#C23B1D]" />
              Standard Arrival Windows Load
            </span>
            <span className="text-[#665F56]">{active.length} active slot(s)</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {slots.map((slot) => {
              const slotActive = active.filter((b) => b.timeSlot === slot).length;
              const slotIncoming = incoming.filter((b) => b.timeSlot === slot).length;
              return (
                <div
                  key={slot}
                  className={`rounded-xl border p-2 text-center text-[10px] transition ${
                    slotActive > 0
                      ? 'border-[#B8CCC1] bg-[#E9F0EC] text-[#173328]'
                      : slotIncoming > 0
                        ? 'border-[#E8D3A1] bg-[#FBF3E0]/70 text-[#8C5A08]'
                        : 'border-[#DDD6CA] bg-[#FAF8F4] text-[#665F56]'
                  }`}
                >
                  <p className="font-bold tabular-nums">{slot.split('-')[0]}</p>
                  <p className="mt-0.5 font-medium">
                    {slotActive > 0
                      ? `${slotActive} Booked`
                      : slotIncoming > 0
                        ? `${slotIncoming} Open`
                        : 'Free'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 5 Cols: Fulfillment SLA Radial Ring & Rating Card */}
      <div className="bento-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#1C1A17]">
              Quality &amp; Completion SLA
            </h2>
            <p className="text-xs text-[#665F56]">Verified customer scores &amp; finish rate</p>
          </div>
          <Award className="h-4 w-4 text-[#173328]" />
        </div>

        <div className="my-4 flex items-center gap-5">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" role="img" aria-label="Completion rate ring">
              <circle cx="48" cy="48" r={radius} fill="none" stroke="#F1EDE5" strokeWidth="10" />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#C23B1D"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${strokeDash} ${circumference}`}
                style={{ transition: 'stroke-dasharray 0.5s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-base font-extrabold text-[#1C1A17] tabular-nums">
                {completionPct}%
              </span>
              <span className="text-[9px] font-semibold uppercase text-[#665F56]">Done</span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-[#DDD6CA] bg-[#F1EDE5]/65 px-3 py-2">
              <span className="flex items-center gap-1.5 font-medium text-[#4A453E]">
                <Star className="h-3.5 w-3.5 fill-[#B5780C] text-[#8C5A08]" />
                Avg Rating
              </span>
              <span className="font-bold text-[#1C1A17] tabular-nums">
                {avgRating} ({reviews.length})
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#DDD6CA] bg-[#F1EDE5]/65 px-3 py-2">
              <span className="flex items-center gap-1.5 font-medium text-[#4A453E]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#C23B1D]" />
                Completed
              </span>
              <span className="font-bold text-[#1C1A17] tabular-nums">
                {completed.length} / {nonCancelledCount}
              </span>
            </div>
          </div>
        </div>

        <p className="rounded-xl border border-[#B8CCC1] bg-[#E9F0EC]/80 px-3 py-2 text-[11px] font-medium text-[#173328]">
          Top-rated specialists appear first on customer category recommendations.
        </p>
      </div>
    </div>
  );
}
