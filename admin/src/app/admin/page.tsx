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
  { key: 'ACCEPTED', label: 'Accepted', color: 'bg-[#1834D9]' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-[#2A1228]' },
  { key: 'COMPLETED', label: 'Completed', color: 'bg-[#2244FF]' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-[#797279]' },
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
      if (b.status === 'CANCELLED') continue;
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
    const palette = [
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
      'var(--chart-5)',
      'var(--chart-6)',
    ];
    return metrics.categoryStats.map((c, idx) => ({
      key: c.category,
      label: c.category,
      value: c.bookings,
      sublabel: `₹${c.revenue}`,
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
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Service
          </Link>
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ₹${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-4 py-3 text-xs font-medium text-[#C2183A]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadDashboard}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#F5C2CD] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#C2183A] hover:bg-[#FAD6DC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228]"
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
              <div key={i} className="skeleton-shimmer h-28 rounded-2xl border border-[#DBD6D0]" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#DBD6D0] lg:col-span-2" />
            <div className="skeleton-shimmer h-64 rounded-2xl border border-[#DBD6D0]" />
          </div>
        </div>
      ) : metrics ? (
        <div className="space-y-6">
          {/* Bento KPI Cards with Sparklines */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/customers"
              style={{ animationDelay: '0ms' }}
              className="bento-card bento-card-interactive animate-fade-up group flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#473F47]">
                  <span>Registered Users</span>
                  <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4EDF3] text-[#2A1228]">
                    <Users className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#171317] tabular-nums">
                    {metrics.totalUsers}
                  </p>
                  <SparklineSvg
                    values={[
                      Math.max(1, metrics.totalCustomers - 1),
                      metrics.totalCustomers,
                      metrics.totalUsers - 1,
                      metrics.totalUsers,
                    ]}
                    color="var(--chart-1)"
                    label="User growth"
                  />
                </div>
              </div>
              <div className="tactile-well mt-3 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#625A62]">
                <span>
                  {metrics.totalCustomers} customers · {metrics.totalProviders} pros
                </span>
                <ArrowUpRight className="arrow-slide h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
              </div>
            </Link>

            <Link
              href="/providers"
              style={{ animationDelay: '50ms' }}
              className="bento-card bento-card-interactive animate-fade-up group flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#473F47]">
                  <span>Verified Providers</span>
                  <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECEFFF] text-[#2244FF]">
                    <UserCheck className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#171317] tabular-nums">
                    {metrics.activeProviders}
                  </p>
                  <SparklineSvg
                    values={[
                      Math.max(1, metrics.activeProviders - 1),
                      metrics.activeProviders,
                      metrics.activeProviders + metrics.pendingProviders,
                    ]}
                    color="var(--chart-2)"
                    label="Provider capacity"
                  />
                </div>
              </div>
              <div className="tactile-well mt-3 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#625A62]">
                <span>
                  {metrics.pendingProviders} pending · {metrics.suspendedProviders} suspended
                </span>
                <ArrowUpRight className="arrow-slide h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
              </div>
            </Link>

            <Link
              href="/bookings"
              style={{ animationDelay: '100ms' }}
              className="bento-card bento-card-interactive animate-fade-up group flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#473F47]">
                  <span>Total Bookings</span>
                  <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECEFFF] text-[#1834D9]">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#171317] tabular-nums">
                    {metrics.totalBookings}
                  </p>
                  <SparklineSvg
                    values={
                      velocitySeries.length >= 2
                        ? velocitySeries.map((v) => v.bookings)
                        : [1, Math.max(1, metrics.totalBookings)]
                    }
                    color="var(--chart-2)"
                    label="Booking velocity"
                  />
                </div>
              </div>
              <div className="tactile-well mt-3 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#625A62]">
                <span>
                  {metrics.activeServices} of {metrics.totalServices} services live
                </span>
                <ArrowUpRight className="arrow-slide h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
              </div>
            </Link>

            <Link
              href="/bookings?status=COMPLETED"
              style={{ animationDelay: '150ms' }}
              className="bento-card bento-card-interactive animate-fade-up group flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#473F47]">
                  <span>Completed Volume</span>
                  <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF6E6] text-[#854D0E]">
                    <DollarSign className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <p className="font-display text-2xl font-extrabold tracking-tight text-[#171317] tabular-nums">
                    ₹${metrics.completedRevenue.toFixed(0)}
                  </p>
                  <SparklineSvg
                    values={
                      velocitySeries.length >= 2
                        ? velocitySeries.map((v) => v.revenue)
                        : [20, Math.max(20, metrics.completedRevenue)]
                    }
                    color="var(--chart-5)"
                    label="Completed revenue"
                  />
                </div>
              </div>
              <div className="tactile-well mt-3 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#625A62]">
                <span>Across {metrics.bookingsByStatus.COMPLETED} completed jobs</span>
                <ArrowUpRight className="arrow-slide h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
              </div>
            </Link>
          </div>

          {/* Interactive SVG Analytics Charts Row (7:5) */}
          <div className="grid gap-5 lg:grid-cols-12">
            <ChartCard
              title="Booking Volume & Scheduled Value"
              subtitle="Daily marketplace schedule load and dollar volume"
              badge={`${allBookings.length} Scheduled`}
              className="lg:col-span-7"
            >
              <RevenueVelocityChart data={velocitySeries} />
            </ChartCard>

            <ChartCard
              title="Category Demand Share"
              subtitle="Interactive booking breakdown by trade"
              badge={`₹${metrics.completedRevenue.toFixed(0)} Done`}
              className="lg:col-span-5"
            >
              <DonutRingChart
                segments={categoryDonutSegments}
                centerValue={`${metrics.totalBookings}`}
                centerLabel="Bookings"
              />
            </ChartCard>
          </div>

          {/* Row A: Booking Pipeline (8 Cols) + Action Required (4 Cols) */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="bento-card animate-fade-up flex flex-col justify-between rounded-2xl p-5 lg:col-span-8">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#171317]">Booking Pipeline</h2>
                    <p className="text-xs text-[#625A62]">Live breakdown across fulfillment stages</p>
                  </div>
                  <Link
                    href="/bookings"
                    className="group inline-flex items-center gap-1 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
                  >
                    Open queue <ArrowUpRight className="arrow-slide h-3.5 w-3.5" />
                  </Link>
                </div>

                {metrics.totalBookings > 0 && (
                  <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE9]">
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

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
                  {STATUS_META.map(({ key, label, color }) => {
                    const count = metrics.bookingsByStatus[key] ?? 0;
                    return (
                      <Link
                        key={key}
                        href={`/bookings?status=${key}`}
                        className="flex flex-col justify-between rounded-xl border border-[#DBD6D0] bg-[#EFECE9]/70 p-3 transition hover:border-[#2A1228]/40 hover:bg-[#F4EDF3]"
                      >
                        <div className="flex items-center gap-1.5 whitespace-nowrap text-xs text-[#473F47]">
                          <span className={`h-2 w-2 shrink-0 rounded-full ₹${color}`} />
                          {label}
                        </div>
                        <p className="mt-1.5 text-lg font-bold text-[#171317] tabular-nums">
                          {count}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Category Demand */}
              {metrics.categoryStats && metrics.categoryStats.length > 0 && (
                <div className="mt-6 border-t border-[#DBD6D0] pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#473F47]">
                      Demand by Category
                    </h3>
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1834D9] hover:text-[#2A1228]"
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
                            <span className="font-medium text-[#171317]">{cat.category}</span>
                            <span className="text-[#473F47] tabular-nums">
                              {cat.bookings} bookings · ₹${cat.revenue.toFixed(0)} completed
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE9]">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ₹${
                                isTopDemand ? 'bg-[#2244FF]' : 'bg-[#2A1228]'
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

            {/* Operations Queue */}
            <div className="bento-card animate-fade-up flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
              <div>
                <h2 className="text-sm font-semibold text-[#171317]">Action Required</h2>
                <p className="text-xs text-[#625A62]">Items awaiting operator review</p>

                <div className="mt-3 divide-y divide-[#DBD6D0]">
                  <Link
                    href="/providers?status=PENDING"
                    className="group flex items-center justify-between rounded-lg px-2 py-3.5 transition hover:bg-[#E3DFDA]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#171317] group-hover:text-[#2A1228]">
                        Provider applications
                      </p>
                      <p className="text-[11px] text-[#625A62]">Verify &amp; activate accounts</p>
                    </div>
                    <span className="rounded-md border border-[#BFCBFF] bg-[#ECEFFF] px-2.5 py-0.5 text-xs font-semibold text-[#2244FF] tabular-nums">
                      {metrics.pendingProviders}
                    </span>
                  </Link>

                  <Link
                    href="/bookings?status=PENDING"
                    className="group flex items-center justify-between rounded-lg px-2 py-3.5 transition hover:bg-[#E3DFDA]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#171317] group-hover:text-[#2A1228]">
                        Unassigned requests
                      </p>
                      <p className="text-[11px] text-[#625A62]">Pending pro dispatch</p>
                    </div>
                    <span className="rounded-md border border-[#EAD09C] bg-[#FEF6E6] px-2.5 py-0.5 text-xs font-semibold text-[#854D0E] tabular-nums">
                      {metrics.bookingsByStatus.PENDING}
                    </span>
                  </Link>

                  <Link
                    href="/services"
                    className="group flex items-center justify-between rounded-lg px-2 py-3.5 transition hover:bg-[#E3DFDA]/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#171317] group-hover:text-[#2A1228]">
                        Published services
                      </p>
                      <p className="text-[11px] text-[#625A62]">Pricing &amp; availability</p>
                    </div>
                    <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2.5 py-0.5 text-xs font-semibold text-[#2A1228] tabular-nums">
                      {metrics.activeServices}
                    </span>
                  </Link>
                </div>
              </div>

              <div className="tactile-well mt-4 rounded-xl p-3">
                <p className="spec-label">Dispatch Health</p>
                <p className="mt-0.5 text-xs font-semibold text-[#171317]">
                  {metrics.activeProviders} verified specialists covering {metrics.activeServices}{' '}
                  active trades.
                </p>
              </div>
            </div>
          </div>

          {/* Row B: Top Rated Providers (6 Cols) + Recent Reviews (6 Cols) */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="bento-card animate-fade-up rounded-2xl p-5 lg:col-span-6">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#2A1228]" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#171317]">Top Rated Providers</h2>
                    <p className="text-xs text-[#625A62]">Highest-rated verified service pros</p>
                  </div>
                </div>
                <Link
                  href="/providers?status=APPROVED"
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
                >
                  All pros <ArrowUpRight className="arrow-slide h-3.5 w-3.5" />
                </Link>
              </div>

              {topProviders.length === 0 ? (
                <p className="py-4 text-xs text-[#625A62]">
                  No verified providers with completed ratings yet.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {topProviders.map((pro) => (
                    <Link
                      key={pro.id}
                      href="/providers?status=APPROVED"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#EFECE9]/60 p-3 transition hover:border-[#2A1228]/40 hover:bg-[#F4EDF3]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#2A1228]/20 bg-[#F4EDF3] text-xs font-semibold text-[#2A1228]">
                          {initialsOf(pro.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#171317]">
                            {pro.name}
                          </p>
                          <p className="truncate text-[11px] text-[#473F47]">
                            {pro.specialty ?? 'General Services'} · {pro.completedJobs} completed
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DBD6D0] bg-[#F9F8F6] px-2 py-0.5 text-xs font-semibold text-[#854D0E] tabular-nums">
                        <Star className="h-3 w-3 fill-[#854D0E] text-[#854D0E]" />
                        {pro.avgRating !== null ? pro.avgRating : '—'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bento-card animate-fade-up rounded-2xl p-5 lg:col-span-6">
              <div className="mb-3.5 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#171317]">Recent Reviews</h2>
                  <p className="text-xs text-[#625A62]">Post-completion customer ratings</p>
                </div>
                <span className="rounded-md border border-[#EAD09C] bg-[#FEF6E6] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#854D0E]">
                  {metrics.recentReviews?.length ?? 0} Latest
                </span>
              </div>
              {!metrics.recentReviews || metrics.recentReviews.length === 0 ? (
                <p className="mt-4 text-xs text-[#625A62]">No reviews submitted yet.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {metrics.recentReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#DBD6D0] bg-[#EFECE9]/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#171317]">
                          {rev.customer.name}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#854D0E] tabular-nums">
                          <Star className="h-3 w-3 fill-[#854D0E] text-[#854D0E]" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#473F47]">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#625A62]">
                        {rev.booking.service.name}
                        {rev.booking.provider ? ` · Pro: ₹${rev.booking.provider.name}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row C: Full-Width Fulfillment & Completion SLA */}
          <div className="bento-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-[#171317]">
                  Fulfillment &amp; Completion SLA
                </h2>
                <p className="text-xs text-[#625A62]">
                  Live completion ratio, active pipeline &amp; average ticket
                </p>
              </div>
              <span className="rounded-lg border border-[#CDB8CB] bg-[#F4EDF3] px-2.5 py-1 text-xs font-bold text-[#2A1228] tabular-nums">
                {metrics.totalBookings > 0
                  ? `${Math.round(((metrics.bookingsByStatus.COMPLETED ?? 0) / metrics.totalBookings) * 100)}%`
                  : '0%'}{' '}
                Completion
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="tactile-well flex flex-col justify-between rounded-xl p-3.5">
                <p className="text-[11px] font-medium text-[#625A62]">Avg Completed Ticket</p>
                <p className="mt-1 text-xl font-bold text-[#171317] tabular-nums">
                  $
                  {(metrics.bookingsByStatus.COMPLETED ?? 0) > 0
                    ? Math.round(metrics.completedRevenue / (metrics.bookingsByStatus.COMPLETED ?? 1))
                    : 0}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DBD6D0]">
                  <div
                    className="h-full rounded-full bg-[#2A1228]"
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

              <div className="tactile-well flex flex-col justify-between rounded-xl p-3.5">
                <p className="text-[11px] font-medium text-[#625A62]">Active In-Flight Jobs</p>
                <p className="mt-1 text-xl font-bold text-[#171317] tabular-nums">
                  {(metrics.bookingsByStatus.ACCEPTED ?? 0) +
                    (metrics.bookingsByStatus.IN_PROGRESS ?? 0)}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DBD6D0]">
                  <div
                    className="h-full rounded-full bg-[#A86207]"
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

              <div className="tactile-well flex flex-col justify-between rounded-xl p-3.5">
                <p className="text-[11px] font-medium text-[#625A62]">Catalog Utilization</p>
                <p className="mt-1 whitespace-nowrap text-xl font-bold text-[#171317] tabular-nums">
                  {metrics.activeServices}/{metrics.totalServices}{' '}
                  <span className="text-xs font-semibold text-[#625A62]">live</span>
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DBD6D0]">
                  <div
                    className="h-full rounded-full bg-[#2244FF]"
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

          {/* Recent Bookings Table */}
          <div className="bento-card animate-fade-up overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#DBD6D0] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#171317]">Recent Activity</h2>
              <Link
                href="/bookings"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
              >
                View all bookings <ArrowUpRight className="arrow-slide h-3.5 w-3.5" />
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#625A62]">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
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
                  <tbody className="divide-y divide-[#DBD6D0]">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="row-hover-rail transition-colors hover:bg-[#E3DFDA]/60">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#171317]">{b.service.name}</p>
                          <p className="text-[11px] text-[#625A62]">{b.service.category}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2A1228]/20 bg-[#F4EDF3] text-[10px] font-semibold text-[#2A1228]">
                              {initialsOf(b.customer.name)}
                            </span>
                            <span className="text-[#473F47]">{b.customer.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-[#473F47] tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </td>
                        <td className="px-5 py-3 text-[#473F47]">
                          {b.provider ? (
                            b.provider.name
                          ) : (
                            <span className="text-[#625A62]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-semibold text-[#171317] tabular-nums">
                          ₹${b.totalPrice}
                        </td>
                        <td className="px-5 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/bookings?inspect=${b.id}`}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228]"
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
