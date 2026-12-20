'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Star,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { BookingItem, BookingStatus, ProviderSummary } from '@/lib/types';

const STATUS_TABS: Array<{ key: 'ALL' | BookingStatus; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const LIFECYCLE_STEPS: BookingStatus[] = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

type SortOption = 'newest' | 'soonest' | 'price_desc' | 'price_asc';

function parseStatusParam(raw: string | null): 'ALL' | BookingStatus {
  if (!raw) return 'ALL';
  const upper = raw.toUpperCase();
  const valid: Array<'ALL' | BookingStatus> = [
    'ALL',
    'PENDING',
    'ACCEPTED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ];
  return valid.includes(upper as 'ALL' | BookingStatus)
    ? (upper as 'ALL' | BookingStatus)
    : 'ALL';
}

function AdminBookingsContent() {
  const searchParams = useSearchParams();
  const initialStatus = parseStatusParam(searchParams.get('status'));
  const inspectParam = searchParams.get('inspect');

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>(initialStatus);
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [inspecting, setInspecting] = useState<BookingItem | null>(null);
  const [reassignTarget, setReassignTarget] = useState<BookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalError, setModalError] = useState('');
  const [cancelError, setCancelError] = useState('');

  const inspectingIdRef = useRef<string | null>(null);
  inspectingIdRef.current = inspecting?.id ?? null;

  const statusCounts = useMemo(() => {
    const counts: Record<'ALL' | BookingStatus, number> = {
      ALL: bookings.length,
      PENDING: 0,
      ACCEPTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const b of bookings) {
      counts[b.status] = (counts[b.status] ?? 0) + 1;
    }
    return counts;
  }, [bookings]);

  useEffect(() => {
    const paramStatus = parseStatusParam(searchParams.get('status'));
    setStatusFilter(paramStatus);
  }, [searchParams]);

  const loadData = useCallback(async (activeStatus: 'ALL' | BookingStatus, activeQuery: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeStatus !== 'ALL') params.set('status', activeStatus);
      if (activeQuery.trim()) params.set('q', activeQuery.trim());

      const [bookingsRes, providersRes] = await Promise.all([
        apiRequest<{ bookings: BookingItem[] }>(`/admin/bookings?${params.toString()}`),
        apiRequest<{ providers: ProviderSummary[] }>('/admin/providers'),
      ]);
      setBookings(bookingsRes.bookings);
      setProviders(providersRes.providers.filter((p) => p.providerStatus === 'APPROVED'));

      if (inspectingIdRef.current) {
        const refreshed = bookingsRes.bookings.find((b) => b.id === inspectingIdRef.current);
        setInspecting(refreshed ?? null);
      } else if (inspectParam) {
        const matched = bookingsRes.bookings.find((b) => b.id === inspectParam);
        if (matched) setInspecting(matched);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [inspectParam]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(statusFilter, search);
    }, 240);
    return () => clearTimeout(timer);
  }, [statusFilter, search, loadData]);

  useEffect(() => {
    if (!inspecting && !reassignTarget && !cancelTarget) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (cancelTarget) setCancelTarget(null);
        else if (reassignTarget) setReassignTarget(null);
        else if (inspecting) setInspecting(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspecting, reassignTarget, cancelTarget]);

  const displayedBookings = useMemo(() => {
    const filtered = dateFilter ? bookings.filter((b) => b.scheduledDate === dateFilter) : bookings;
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'soonest':
          return (
            a.scheduledDate.localeCompare(b.scheduledDate) ||
            a.timeSlot.localeCompare(b.timeSlot)
          );
        case 'price_desc':
          return b.totalPrice - a.totalPrice;
        case 'price_asc':
          return a.totalPrice - b.totalPrice;
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [bookings, dateFilter, sortBy]);

  function openReassign(booking: BookingItem) {
    setReassignTarget(booking);
    setSelectedProviderId(booking.providerId ?? providers[0]?.id ?? '');
    setModalError('');
  }

  function openCancelModal(booking: BookingItem) {
    setCancelTarget(booking);
    setCancelError('');
  }

  async function submitReassign(e: React.FormEvent) {
    e.preventDefault();
    if (!reassignTarget || !selectedProviderId) return;
    setActionBusy(true);
    setBusyId(reassignTarget.id);
    setModalError('');
    try {
      await apiRequest(`/admin/bookings/${reassignTarget.id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ providerId: selectedProviderId }),
      });
      setToast('Provider assignment updated.');
      setReassignTarget(null);
      await loadData(statusFilter, search);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to reassign provider.');
    } finally {
      setActionBusy(false);
      setBusyId(null);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setActionBusy(true);
    setBusyId(cancelTarget.id);
    setCancelError('');
    try {
      await apiRequest(`/bookings/${cancelTarget.id}/cancel`, { method: 'PATCH' });
      setToast(`Cancelled booking for ${cancelTarget.service.name}.`);
      setCancelTarget(null);
      await loadData(statusFilter, search);
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : 'Failed to cancel booking.');
    } finally {
      setActionBusy(false);
      setBusyId(null);
    }
  }

  function exportCsv() {
    const header = [
      'Booking ID',
      'Service',
      'Category',
      'Date',
      'Slot',
      'Customer',
      'Provider',
      'Status',
      'Total',
    ];
    const rows = displayedBookings.map((b) => [
      b.id,
      b.service.name,
      b.service.category,
      b.scheduledDate,
      b.timeSlot,
      b.customer.name,
      b.provider?.name ?? 'Unassigned',
      b.status,
      String(b.totalPrice),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Mender-bookings.csv';
    link.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${displayedBookings.length} bookings to CSV.`);
  }

  function copyId(id: string) {
    navigator.clipboard?.writeText(id);
    setToast('Booking ID copied to clipboard.');
  }

  return (
    <AdminShell
      title="Bookings"
      subtitle="Dispatch providers, inspect lifecycle stages, and export reports"
      actions={
        <>
          <button
            onClick={() => loadData(statusFilter, search)}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={displayedBookings.length === 0}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </>
      }
    >
      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#2A1228]/25 bg-[#F4EDF3] px-4 py-2.5 text-xs font-semibold text-[#2A1228]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1834D9]" />
            {toast}
          </span>
          <button
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
            className="text-[#1834D9] hover:text-[#2A1228]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-4 py-2.5 text-xs font-medium text-[#C2183A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Unified Filter & Status Toolbar Card */}
      <div className="bento-card mb-5 space-y-3 rounded-2xl p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#625A62]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, service, provider..."
                className="w-full rounded-xl border border-[#797279] bg-[#FFFFFF] py-2 pl-9 pr-8 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2 rounded p-0.5 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#625A62]" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-[#797279] bg-[#FFFFFF] py-2 pl-8 pr-2.5 text-xs text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
              />
              {dateFilter && (
                <button
                  onClick={() => setDateFilter('')}
                  className="ml-1.5 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg border border-[#DBD6D0] bg-[#EFECE9] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#473F47]">
              {displayedBookings.length} {displayedBookings.length === 1 ? 'booking' : 'bookings'}
            </span>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#625A62]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort bookings"
                className="rounded-xl border border-[#797279] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
              >
                <option value="newest">Sort: Newest</option>
                <option value="soonest">Scheduled Soonest</option>
                <option value="price_desc">Price: High-Low</option>
                <option value="price_asc">Price: Low-High</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DBD6D0] pt-3">
          {STATUS_TABS.map((s) => {
            const tabCount =
              statusFilter === 'ALL'
                ? statusCounts[s.key]
                : statusFilter === s.key
                  ? displayedBookings.length
                  : null;
            return (
              <button
                key={s.key}
                onClick={() => setStatusFilter(s.key)}
                className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
                  statusFilter === s.key
                    ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                    : 'border border-[#DBD6D0] bg-[#F9F8F6] text-[#473F47] hover:bg-[#F4EDF3] hover:text-[#2A1228]'
                }`}
              >
                <span>{s.label}</span>
                {tabCount !== null && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] ${
                      statusFilter === s.key
                        ? 'bg-[#4B2748] text-[#F9F8F6]'
                        : 'bg-[#EFECE9] text-[#625A62]'
                    }`}
                  >
                    {tabCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-20 rounded-2xl border border-[#DBD6D0]" />
          ))}
        </div>
      ) : displayedBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DBD6D0] bg-[#FFFFFF] p-12 text-center shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <p className="text-sm font-semibold text-[#171317]">No bookings match this filter</p>
          <p className="mt-1 text-xs text-[#625A62]">
            Switch status tabs or clear your date/search filter.
          </p>
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
                <tr>
                  <th className="px-5 py-3">Service &amp; Schedule</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Assigned Pro</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Review</th>
                  <th className="px-5 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DBD6D0]">
                {displayedBookings.map((b) => {
                  const canModify = b.status !== 'COMPLETED' && b.status !== 'CANCELLED';
                  const isRowBusy = busyId === b.id;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setInspecting(b)}
                      className="row-hover-rail cursor-pointer transition-colors hover:bg-[#E3DFDA]/60"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#171317]">{b.service.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#473F47] tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </p>
                        <p className="mt-0.5 max-w-xs truncate text-[11px] text-[#625A62]">
                          {b.address}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#171317]">{b.customer.name}</p>
                        <p className="text-[11px] text-[#625A62]">{b.customer.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {b.provider ? (
                          <div>
                            <p className="font-medium text-[#171317]">{b.provider.name}</p>
                            <p className="text-[11px] text-[#625A62]">{b.provider.email}</p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#625A62]">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono-num text-sm font-bold text-[#171317]">
                          ${b.totalPrice}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        {b.review ? (
                          <div className="max-w-[170px]">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#854D0E] tabular-nums">
                              <Star className="h-3 w-3 fill-[#854D0E] text-[#854D0E]" />
                              {b.review.rating}/5
                            </span>
                            <p className="truncate text-[11px] text-[#473F47]">
                              {b.review.comment}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#625A62]">—</span>
                        )}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setInspecting(b)}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228]"
                          >
                            <Eye className="h-3 w-3" />
                            Inspect
                          </button>
                          {canModify && (
                            <>
                              <button
                                disabled={isRowBusy}
                                onClick={() => openReassign(b)}
                                className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                              >
                                {isRowBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <UserCog className="h-3 w-3 text-[#1834D9]" />
                                )}
                                {b.providerId ? 'Reassign' : 'Assign'}
                              </button>
                              <button
                                disabled={isRowBusy}
                                onClick={() => openCancelModal(b)}
                                className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#F5C2CD] bg-[#FFF0F3] px-2.5 py-1 text-[11px] font-semibold text-[#C2183A] hover:bg-[#FAD6DC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                              >
                                <XCircle className="h-3 w-3" />
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-Over Booking Detail Drawer */}
      {inspecting && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#2A1228]/35 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-dvh max-h-dvh w-full max-w-md flex-col justify-between overflow-hidden border-l border-[#DBD6D0] bg-[#FFFFFF] p-5 shadow-2xl sm:p-6">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              <div className="flex items-start justify-between border-b border-[#DBD6D0] pb-4">
                <div>
                  <span className="inline-block rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[11px] font-semibold text-[#2A1228]">
                    {inspecting.service.category}
                  </span>
                  <h2 className="mt-1.5 text-base font-bold text-[#171317]">
                    {inspecting.service.name}
                  </h2>
                  <button
                    onClick={() => copyId(inspecting.id)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#625A62] hover:text-[#1834D9]"
                  >
                    <Copy className="h-3 w-3" />
                    {inspecting.id.slice(0, 8)}...
                  </button>
                </div>
                <button
                  onClick={() => setInspecting(null)}
                  aria-label="Close booking inspector"
                  className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="spec-grid grid-cols-2">
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Status</p>
                  <div className="mt-1">
                    <BookingStatusBadge status={inspecting.status} />
                  </div>
                </div>
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Amount</p>
                  <p className="spec-value mt-0.5 font-mono-num text-base font-bold text-[#2A1228]">
                    ${inspecting.totalPrice}
                  </p>
                </div>
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Date</p>
                  <p className="spec-value mt-0.5 font-mono-num">{inspecting.scheduledDate}</p>
                </div>
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Arrival Slot</p>
                  <p className="spec-value mt-0.5 font-mono-num">{inspecting.timeSlot}</p>
                </div>
              </div>

              {inspecting.status !== 'CANCELLED' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
                    Lifecycle Progress
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIFECYCLE_STEPS.map((step, i) => {
                      const activeIdx = LIFECYCLE_STEPS.indexOf(inspecting.status);
                      const reached = activeIdx >= i;
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? 'bg-[#2A1228]' : 'bg-[#DBD6D0]'
                            }`}
                          />
                          <p
                            className={`text-[10px] ${
                              reached ? 'font-semibold text-[#171317]' : 'text-[#625A62]'
                            }`}
                          >
                            {step.replace('_', ' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2.5 rounded-xl border border-[#DBD6D0] p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
                  Dispatch Address &amp; Notes
                </p>
                <p className="flex items-start gap-1.5 text-[#473F47]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
                  {inspecting.address}
                </p>
                {inspecting.notes && (
                  <p className="rounded-lg bg-[#EFECE9] p-2 text-[#473F47] italic">
                    &ldquo;{inspecting.notes}&rdquo;
                  </p>
                )}
              </div>

              <div className="spec-grid grid-cols-2 text-xs">
                <div className="bg-[#F9F8F6] p-3.5">
                  <p className="spec-label">Customer</p>
                  <p className="mt-1 font-semibold text-[#171317]">{inspecting.customer.name}</p>
                  <p className="truncate text-[11px] text-[#473F47]">{inspecting.customer.email}</p>
                </div>
                <div className="bg-[#F9F8F6] p-3.5">
                  <p className="spec-label">Provider</p>
                  <p className="mt-1 font-semibold text-[#171317]">
                    {inspecting.provider?.name ?? 'Unassigned'}
                  </p>
                  <p className="truncate text-[11px] text-[#473F47]">
                    {inspecting.provider?.email ?? 'Awaiting dispatch'}
                  </p>
                </div>
              </div>

              {inspecting.review && (
                <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3.5 text-xs">
                  <div className="flex items-center gap-1 font-semibold text-[#854D0E]">
                    <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                    Customer Rating: {inspecting.review.rating}/5
                  </div>
                  <p className="mt-1 text-[#171317]">&ldquo;{inspecting.review.comment}&rdquo;</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#DBD6D0] pt-4">
              {inspecting.status !== 'COMPLETED' && inspecting.status !== 'CANCELLED' && (
                <>
                  <button
                    disabled={busyId === inspecting.id}
                    onClick={() => openReassign(inspecting)}
                    className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2244FF] px-3 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    {inspecting.providerId ? 'Reassign Provider' : 'Assign Provider'}
                  </button>
                  <button
                    disabled={busyId === inspecting.id}
                    onClick={() => openCancelModal(inspecting)}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-semibold text-[#C2183A] hover:bg-[#FAD6DC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2.5 text-xs font-semibold text-[#473F47] hover:bg-[#EFECE9]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Modal */}
      {reassignTarget && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2A1228]/50 p-3 sm:p-4"
          onClick={() => setReassignTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171317]">Assign Provider</h2>
              <button
                onClick={() => setReassignTarget(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-[#DBD6D0] bg-[#EFECE9] p-3 text-xs text-[#473F47]">
              <p className="font-semibold text-[#171317]">{reassignTarget.service.name}</p>
              <p className="mt-0.5 tabular-nums">
                {reassignTarget.scheduledDate} · {reassignTarget.timeSlot}
              </p>
              <p className="mt-0.5">Customer: {reassignTarget.customer.name}</p>
            </div>

            {modalError && (
              <div className="mb-4 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-2.5 text-xs font-medium text-[#C2183A]">
                {modalError}
              </div>
            )}

            <form onSubmit={submitReassign} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#171317]">
                  Verified Provider
                </label>
                {providers.length === 0 ? (
                  <p className="text-xs text-[#854D0E]">No verified providers available.</p>
                ) : (
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="w-full rounded-xl border border-[#797279] bg-[#FFFFFF] px-3 py-2 text-xs text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.specialty ? `(${p.specialty})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#DBD6D0] pt-3">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setReassignTarget(null)}
                  className="btn-press rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusy || providers.length === 0}
                  className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {actionBusy ? 'Assigning...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2A1228]/50 p-3 sm:p-4"
          onClick={() => setCancelTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h2 className="text-base font-bold text-[#171317]">Cancel this booking?</h2>
            <p className="mt-1.5 text-xs text-[#473F47]">
              {cancelTarget.service.name} for <strong className="text-[#171317]">{cancelTarget.customer.name}</strong> on{' '}
              {cancelTarget.scheduledDate} ({cancelTarget.timeSlot}) will be marked as Cancelled.
            </p>

            {cancelError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-2.5 text-xs font-medium text-[#C2183A]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cancelError}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                disabled={actionBusy}
                onClick={() => setCancelTarget(null)}
                className="btn-press rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
              >
                Keep Booking
              </button>
              <button
                disabled={actionBusy}
                onClick={confirmCancel}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#C2183A] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#9F1239] active:bg-[#881337] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
              >
                {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {actionBusy ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
        </div>
      }
    >
      <AdminBookingsContent />
    </Suspense>
  );
}
