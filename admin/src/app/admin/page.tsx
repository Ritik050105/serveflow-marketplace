'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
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
import { ChartCard } from '@/components/charts/ChartCard';
import { DonutRingChart } from '@/components/charts/DonutRingChart';
import { RevenueVelocityChart } from '@/components/charts/RevenueVelocityChart';
import { SparklineSvg } from '@/components/charts/SparklineSvg';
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
  { key: 'PENDING', label: 'Pending', color: 'bg-[#D97706]' },
  { key: 'ACCEPTED', label: 'Accepted', color: 'bg-[#2563EB]' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-[#1B1F4B]' },
  { key: 'COMPLETED', label: 'Completed', color: 'bg-[#087F72]' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-[#7A869A]' },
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
  const [allBookings, setAllBookings] = useState<BookingItem[]>([]);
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
      setAllBookings(bookingsRes.bookings);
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

  const velocitySeries = useMemo(() => {
    const grouped = new Map<string, { bookings: number; revenue: number }>();
    for (const b of allBookings) {
      const cur = grouped.get(b.scheduledDate) ?? { bookings: 0, revenue: 0 };
      cur.bookings += 1;
      cur.revenue += b.totalPrice;
      grouped.set(b.scheduledDate, cur);
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([date, vals]) => ({
        label: date.slice(5),
        fullLabel: date,
        bookings: vals.bookings,
        revenue: vals.revenue,
      }));
  }, [allBookings]);

  const categoryDonutSegments = useMemo(() => {
    if (!metrics?.categoryStats) return [];
    const palette = ['#087F72', '#1B1F4B', '#2563EB', '#F59E0B', '#7C3AED'];
    return metrics.categoryStats.map((c, idx) => ({
      key: c.category,
      label: c.category,
      value: c.bookings,
      sublabel: `$${c.revenue}`,
      color: palette[idx % palette.length],
    }));
  }, [metrics]);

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
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#087F72] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#06675D] active:bg-[#05524A] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1B1F4B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F7FA]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Service
          </Link>
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#1B1F4B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1B1F4B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F7FA] disabled:cursor-not-allowed disabled:border-[#DCE3EC] disabled:bg-[#EAEFF5] disabled:text-[#475467]"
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
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#FDA4AF] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#BE123C] hover:bg-[#FFE4E6] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1B1F4B]"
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
              <div key={i} className="skeleton-shimmer h-28 rounded-2xl border border-[#DCE3EC]" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#DCE3EC] lg:col-span-2" />
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#DCE3EC]" />
          </div>
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* Bento KPI Cards with Sparklines */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/customers"
              style={{ animationDelay: '0ms' }}
              className="bento-card bento-card-interactive animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#344054]">
                <span>Registered Users</span>
                <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF0FB] text-[#1B1F4B]">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="font-display text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                  {metrics.totalUsers}
                </p>
                <SparklineSvg
                  values={[
                    Math.max(1, metrics.totalCustomers - 1),
                    metrics.totalCustomers,
                    metrics.totalUsers - 1,
                    metrics.totalUsers,
                  ]}
                  color="#1B1F4B"
                  label="User growth"
                />
              </div>
              <p className="tactile-well mt-3 inline-flex rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#475467]">
                {metrics.totalCustomers} customers · {metrics.totalProviders} pros
              </p>
            </Link>

            <Link
              href="/providers"
              style={{ animationDelay: '50ms' }}
              className="bento-card bento-card-interactive animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#344054]">
                <span>Verified Providers</span>
                <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#087F72]">
                  <UserCheck className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="font-display text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                  {metrics.activeProviders}
                </p>
                <SparklineSvg
                  values={[
                    Math.max(1, metrics.activeProviders - 1),
                    metrics.activeProviders,
                    metrics.activeProviders + metrics.pendingProviders,
                  ]}
                  color="#087F72"
                  label="Provider capacity"
                />
              </div>
              <p className="tactile-well mt-3 inline-flex rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#475467]">
                {metrics.pendingProviders} pending · {metrics.suspendedProviders} suspended
              </p>
            </Link>

            <Link
              href="/bookings"
              style={{ animationDelay: '100ms' }}
              className="bento-card bento-card-interactive animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#344054]">
                <span>Total Bookings</span>
                <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF0FB] text-[#2563EB]">
                  <CalendarClock className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="font-display text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                  {metrics.totalBookings}
                </p>
                <SparklineSvg
                  values={
                    velocitySeries.length >= 2
                      ? velocitySeries.map((v) => v.bookings)
                      : [1, Math.max(1, metrics.totalBookings)]
                  }
                  color="#2563EB"
                  label="Booking velocity"
                />
              </div>
              <p className="tactile-well mt-3 inline-flex rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#475467]">
                {metrics.activeServices} of {metrics.totalServices} services live
              </p>
            </Link>

            <Link
              href="/bookings?status=COMPLETED"
              style={{ animationDelay: '150ms' }}
              className="bento-card bento-card-interactive animate-fade-up group rounded-2xl p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#344054]">
                <span>Completed Volume</span>
                <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                  <DollarSign className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-2">
                <p className="font-display text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                  ${metrics.completedRevenue.toFixed(0)}
                </p>
                <SparklineSvg
                  values={
                    velocitySeries.length >= 2
                      ? velocitySeries.map((v) => v.revenue)
                      : [20, Math.max(20, metrics.completedRevenue)]
                  }
                  color="#087F72"
                  label="Completed revenue"
                />
              </div>
              <p className="tactile-well mt-3 inline-flex rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#475467]">
                Across {metrics.bookingsByStatus.COMPLETED} completed jobs
              </p>
            </Link>
          </div>

          {/* Interactive SVG Analytics Charts Row */}
          <div className="grid gap-5 lg:grid-cols-3">
            <ChartCard
              title="Booking Volume & Scheduled Value"
              subtitle="Daily marketplace schedule load and dollar volume"
              badge={`${allBookings.length} Scheduled`}
              className="lg:col-span-2"
            >
              <RevenueVelocityChart data={velocitySeries} />
            </ChartCard>

            <ChartCard
              title="Category Demand Share"
              subtitle="Interactive booking breakdown by trade"
              badge={`$${metrics.completedRevenue.toFixed(0)} Done`}
            >
              <DonutRingChart
                segments={categoryDonutSegments}
                centerValue={`${metrics.totalBookings}`}
                centerLabel="Bookings"
              />
            </ChartCard>
          </div>

          {/* Pipeline & Operations Queue */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div className="animate-fade-up rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#101828]">Booking Pipeline</h2>
                    <p className="text-xs text-[#475467]">Live breakdown across fulfillment stages</p>
                  </div>
                  <Link
                    href="/bookings"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1B1F4B]"
                  >
                    Open queue <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {metrics.totalBookings > 0 && (
                  <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#EAEFF5]">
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
                        className="rounded-xl border border-[#DCE3EC] bg-[#EAEFF5]/70 p-3 transition hover:border-[#1B1F4B]/40 hover:bg-[#EEF0FB]"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-[#344054]">
                          <span className={`h-2 w-2 rounded-full ${color}`} />
                          {label}
                        </div>
                        <p className="mt-1.5 text-lg font-bold text-[#101828] tabular-nums">
                          {count}
                        </p>
                      </Link>
                    );
                  })}
                </div>

                {/* Category Demand */}
                {metrics.categoryStats && metrics.categoryStats.length > 0 && (
                  <div className="mt-6 border-t border-[#DCE3EC] pt-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#344054]">
                        Demand by Category
                      </h3>
                      <Link
                        href="/services"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:text-[#1B1F4B]"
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
                              <span className="font-medium text-[#101828]">{cat.category}</span>
                              <span className="text-[#344054] tabular-nums">
                                {cat.bookings} bookings · ${cat.revenue.toFixed(0)} completed
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEFF5]">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isTopDemand ? 'bg-[#087F72]' : 'bg-[#1B1F4B]'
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
              <div className="animate-fade-up rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#1B1F4B]" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#101828]">Top Rated Providers</h2>
                      <p className="text-xs text-[#475467]">Highest-rated verified service pros</p>
                    </div>
                  </div>
                  <Link
                    href="/providers?status=APPROVED"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1B1F4B]"
                  >
                    All pros <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {topProviders.length === 0 ? (
                  <p className="py-4 text-xs text-[#475467]">
                    No verified providers with completed ratings yet.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {topProviders.map((pro) => (
                      <Link
                        key={pro.id}
                        href="/providers?status=APPROVED"
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-[#EAEFF5]/60 p-3 transition hover:border-[#1B1F4B]/40 hover:bg-[#EEF0FB]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#1B1F4B]/20 bg-[#EEF0FB] text-xs font-semibold text-[#1B1F4B]">
                            {initialsOf(pro.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#101828]">
                              {pro.name}
                            </p>
                            <p className="truncate text-[11px] text-[#344054]">
                              {pro.specialty ?? 'General Services'} · {pro.completedJobs} completed
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] px-2 py-0.5 text-xs font-semibold text-[#B45309] tabular-nums">
                          <Star className="h-3 w-3 fill-[#B45309] text-[#B45309]" />
                          {pro.avgRating !== null ? pro.avgRating : '—'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Fulfillment & Completion SLA */}
              <div className="bento-card rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#101828]">
                      Fulfillment &amp; Completion SLA
                    </h2>
                    <p className="text-xs text-[#475467]">
                      Live completion ratio, active pipeline &amp; average ticket
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#C7CDF0] bg-[#EEF0FB] px-2.5 py-1 text-xs font-bold text-[#1B1F4B] tabular-nums">
                    {metrics.totalBookings > 0
                      ? `${Math.round(((metrics.bookingsByStatus.COMPLETED ?? 0) / metrics.totalBookings) * 100)}%`
                      : '0%'}{' '}
                    Completion
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="tactile-well rounded-xl p-3.5">
                    <p className="text-[11px] font-medium text-[#475467]">Avg Completed Ticket</p>
                    <p className="mt-1 text-xl font-bold text-[#101828] tabular-nums">
                      $
                      {(metrics.bookingsByStatus.COMPLETED ?? 0) > 0
                        ? Math.round(metrics.completedRevenue / (metrics.bookingsByStatus.COMPLETED ?? 1))
                        : 0}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EC]">
                      <div
                        className="h-full rounded-full bg-[#1B1F4B]"
                        style={{
                          width: `${
                            (metrics.bookingsByStatus.COMPLETED ?? 0) > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (metrics.completedRevenue /
                                      (metrics.bookingsByStatus.COMPLETED ?? 1) /
                                      150) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="tactile-well rounded-xl p-3.5">
                    <p className="text-[11px] font-medium text-[#475467]">Active In-Flight Jobs</p>
                    <p className="mt-1 text-xl font-bold text-[#101828] tabular-nums">
                      {(metrics.bookingsByStatus.ACCEPTED ?? 0) +
                        (metrics.bookingsByStatus.IN_PROGRESS ?? 0)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EC]">
                      <div
                        className="h-full rounded-full bg-[#F59E0B]"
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

                  <div className="tactile-well rounded-xl p-3.5">
                    <p className="text-[11px] font-medium text-[#475467]">Catalog Utilization</p>
                    <p className="mt-1 text-xl font-bold text-[#101828] tabular-nums">
                      {metrics.activeServices}/{metrics.totalServices} Active
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EC]">
                      <div
                        className="h-full rounded-full bg-[#087F72]"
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
              <div className="animate-fade-up rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <h2 className="text-sm font-semibold text-[#101828]">Action Required</h2>
                <p className="text-xs text-[#475467]">Items awaiting operator review</p>

                <div className="mt-3 divide-y divide-[#DCE3EC]">
                  <Link
                    href="/providers?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#DFE7F0]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#101828]">Provider applications</p>
                      <p className="text-[11px] text-[#475467]">Verify & activate accounts</p>
                    </div>
                    <span className="rounded-md border border-[#087F72]/25 bg-[#CCFBF1] px-2 py-0.5 text-xs font-semibold text-[#087F72] tabular-nums">
                      {metrics.pendingProviders}
                    </span>
                  </Link>

                  <Link
                    href="/bookings?status=PENDING"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#DFE7F0]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#101828]">Unassigned requests</p>
                      <p className="text-[11px] text-[#475467]">Pending pro dispatch</p>
                    </div>
                    <span className="rounded-md border border-[#DCE3EC] bg-[#EAEFF5] px-2 py-0.5 text-xs font-semibold text-[#101828] tabular-nums">
                      {metrics.bookingsByStatus.PENDING}
                    </span>
                  </Link>

                  <Link
                    href="/services"
                    className="flex items-center justify-between rounded-lg px-1.5 py-3 transition hover:bg-[#DFE7F0]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#101828]">Published services</p>
                      <p className="text-[11px] text-[#475467]">Pricing & availability</p>
                    </div>
                    <span className="rounded-md border border-[#075985]/20 bg-[#E0F2FE] px-2 py-0.5 text-xs font-semibold text-[#075985] tabular-nums">
                      {metrics.activeServices}
                    </span>
                  </Link>
                </div>
              </div>

              {/* Recent Reviews */}
              <div className="animate-fade-up rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
                <h2 className="text-sm font-semibold text-[#101828]">Recent Reviews</h2>
                <p className="text-xs text-[#475467]">Post-completion customer ratings</p>
                {!metrics.recentReviews || metrics.recentReviews.length === 0 ? (
                  <p className="mt-4 text-xs text-[#475467]">No reviews submitted yet.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {metrics.recentReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#DCE3EC] bg-[#EAEFF5]/60 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#101828]">
                            {rev.customer.name}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#B45309] tabular-nums">
                            <Star className="h-3 w-3 fill-[#B45309] text-[#B45309]" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#344054]">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                        <p className="mt-1.5 text-[11px] text-[#475467]">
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
          <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
            <div className="flex items-center justify-between border-b border-[#DCE3EC] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#101828]">Recent Activity</h2>
              <Link
                href="/bookings"
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1B1F4B]"
              >
                View all bookings →
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#475467]">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DCE3EC] bg-[#EAEFF5] text-[11px] font-semibold uppercase tracking-wider text-[#344054]">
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
                  <tbody className="divide-y divide-[#DCE3EC]">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="transition-colors hover:bg-[#DFE7F0]">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#101828]">{b.service.name}</p>
                          <p className="text-[11px] text-[#475467]">{b.service.category}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#1B1F4B]/20 bg-[#EEF0FB] text-[10px] font-semibold text-[#1B1F4B]">
                              {initialsOf(b.customer.name)}
                            </span>
                            <span className="text-[#344054]">{b.customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-[#344054] tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-5 py-3 text-[#344054]">
                          {b.provider ? (
                            b.provider.name
                          ) : (
                            <span className="text-[#475467]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-semibold text-[#101828] tabular-nums">
                          ${b.totalPrice}
                        </td>
                        <td className="px-5 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/bookings?status=${b.status}`}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#1B1F4B] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#1B1F4B]"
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
