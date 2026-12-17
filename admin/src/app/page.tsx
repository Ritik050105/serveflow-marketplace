'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  DollarSign,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { AdminMetrics, BookingItem, BookingStatus } from '@/lib/types';

const STATUS_ORDER: BookingStatus[] = [
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

const BAR_COLORS: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-500',
  ACCEPTED: 'bg-indigo-500',
  IN_PROGRESS: 'bg-sky-500',
  COMPLETED: 'bg-emerald-500',
  CANCELLED: 'bg-rose-400',
};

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
      title="Platform Overview"
      subtitle="Live marketplace metrics, provider readiness, and booking pipeline"
      actions={
        <button
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !metrics ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total Users</p>
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{metrics.totalUsers}</p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.totalCustomers} customers · {metrics.totalProviders} providers
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Active Providers</p>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                  <UserCheck className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{metrics.activeProviders}</p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.pendingProviders} pending approval · {metrics.suspendedProviders} suspended
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total Bookings</p>
                <div className="rounded-xl bg-sky-50 p-2 text-sky-600">
                  <CalendarCheck className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{metrics.totalBookings}</p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.activeServices} active of {metrics.totalServices} services
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Completed Revenue</p>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">
                ${metrics.completedRevenue.toFixed(0)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {metrics.bookingsByStatus.COMPLETED} completed jobs
              </p>
            </div>
          </div>

          {/* Bookings by Status + Quick Actions */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Bookings by Status</h2>
                <Link
                  href="/bookings"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Manage all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="space-y-3.5">
                {STATUS_ORDER.map((status) => {
                  const count = metrics.bookingsByStatus[status] ?? 0;
                  const pct =
                    metrics.totalBookings > 0
                      ? Math.round((count / metrics.totalBookings) * 100)
                      : 0;
                  return (
                    <div key={status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-700">
                          {status.replace('_', ' ')}
                        </span>
                        <span className="text-slate-500">
                          <strong className="text-slate-900">{count}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${BAR_COLORS[status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Operations Queue</h2>
              <p className="mt-1 text-xs text-slate-500">
                Items that typically need admin attention
              </p>
              <div className="mt-4 space-y-3">
                <Link
                  href="/providers"
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-4 transition hover:bg-amber-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Pending Providers</p>
                    <p className="text-xs text-amber-700">Review & approve applications</p>
                  </div>
                  <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-sm font-bold text-amber-900">
                    {metrics.pendingProviders}
                  </span>
                </Link>

                <Link
                  href="/bookings"
                  className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 transition hover:bg-indigo-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-indigo-900">Pending Bookings</p>
                    <p className="text-xs text-indigo-700">Assign providers or monitor SLA</p>
                  </div>
                  <span className="rounded-full bg-indigo-200 px-2.5 py-0.5 text-sm font-bold text-indigo-900">
                    {metrics.bookingsByStatus.PENDING}
                  </span>
                </Link>

                <Link
                  href="/services"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:bg-slate-100"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Service Catalog</p>
                    <p className="text-xs text-slate-600">Pricing & active availability</p>
                  </div>
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-sm font-bold text-slate-800">
                    {metrics.activeServices}
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
              <Link
                href="/bookings"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View all bookings →
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Service</th>
                      <th className="px-6 py-3 font-semibold">Customer</th>
                      <th className="px-6 py-3 font-semibold">Schedule</th>
                      <th className="px-6 py-3 font-semibold">Provider</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-slate-900">{b.service.name}</p>
                          <p className="text-xs text-slate-500">{b.service.category}</p>
                        </td>
                        <td className="px-6 py-3.5 text-slate-700">{b.customer.name}</td>
                        <td className="px-6 py-3.5 text-slate-600">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">
                          {b.provider ? b.provider.name : <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="px-6 py-3.5">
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
