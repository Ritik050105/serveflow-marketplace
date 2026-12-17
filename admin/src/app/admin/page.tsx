'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CalendarClock,
  DollarSign,
  Eye,
  Layers,
  Plus,
  RefreshCw,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type {
  AdminMetrics,
  BookingItem,
  BookingStatus,
  ProviderSummary,
  TopProviderItem,
} from '@/lib/types';

const STATUS_META: Array<{ key: BookingStatus; label: string; color: string }> = [
  { key: 'PENDING', label: 'Pending', color: 'bg-amber-500' },
  { key: 'ACCEPTED', label: 'Accepted', color: 'bg-sky-500' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-teal-600' },
  { key: 'COMPLETED', label: 'Completed', color: 'bg-emerald-600' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-slate-400' },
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
  const [fallbackProviders, setFallbackProviders] = useState<TopProviderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [metricsRes, bookingsRes, providersRes] = await Promise.all([
        apiRequest<{ metrics: AdminMetrics }>('/admin/metrics'),
        apiRequest<{ bookings: BookingItem[] }>('/admin/bookings'),
        apiRequest<{ providers: ProviderSummary[] }>('/admin/providers').catch(() => ({
          providers: [] as ProviderSummary[],
        })),
      ]);
      setMetrics(metricsRes.metrics);
      setRecentBookings(bookingsRes.bookings.slice(0, 6));

      if (!metricsRes.metrics.topProviders || metricsRes.metrics.topProviders.length === 0) {
        const sortedTop = providersRes.providers
          .filter((p) => p.providerStatus === 'APPROVED')
          .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.completedJobs - a.completedJobs)
          .slice(0, 4)
          .map((p) => ({
            id: p.id,
            name: p.name,
            specialty: p.specialty,
            completedJobs: p.completedJobs,
            totalJobs: p.totalJobs,
            avgRating: p.avgRating,
          }));
        setFallbackProviders(sortedTop);
      } else {
        setFallbackProviders([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const maxCategoryBookings = Math.max(
    1,
    ...(metrics?.categoryStats?.map((c) => c.bookings) ?? [1]),
  );

  const topProviders =
    metrics?.topProviders && metrics.topProviders.length > 0
      ? metrics.topProviders
      : fallbackProviders;

  return (
    <AdminShell
      title="Overview"
      subtitle="Marketplace demand, provider capacity, and live fulfillment metrics"
      actions={
        <>
          <Link
            href="/services?new=1"
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-teal-400" />
            New Service
          </Link>
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadDashboard}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {loading && !metrics ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton-shimmer h-28 rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="skeleton-shimmer h-64 rounded-2xl border border-slate-200 lg:col-span-2" />
            <div className="skeleton-shimmer h-64 rounded-2xl border border-slate-200" />
          </div>
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/customers"
              style={{ animationDelay: '0ms' }}
              className="material-card material-card-hover animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Registered Users</span>
                <Users className="h-4 w-4 text-slate-400 transition group-hover:text-slate-900" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {metrics.totalUsers}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.totalCustomers} customers · {metrics.totalProviders} providers
              </p>
            </Link>

            <Link
              href="/providers"
              style={{ animationDelay: '50ms' }}
              className="material-card material-card-hover animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Verified Providers</span>
                <UserCheck className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {metrics.activeProviders}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.pendingProviders} awaiting review · {metrics.suspendedProviders} suspended
              </p>
            </Link>

            <Link
              href="/bookings"
              style={{ animationDelay: '100ms' }}
              className="material-card material-card-hover animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Bookings</span>
                <CalendarClock className="h-4 w-4 text-slate-400 transition group-hover:text-slate-900" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {metrics.totalBookings}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.activeServices} of {metrics.totalServices} services active
              </p>
            </Link>

            <Link
              href="/bookings?status=COMPLETED"
              style={{ animationDelay: '150ms' }}
              className="material-card material-card-hover animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Completed Volume</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                ${metrics.completedRevenue.toFixed(0)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {metrics.bookingsByStatus.COMPLETED} completed jobs
              </p>
            </Link>
          </div>

          {/* Pipeline & Operations Queue */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div className="material-card animate-fade-up rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Booking Pipeline</h2>
                    <p className="text-xs text-slate-500">Live breakdown across fulfillment stages</p>
                  </div>
                  <Link
                    href="/bookings"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                  >
                    Open queue <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {metrics.totalBookings > 0 && (
                  <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    {STATUS_META.map(({ key, color }) => {
                      const count = metrics.bookingsByStatus[key] ?? 0;
                      const pct = (count / metrics.totalBookings) * 100;
                      if (pct <= 0) return null;
                      return (
                        <div
                          key={key}
                          className={`${color} h-full transition-all duration-500`}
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
                      <Link
                        key={key}
                        href={`/bookings?status=${key}`}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-slate-300 hover:bg-slate-100/70"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span className={`h-2 w-2 rounded-full ${color}`} />
                          {label}
                        </div>
                        <p className="mt-1.5 text-lg font-bold text-slate-900 tabular-nums">
                          {count}
                        </p>
                      </Link>
                    );
                  })}
                </div>

                {/* Category Demand */}
                {metrics.categoryStats && metrics.categoryStats.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Demand by Category
                      </h3>
                      <Link
                        href="/services"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                      >
                        <Layers className="h-3 w-3" /> Manage catalog
                      </Link>
                    </div>
                    <div className="space-y-2.5">
                      {metrics.categoryStats.map((cat) => {
                        const widthPct = Math.max(8, Math.round((cat.bookings / maxCategoryBookings) * 100));
                        return (
                          <div key={cat.category} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-800">{cat.category}</span>
                              <span className="text-slate-500 tabular-nums">
                                {cat.bookings} bookings · ${cat.revenue.toFixed(0)} completed
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-teal-600 transition-all duration-500"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Top Rated Providers Panel */}
              <div className="material-card animate-fade-up rounded-2xl p-5">
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-teal-600" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">Top Rated Providers</h2>
                      <p className="text-xs text-slate-500">Highest-rated verified service pros</p>
                    </div>
                  </div>
                  <Link
                    href="/providers?status=APPROVED"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                  >
                    All pros <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {topProviders.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">
                    No verified providers with completed ratings yet.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {topProviders.map((pro) => (
                      <Link
                        key={pro.id}
                        href="/providers?status=APPROVED"
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-teal-300 hover:bg-teal-50/30"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-xs font-semibold text-teal-800">
                            {initialsOf(pro.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {pro.name}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {pro.specialty ?? 'General Services'} · {pro.completedJobs} completed
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {pro.avgRating !== null ? pro.avgRating : '—'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-5">
              {/* Operations Queue */}
              <div className="material-card animate-fade-up rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-slate-900">Action Required</h2>
                <p className="text-xs text-slate-500">Items awaiting operator review</p>

                <div className="mt-3 divide-y divide-slate-100">
                  <Link
                    href="/providers?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1 py-3 transition hover:bg-slate-50/80"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">Provider applications</p>
                      <p className="text-[11px] text-slate-500">Verify & activate accounts</p>
                    </div>
                    <span className="rounded-md border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                      {metrics.pendingProviders}
                    </span>
                  </Link>

                  <Link
                    href="/bookings?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1 py-3 transition hover:bg-slate-50/80"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">Unassigned requests</p>
                      <p className="text-[11px] text-slate-500">Pending pro dispatch</p>
                    </div>
                    <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800 tabular-nums">
                      {metrics.bookingsByStatus.PENDING}
                    </span>
                  </Link>

                  <Link
                    href="/services"
                    className="flex items-center justify-between rounded-lg px-1 py-3 transition hover:bg-slate-50/80"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">Published services</p>
                      <p className="text-[11px] text-slate-500">Pricing & availability</p>
                    </div>
                    <span className="rounded-md border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 tabular-nums">
                      {metrics.activeServices}
                    </span>
                  </Link>
                </div>
              </div>

              {/* Recent Reviews */}
              <div className="material-card animate-fade-up rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-slate-900">Recent Reviews</h2>
                <p className="text-xs text-slate-500">Post-completion customer ratings</p>
                {!metrics.recentReviews || metrics.recentReviews.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">No reviews submitted yet.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {metrics.recentReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900">
                            {rev.customer.name}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700 tabular-nums">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          {rev.booking.service.name}
                          {rev.booking.provider ? ` · Pro: ${rev.booking.provider.name}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Bookings Table */}
          <div className="material-card animate-fade-up overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
              <Link
                href="/bookings"
                className="text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                View all bookings →
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">Service</th>
                      <th className="px-5 py-2.5">Customer</th>
                      <th className="px-5 py-2.5">Schedule</th>
                      <th className="px-5 py-2.5">Provider</th>
                      <th className="px-5 py-2.5">Price</th>
                      <th className="px-5 py-2.5">Status</th>
                      <th className="px-5 py-2.5 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="transition-colors hover:bg-slate-50/80">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{b.service.name}</p>
                          <p className="text-[11px] text-slate-500">{b.service.category}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-700">
                              {initialsOf(b.customer.name)}
                            </span>
                            <span className="text-slate-700">{b.customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-600 tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {b.provider ? (
                            b.provider.name
                          ) : (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-900 tabular-nums">
                          ${b.totalPrice}
                        </td>
                        <td className="px-5 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/bookings?status=${b.status}`}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700"
                          >
                            <Eye className="h-3 w-3" />
                            Inspect
                          </Link>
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
