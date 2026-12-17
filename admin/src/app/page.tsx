'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  DollarSign,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { AdminMetrics, BookingItem, BookingStatus } from '@/lib/types';

const STATUS_META: Array<{ key: BookingStatus; label: string; color: string }> = [
  { key: 'PENDING', label: 'Pending', color: 'bg-amber-500' },
  { key: 'ACCEPTED', label: 'Accepted', color: 'bg-sky-500' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-teal-600' },
  { key: 'COMPLETED', label: 'Completed', color: 'bg-emerald-600' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-zinc-400' },
];

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [recentBookings, setRecentBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [metricsRes, bookingsRes] = await Promise.all([
        apiRequest<{ metrics: AdminMetrics }>('/admin/metrics'),
        apiRequest<{ bookings: BookingItem[] }>('/admin/bookings'),
      ]);
      setMetrics(metricsRes.metrics);
      setRecentBookings(bookingsRes.bookings.slice(0, 6));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <AdminShell
      title="Overview"
      subtitle="Real-time marketplace volume, provider capacity, and fulfillment pipeline"
      actions={
        <button
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-stone-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !metrics ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* KPI strip */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Registered Users</span>
                <Users className="h-4 w-4 text-zinc-400" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                {metrics.totalUsers}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {metrics.totalCustomers} customers · {metrics.totalProviders} providers
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Verified Providers</span>
                <UserCheck className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                {metrics.activeProviders}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {metrics.pendingProviders} awaiting review · {metrics.suspendedProviders} suspended
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Total Bookings</span>
                <CalendarClock className="h-4 w-4 text-zinc-400" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                {metrics.totalBookings}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {metrics.activeServices} of {metrics.totalServices} services active
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Completed Volume</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                ${metrics.completedRevenue.toFixed(0)}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Across {metrics.bookingsByStatus.COMPLETED} completed jobs
              </p>
            </div>
          </div>

          {/* Pipeline & Operations */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-stone-200 bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">Booking Pipeline</h2>
                  <p className="text-xs text-zinc-500">Distribution across lifecycle stages</p>
                </div>
                <Link
                  href="/bookings"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  Open queue <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Segmented proportional bar */}
              {metrics.totalBookings > 0 && (
                <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  {STATUS_META.map(({ key, color }) => {
                    const count = metrics.bookingsByStatus[key] ?? 0;
                    const pct = (count / metrics.totalBookings) * 100;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={key}
                        className={`${color} h-full transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {STATUS_META.map(({ key, label, color }) => {
                  const count = metrics.bookingsByStatus[key] ?? 0;
                  return (
                    <div
                      key={key}
                      className="rounded-lg border border-stone-200/80 bg-[#fafaf9] p-3"
                    >
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <span className={`h-2 w-2 rounded-full ${color}`} />
                        {label}
                      </div>
                      <p className="mt-1.5 text-lg font-semibold text-zinc-900 tabular-nums">
                        {count}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-zinc-900">Action Required</h2>
              <p className="text-xs text-zinc-500">Items awaiting operator review</p>

              <div className="mt-4 divide-y divide-stone-100">
                <Link
                  href="/providers"
                  className="flex items-center justify-between py-3 transition hover:bg-stone-50/60"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">Provider applications</p>
                    <p className="text-[11px] text-zinc-500">Verify credentials & activate</p>
                  </div>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200/80 tabular-nums">
                    {metrics.pendingProviders}
                  </span>
                </Link>

                <Link
                  href="/bookings"
                  className="flex items-center justify-between py-3 transition hover:bg-stone-50/60"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">Unassigned requests</p>
                    <p className="text-[11px] text-zinc-500">Pending provider acceptance</p>
                  </div>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold text-zinc-800 border border-stone-200 tabular-nums">
                    {metrics.bookingsByStatus.PENDING}
                  </span>
                </Link>

                <Link
                  href="/services"
                  className="flex items-center justify-between py-3 transition hover:bg-stone-50/60"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">Published services</p>
                    <p className="text-[11px] text-zinc-500">Manage catalog & pricing</p>
                  </div>
                  <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 border border-teal-200/80 tabular-nums">
                    {metrics.activeServices}
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Recent Bookings Table */}
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-zinc-900">Recent Activity</h2>
              <Link
                href="/bookings"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                View all bookings →
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-[#fafaf9] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="px-5 py-2.5">Service</th>
                      <th className="px-5 py-2.5">Customer</th>
                      <th className="px-5 py-2.5">Schedule</th>
                      <th className="px-5 py-2.5">Provider</th>
                      <th className="px-5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-zinc-900">{b.service.name}</p>
                          <p className="text-[11px] text-zinc-500">{b.service.category}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 text-[10px] font-semibold text-zinc-700">
                              {initialsOf(b.customer.name)}
                            </span>
                            <span className="text-zinc-700">{b.customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-zinc-600 tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-5 py-3 text-zinc-600">
                          {b.provider ? (
                            b.provider.name
                          ) : (
                            <span className="text-zinc-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
