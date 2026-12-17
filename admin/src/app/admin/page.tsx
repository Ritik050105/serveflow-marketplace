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
  { key: 'PENDING', label: 'Pending', color: 'bg-[#E85D04]' },
  { key: 'ACCEPTED', label: 'Accepted', color: 'bg-[#1E4E8C]' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-[#1D3557]' },
  { key: 'COMPLETED', label: 'Completed', color: 'bg-emerald-600' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-[#8C8275]' },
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
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#E85D04] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#C84B00] active:bg-[#A63D00] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF9F5]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Service
          </Link>
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#1D3557] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#1D3557] hover:bg-[#EDF2F9] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF9F5] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-4 py-3 text-xs font-medium text-[#BE123C]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadDashboard}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#FDA4AF] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#BE123C] hover:bg-[#FFE4E6] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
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
              <div key={i} className="skeleton-shimmer h-28 rounded-2xl border border-[#E4DDD0]" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#E4DDD0] lg:col-span-2" />
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#E4DDD0]" />
          </div>
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/customers"
              style={{ animationDelay: '0ms' }}
              className="animate-fade-up group rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)] transition hover:-translate-y-0.5 hover:border-[#1D3557]/40 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#44403C]">
                <span>Registered Users</span>
                <Users className="h-4 w-4 text-[#78716C] transition group-hover:text-[#1D3557]" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                {metrics.totalUsers}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                {metrics.totalCustomers} customers · {metrics.totalProviders} providers
              </p>
            </Link>

            <Link
              href="/providers"
              style={{ animationDelay: '50ms' }}
              className="animate-fade-up group rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)] transition hover:-translate-y-0.5 hover:border-[#1D3557]/40 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#44403C]">
                <span>Verified Providers</span>
                <UserCheck className="h-4 w-4 text-[#1E4E8C]" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                {metrics.activeProviders}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                {metrics.pendingProviders} awaiting review · {metrics.suspendedProviders} suspended
              </p>
            </Link>

            <Link
              href="/bookings"
              style={{ animationDelay: '100ms' }}
              className="animate-fade-up group rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)] transition hover:-translate-y-0.5 hover:border-[#1D3557]/40 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#44403C]">
                <span>Total Bookings</span>
                <CalendarClock className="h-4 w-4 text-[#78716C] transition group-hover:text-[#1D3557]" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                {metrics.totalBookings}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                {metrics.activeServices} of {metrics.totalServices} services active
              </p>
            </Link>

            <Link
              href="/bookings?status=COMPLETED"
              style={{ animationDelay: '150ms' }}
              className="animate-fade-up group rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)] transition hover:-translate-y-0.5 hover:border-[#1D3557]/40 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#44403C]">
                <span>Completed Volume</span>
                <DollarSign className="h-4 w-4 text-emerald-700" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                ${metrics.completedRevenue.toFixed(0)}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                Across {metrics.bookingsByStatus.COMPLETED} completed jobs
              </p>
            </Link>
          </div>

          {/* Pipeline & Operations Queue */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div className="animate-fade-up rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1C1917]">Booking Pipeline</h2>
                    <p className="text-xs text-[#78716C]">Live breakdown across fulfillment stages</p>
                  </div>
                  <Link
                    href="/bookings"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4E8C] hover:text-[#1D3557]"
                  >
                    Open queue <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {metrics.totalBookings > 0 && (
                  <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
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
                        className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/70 p-3 transition hover:border-[#1D3557]/40 hover:bg-[#EDF2F9]"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-[#44403C]">
                          <span className={`h-2 w-2 rounded-full ${color}`} />
                          {label}
                        </div>
                        <p className="mt-1.5 text-lg font-bold text-[#1C1917] tabular-nums">
                          {count}
                        </p>
                      </Link>
                    );
                  })}
                </div>

                {/* Category Demand */}
                {metrics.categoryStats && metrics.categoryStats.length > 0 && (
                  <div className="mt-6 border-t border-[#E4DDD0] pt-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                        Demand by Category
                      </h3>
                      <Link
                        href="/services"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4E8C] hover:text-[#1D3557]"
                      >
                        <Layers className="h-3 w-3" /> Manage catalog
                      </Link>
                    </div>
                    <div className="space-y-2.5">
                      {metrics.categoryStats.map((cat, idx) => {
                        const widthPct = Math.max(8, Math.round((cat.bookings / maxCategoryBookings) * 100));
                        const isTopDemand = idx === 0 && cat.bookings === maxCategoryBookings;
                        return (
                          <div key={cat.category} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#1C1917]">{cat.category}</span>
                              <span className="text-[#44403C] tabular-nums">
                                {cat.bookings} bookings · ${cat.revenue.toFixed(0)} completed
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isTopDemand ? 'bg-[#E85D04]' : 'bg-[#1D3557]'
                                }`}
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
              <div className="animate-fade-up rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#1D3557]" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#1C1917]">Top Rated Providers</h2>
                      <p className="text-xs text-[#78716C]">Highest-rated verified service pros</p>
                    </div>
                  </div>
                  <Link
                    href="/providers?status=APPROVED"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4E8C] hover:text-[#1D3557]"
                  >
                    All pros <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {topProviders.length === 0 ? (
                  <p className="py-4 text-xs text-[#78716C]">
                    No verified providers with completed ratings yet.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {topProviders.map((pro) => (
                      <Link
                        key={pro.id}
                        href="/providers?status=APPROVED"
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/60 p-3 transition hover:border-[#1D3557]/40 hover:bg-[#EDF2F9]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#1D3557]/20 bg-[#EDF2F9] text-xs font-semibold text-[#1D3557]">
                            {initialsOf(pro.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#1C1917]">
                              {pro.name}
                            </p>
                            <p className="truncate text-[11px] text-[#44403C]">
                              {pro.specialty ?? 'General Services'} · {pro.completedJobs} completed
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E4DDD0] bg-[#FBF9F5] px-2 py-0.5 text-xs font-semibold text-[#B45309] tabular-nums">
                          <Star className="h-3 w-3 fill-[#B45309] text-[#B45309]" />
                          {pro.avgRating !== null ? pro.avgRating : '—'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Fulfillment & Revenue Analytics Chart Card */}
              <div className="material-card rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1C1917]">
                      Fulfillment &amp; Completion Analytics
                    </h2>
                    <p className="text-xs text-[#78716C]">
                      Live completion rate, active pipeline share &amp; average ticket value
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#BBD0EA] bg-[#EDF2F9] px-2.5 py-1 text-xs font-bold text-[#1D3557] tabular-nums">
                    {metrics.totalBookings > 0
                      ? `${Math.round(((metrics.bookingsByStatus.COMPLETED ?? 0) / metrics.totalBookings) * 100)}%`
                      : '0%'}{' '}
                    Completion
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Avg Completed Ticket</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      $
                      {(metrics.bookingsByStatus.COMPLETED ?? 0) > 0
                        ? Math.round(metrics.completedRevenue / (metrics.bookingsByStatus.COMPLETED ?? 1))
                        : 0}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div className="h-full w-3/4 rounded-full bg-[#1D3557]" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Active In-Flight Jobs</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      {(metrics.bookingsByStatus.ACCEPTED ?? 0) +
                        (metrics.bookingsByStatus.IN_PROGRESS ?? 0)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div
                        className="h-full rounded-full bg-[#E85D04]"
                        style={{
                          width: `${
                            metrics.totalBookings > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (((metrics.bookingsByStatus.ACCEPTED ?? 0) +
                                      (metrics.bookingsByStatus.IN_PROGRESS ?? 0)) /
                                      metrics.totalBookings) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Catalog Utilization</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      {metrics.activeServices}/{metrics.totalServices} Active
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div
                        className="h-full rounded-full bg-[#0D9488]"
                        style={{
                          width: `${
                            metrics.totalServices > 0
                              ? Math.round((metrics.activeServices / metrics.totalServices) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {/* Operations Queue */}
              <div className="animate-fade-up rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <h2 className="text-sm font-semibold text-[#1C1917]">Action Required</h2>
                <p className="text-xs text-[#78716C]">Items awaiting operator review</p>

                <div className="mt-3 divide-y divide-[#E4DDD0]">
                  <Link
                    href="/providers?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#EAE3D5]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917]">Provider applications</p>
                      <p className="text-[11px] text-[#78716C]">Verify & activate accounts</p>
                    </div>
                    <span className="rounded-md border border-[#E85D04]/25 bg-[#FFF1EC] px-2 py-0.5 text-xs font-semibold text-[#E85D04] tabular-nums">
                      {metrics.pendingProviders}
                    </span>
                  </Link>

                  <Link
                    href="/bookings?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#EAE3D5]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917]">Unassigned requests</p>
                      <p className="text-[11px] text-[#78716C]">Pending pro dispatch</p>
                    </div>
                    <span className="rounded-md border border-[#E4DDD0] bg-[#F3EFE6] px-2 py-0.5 text-xs font-semibold text-[#1C1917] tabular-nums">
                      {metrics.bookingsByStatus.PENDING}
                    </span>
                  </Link>

                  <Link
                    href="/services"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#EAE3D5]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917]">Published services</p>
                      <p className="text-[11px] text-[#78716C]">Pricing & availability</p>
                    </div>
                    <span className="rounded-md border border-[#075985]/20 bg-[#E0F2FE] px-2 py-0.5 text-xs font-semibold text-[#075985] tabular-nums">
                      {metrics.activeServices}
                    </span>
                  </Link>
                </div>
              </div>

              {/* Recent Reviews */}
              <div className="animate-fade-up rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <h2 className="text-sm font-semibold text-[#1C1917]">Recent Reviews</h2>
                <p className="text-xs text-[#78716C]">Post-completion customer ratings</p>
                {!metrics.recentReviews || metrics.recentReviews.length === 0 ? (
                  <p className="mt-4 text-xs text-[#78716C]">No reviews submitted yet.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {metrics.recentReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/60 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1C1917]">
                            {rev.customer.name}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#B45309] tabular-nums">
                            <Star className="h-3 w-3 fill-[#B45309] text-[#B45309]" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#44403C]">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                        <p className="mt-1.5 text-[11px] text-[#78716C]">
                          {rev.booking.service.name}
                          {rev.booking.provider ? ` · Pro: ${rev.booking.provider.name}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fulfillment & Revenue Analytics Chart Card */}
              <div className="material-card rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1C1917]">
                      Fulfillment &amp; Completion Analytics
                    </h2>
                    <p className="text-xs text-[#78716C]">
                      Live completion rate, active pipeline share &amp; average ticket value
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#BBD0EA] bg-[#EDF2F9] px-2.5 py-1 text-xs font-bold text-[#1D3557] tabular-nums">
                    {metrics.totalBookings > 0
                      ? `${Math.round(((metrics.bookingsByStatus.COMPLETED ?? 0) / metrics.totalBookings) * 100)}%`
                      : '0%'}{' '}
                    Completion
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Avg Completed Ticket</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      $
                      {(metrics.bookingsByStatus.COMPLETED ?? 0) > 0
                        ? Math.round(metrics.completedRevenue / (metrics.bookingsByStatus.COMPLETED ?? 1))
                        : 0}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div className="h-full w-3/4 rounded-full bg-[#1D3557]" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Active In-Flight Jobs</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      {(metrics.bookingsByStatus.ACCEPTED ?? 0) +
                        (metrics.bookingsByStatus.IN_PROGRESS ?? 0)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div
                        className="h-full rounded-full bg-[#E85D04]"
                        style={{
                          width: `${
                            metrics.totalBookings > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (((metrics.bookingsByStatus.ACCEPTED ?? 0) +
                                      (metrics.bookingsByStatus.IN_PROGRESS ?? 0)) /
                                      metrics.totalBookings) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EFE6]/65 p-3.5">
                    <p className="text-[11px] font-medium text-[#78716C]">Catalog Utilization</p>
                    <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                      {metrics.activeServices}/{metrics.totalServices} Active
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div
                        className="h-full rounded-full bg-[#0D9488]"
                        style={{
                          width: `${
                            metrics.totalServices > 0
                              ? Math.round((metrics.activeServices / metrics.totalServices) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Bookings Table */}
          <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
            <div className="flex items-center justify-between border-b border-[#E4DDD0] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#1C1917]">Recent Activity</h2>
              <Link
                href="/bookings"
                className="text-xs font-semibold text-[#1E4E8C] hover:text-[#1D3557]"
              >
                View all bookings →
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#78716C]">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E4DDD0] bg-[#F3EFE6] text-[11px] font-semibold uppercase tracking-wider text-[#44403C]">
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
                  <tbody className="divide-y divide-[#E4DDD0]">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="transition-colors hover:bg-[#EAE3D5]">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#1C1917]">{b.service.name}</p>
                          <p className="text-[11px] text-[#78716C]">{b.service.category}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#1D3557]/20 bg-[#EDF2F9] text-[10px] font-semibold text-[#1D3557]">
                              {initialsOf(b.customer.name)}
                            </span>
                            <span className="text-[#44403C]">{b.customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-[#44403C] tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-5 py-3 text-[#44403C]">
                          {b.provider ? (
                            b.provider.name
                          ) : (
                            <span className="text-[#78716C]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-semibold text-[#1C1917] tabular-nums">
                          ${b.totalPrice}
                        </td>
                        <td className="px-5 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/bookings?status=${b.status}`}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#1D3557] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#1D3557] hover:bg-[#EDF2F9] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1D3557]"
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
