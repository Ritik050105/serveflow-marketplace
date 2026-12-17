'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CalendarClock,
  DollarSign,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { CustomerSummary } from '@/lib/types';

type SegmentFilter = 'ALL' | 'REPEAT' | 'FIRST_TIME';
type SortOption = 'spend_desc' | 'bookings_desc' | 'last_scheduled' | 'name_asc';

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<SegmentFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('spend_desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inspecting, setInspecting] = useState<CustomerSummary | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ customers: CustomerSummary[] }>('/admin/customers');
      setCustomers(res.customers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    if (!inspecting) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setInspecting(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspecting]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (segment === 'REPEAT' && c.totalBookings < 2) return false;
      if (segment === 'FIRST_TIME' && c.totalBookings >= 2) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.phone ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'bookings_desc':
          return b.totalBookings - a.totalBookings || b.totalSpent - a.totalSpent;
        case 'last_scheduled':
          return (b.lastBookedDate ?? '').localeCompare(a.lastBookedDate ?? '');
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'spend_desc':
        default:
          return b.totalSpent - a.totalSpent || b.totalBookings - a.totalBookings;
      }
    });
  }, [customers, segment, search, sortBy]);

  const repeatCustomers = customers.filter((c) => c.totalBookings >= 2).length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);

  return (
    <AdminShell
      title="Customers"
      subtitle="Customer directory, repeat booking activity, and lifetime spend"
      actions={
        <button
          onClick={loadCustomers}
          disabled={loading}
          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#123752] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#123752] hover:bg-[#EAF3F8] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#123752] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-4 py-2.5 text-xs font-medium text-[#BE123C]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="animate-fade-up rounded-2xl border border-[#E2DAD0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#524B43]">
            <span>Total Customers</span>
            <Users className="h-4 w-4 text-[#685F55]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1E1B18] tabular-nums">
            {customers.length}
          </p>
        </div>
        <div className="animate-fade-up rounded-2xl border border-[#E2DAD0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#524B43]">
            <span>Repeat Customers (2+ bookings)</span>
            <CalendarClock className="h-4 w-4 text-[#155480]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1E1B18] tabular-nums">
            {repeatCustomers}
          </p>
        </div>
        <div className="animate-fade-up rounded-2xl border border-[#E2DAD0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#524B43]">
            <span>Completed Customer Spend</span>
            <DollarSign className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1E1B18] tabular-nums">
            ${totalRevenue.toFixed(0)}
          </p>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#685F55]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, email, or phone..."
              className="w-full rounded-xl border border-[#8C8275] bg-[#FFFFFF] py-2 pl-9 pr-8 text-xs text-[#1E1B18] placeholder:text-[#685F55] outline-hidden transition focus:border-[#123752] focus:ring-2 focus:ring-[#123752]/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 rounded p-0.5 text-[#685F55] hover:bg-[#F2EDE4] hover:text-[#1E1B18]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-xl border border-[#E2DAD0] bg-[#FFFFFF] p-0.5">
            {(
              [
                { key: 'ALL', label: 'All' },
                { key: 'REPEAT', label: 'Repeat (2+)' },
                { key: 'FIRST_TIME', label: 'First-Time' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                onClick={() => setSegment(item.key)}
                className={`btn-press rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#123752] ${
                  segment === item.key
                    ? 'bg-[#123752] text-[#FFFFFF] hover:bg-[#0D293E]'
                    : 'text-[#524B43] hover:bg-[#F2EDE4] hover:text-[#1E1B18]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#685F55]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort customers"
            className="rounded-xl border border-[#8C8275] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1E1B18] outline-hidden transition focus:border-[#123752] focus:ring-2 focus:ring-[#123752]/20"
          >
            <option value="spend_desc">Sort: Completed Spend</option>
            <option value="bookings_desc">Total Bookings</option>
            <option value="last_scheduled">Last Scheduled</option>
            <option value="name_asc">Name A-Z</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer h-16 rounded-2xl border border-[#E2DAD0]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2DAD0] bg-[#FFFFFF] p-12 text-center shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <p className="text-sm font-semibold text-[#1E1B18]">No customers found</p>
          <p className="mt-1 text-xs text-[#685F55]">Try clearing your search or segment filter.</p>
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#E2DAD0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2DAD0] bg-[#F2EDE4] text-[11px] font-semibold uppercase tracking-wider text-[#524B43]">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Bookings</th>
                  <th className="px-5 py-3">Completed Spend</th>
                  <th className="px-5 py-3">Last Scheduled</th>
                  <th className="px-5 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DAD0]">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setInspecting(c)}
                    className="cursor-pointer transition-colors hover:bg-[#EAE2D6]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#123752]/20 bg-[#EAF3F8] text-xs font-semibold text-[#123752]">
                          {initialsOf(c.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-[#1E1B18]">{c.name}</p>
                          <p className="text-[11px] text-[#685F55]">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#524B43] tabular-nums">
                      {c.phone ?? <span className="text-[#685F55]">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-[#524B43] tabular-nums">
                      {c.totalBookings} total · {c.completedBookings} completed
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#1E1B18] tabular-nums">
                      ${c.totalSpent.toFixed(0)}
                    </td>
                    <td className="px-5 py-3.5 text-[#524B43] tabular-nums">
                      {c.lastBookedDate ?? <span className="text-[#685F55]">Never</span>}
                    </td>
                    <td
                      className="px-5 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setInspecting(c)}
                        className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#123752] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-semibold text-[#123752] hover:bg-[#EAF3F8] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#123752]"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-Over Customer Inspector Drawer */}
      {inspecting && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#123752]/35 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-[#E2DAD0] bg-[#FFFFFF] p-6 shadow-2xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[#E2DAD0] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#123752]/20 bg-[#EAF3F8] text-sm font-semibold text-[#123752]">
                    {initialsOf(inspecting.name)}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#1E1B18]">{inspecting.name}</h2>
                    <span className="mt-0.5 inline-flex items-center rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-semibold text-[#075985]">
                      {inspecting.totalBookings >= 2 ? 'Repeat Customer' : 'Customer'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setInspecting(null)}
                  aria-label="Close customer inspector"
                  className="rounded-lg p-1 text-[#685F55] hover:bg-[#F2EDE4] hover:text-[#1E1B18]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E2DAD0] p-3">
                  <p className="text-[11px] text-[#685F55]">Total Bookings</p>
                  <p className="mt-1 text-lg font-bold text-[#1E1B18] tabular-nums">
                    {inspecting.totalBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2DAD0] p-3">
                  <p className="text-[11px] text-[#685F55]">Completed</p>
                  <p className="mt-1 text-lg font-bold text-[#1E1B18] tabular-nums">
                    {inspecting.completedBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2DAD0] p-3">
                  <p className="text-[11px] text-[#685F55]">Total Spend</p>
                  <p className="mt-1 text-lg font-bold text-[#155480] tabular-nums">
                    ${inspecting.totalSpent.toFixed(0)}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#E2DAD0] p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#524B43]">
                  Contact Details
                </p>
                <p className="flex items-center gap-2 text-[#1E1B18]">
                  <Mail className="h-3.5 w-3.5 text-[#685F55]" />
                  {inspecting.email}
                </p>
                <p className="flex items-center gap-2 text-[#1E1B18] tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#685F55]" />
                  {inspecting.phone ?? 'No phone listed'}
                </p>
                <div className="flex justify-between border-t border-[#E2DAD0] pt-2">
                  <span className="text-[#685F55]">Member Since</span>
                  <span className="font-semibold text-[#1E1B18] tabular-nums">
                    {new Date(inspecting.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#685F55]">Last Scheduled</span>
                  <span className="font-semibold text-[#1E1B18] tabular-nums">
                    {inspecting.lastBookedDate ?? 'Never'}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#524B43]">
                  Recent Bookings
                </p>
                {!inspecting.recentBookings || inspecting.recentBookings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2DAD0] bg-[#F2EDE4]/60 p-4 text-center text-xs text-[#685F55]">
                    No recent booking history recorded.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {inspecting.recentBookings.map((rb) => {
                      const category = rb.service?.category ?? rb.category;
                      return (
                      <div
                        key={rb.id}
                        className="rounded-xl border border-[#E2DAD0] bg-[#F2EDE4]/60 p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#1E1B18]">
                              {rb.service?.name ?? rb.serviceName ?? 'Home Service'}
                            </p>
                            {category && (
                              <p className="text-[11px] font-medium text-[#155480]">{category}</p>
                            )}
                          </div>
                          <BookingStatusBadge status={rb.status} />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#524B43] tabular-nums">
                          <span>
                            {rb.scheduledDate}
                            {rb.timeSlot ? ` · ${rb.timeSlot}` : ''}
                          </span>
                          <span className="font-semibold text-[#1E1B18]">${rb.totalPrice}</span>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#E2DAD0] pt-4">
              <button
                onClick={() => setInspecting(null)}
                className="btn-press w-full rounded-xl border border-[#123752] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#123752] hover:bg-[#EAF3F8] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#123752]"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
