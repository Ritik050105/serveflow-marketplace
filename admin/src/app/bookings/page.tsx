'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  MapPin,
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

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [inspecting, setInspecting] = useState<BookingItem | null>(null);
  const [reassignTarget, setReassignTarget] = useState<BookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [modalError, setModalError] = useState('');

  async function loadData(activeStatus = statusFilter, activeQuery = search) {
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
      if (inspecting) {
        const refreshed = bookingsRes.bookings.find((b) => b.id === inspecting.id);
        if (refreshed) setInspecting(refreshed);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const displayedBookings = useMemo(() => {
    if (!dateFilter) return bookings;
    return bookings.filter((b) => b.scheduledDate === dateFilter);
  }, [bookings, dateFilter]);

  function openReassign(booking: BookingItem) {
    setReassignTarget(booking);
    setSelectedProviderId(booking.providerId ?? providers[0]?.id ?? '');
    setModalError('');
  }

  async function submitReassign(e: React.FormEvent) {
    e.preventDefault();
    if (!reassignTarget || !selectedProviderId) return;
    setActionBusy(true);
    setModalError('');
    try {
      await apiRequest(`/admin/bookings/${reassignTarget.id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ providerId: selectedProviderId }),
      });
      setToast('Provider assignment updated.');
      setReassignTarget(null);
      await loadData();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to reassign provider.');
    } finally {
      setActionBusy(false);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setActionBusy(true);
    setError('');
    try {
      await apiRequest(`/bookings/${cancelTarget.id}/cancel`, { method: 'PATCH' });
      setToast(`Cancelled booking for ${cancelTarget.service.name}.`);
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to cancel booking.');
    } finally {
      setActionBusy(false);
    }
  }

  function exportCsv() {
    const header = ['Booking ID', 'Service', 'Category', 'Date', 'Slot', 'Customer', 'Provider', 'Status', 'Total'];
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
    link.download = 'serveflow-bookings.csv';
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
        <button
          onClick={exportCsv}
          disabled={displayedBookings.length === 0}
          className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      }
    >
      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button onClick={() => setToast('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadData(statusFilter, search);
            }}
            className="flex min-w-[240px] flex-1 max-w-sm gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, service, provider..."
                className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-xs outline-hidden focus:border-zinc-900"
              />
            </div>
            <button
              type="submit"
              className="btn-press rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
            >
              Search
            </button>
          </form>

          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-2.5 text-xs text-zinc-700 outline-hidden focus:border-zinc-900"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="ml-1.5 text-xs text-zinc-500 hover:text-zinc-900"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((s) => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key)}
              className={`btn-press rounded-lg px-3 py-1.5 text-xs font-medium ${
                statusFilter === s.key
                  ? 'bg-zinc-900 text-white'
                  : 'border border-stone-200 bg-white text-zinc-600 hover:bg-stone-100'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-20 rounded-xl border border-stone-200" />
          ))}
        </div>
      ) : displayedBookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-700">No bookings match this filter</p>
          <p className="mt-1 text-xs text-zinc-500">
            Switch status tabs or clear your date/search filter.
          </p>
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-[#fafaf9] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Service & Schedule</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Assigned Pro</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Review</th>
                  <th className="px-5 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {displayedBookings.map((b) => {
                  const canModify = b.status !== 'COMPLETED' && b.status !== 'CANCELLED';
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setInspecting(b)}
                      className="cursor-pointer transition-colors hover:bg-stone-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-zinc-900">
                          {b.service.name}{' '}
                          <span className="font-normal text-zinc-500 tabular-nums">
                            · ${b.totalPrice}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-600 tabular-nums">
                          {b.scheduledDate} · {b.timeSlot}
                        </p>
                        <p className="mt-0.5 max-w-xs truncate text-[11px] text-zinc-400">
                          {b.address}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-zinc-900">{b.customer.name}</p>
                        <p className="text-[11px] text-zinc-500">{b.customer.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {b.provider ? (
                          <div>
                            <p className="font-medium text-zinc-900">{b.provider.name}</p>
                            <p className="text-[11px] text-zinc-500">{b.provider.email}</p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        {b.review ? (
                          <div className="max-w-[170px]">
                            <span className="inline-flex items-center gap-1 font-semibold text-zinc-900 tabular-nums">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {b.review.rating}/5
                            </span>
                            <p className="truncate text-[11px] text-zinc-500">{b.review.comment}</p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-400">—</span>
                        )}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setInspecting(b)}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-stone-50"
                          >
                            <Eye className="h-3 w-3" />
                            Inspect
                          </button>
                          {canModify && (
                            <>
                              <button
                                onClick={() => openReassign(b)}
                                className="btn-press inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-stone-50"
                              >
                                <UserCog className="h-3 w-3 text-teal-700" />
                                {b.providerId ? 'Reassign' : 'Assign'}
                              </button>
                              <button
                                onClick={() => setCancelTarget(b)}
                                className="btn-press inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100/70"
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
        <div className="fixed inset-0 z-50 flex justify-end bg-zinc-900/35 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-stone-200 bg-white p-6 shadow-2xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-stone-100 pb-4">
                <div>
                  <span className="text-[11px] font-medium text-teal-700">
                    {inspecting.service.category}
                  </span>
                  <h2 className="text-base font-semibold text-zinc-900">
                    {inspecting.service.name}
                  </h2>
                  <button
                    onClick={() => copyId(inspecting.id)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-700"
                  >
                    <Copy className="h-3 w-3" />
                    {inspecting.id.slice(0, 8)}...
                  </button>
                </div>
                <button
                  onClick={() => setInspecting(null)}
                  className="rounded-md p-1 text-zinc-400 hover:bg-stone-100 hover:text-zinc-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#fafaf9] p-3.5">
                <BookingStatusBadge status={inspecting.status} />
                <span className="text-base font-semibold text-zinc-900 tabular-nums">
                  ${inspecting.totalPrice}
                </span>
              </div>

              {/* Lifecycle Stepper */}
              {inspecting.status !== 'CANCELLED' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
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
                              reached ? 'bg-teal-600' : 'bg-stone-200'
                            }`}
                          />
                          <p
                            className={`text-[10px] ${
                              reached ? 'font-semibold text-zinc-900' : 'text-zinc-400'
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

              <div className="space-y-2.5 rounded-lg border border-stone-200 p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Schedule & Location
                </p>
                <p className="font-medium text-zinc-900 tabular-nums">
                  {inspecting.scheduledDate} · {inspecting.timeSlot}
                </p>
                <p className="flex items-start gap-1.5 text-zinc-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  {inspecting.address}
                </p>
                {inspecting.notes && (
                  <p className="rounded-md bg-stone-50 p-2 text-zinc-600 italic">
                    "{inspecting.notes}"
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-stone-200 p-3.5">
                  <p className="text-[11px] text-zinc-400">Customer</p>
                  <p className="mt-1 font-semibold text-zinc-900">{inspecting.customer.name}</p>
                  <p className="truncate text-[11px] text-zinc-500">{inspecting.customer.email}</p>
                </div>
                <div className="rounded-lg border border-stone-200 p-3.5">
                  <p className="text-[11px] text-zinc-400">Provider</p>
                  <p className="mt-1 font-semibold text-zinc-900">
                    {inspecting.provider?.name ?? 'Unassigned'}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {inspecting.provider?.email ?? 'Awaiting dispatch'}
                  </p>
                </div>
              </div>

              {inspecting.review && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                  <div className="flex items-center gap-1 font-semibold text-amber-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    Customer Rating: {inspecting.review.rating}/5
                  </div>
                  <p className="mt-1 text-amber-900/90">"{inspecting.review.comment}"</p>
                </div>
              )}
            </div>

            {inspecting.status !== 'COMPLETED' && inspecting.status !== 'CANCELLED' && (
              <div className="flex gap-2 border-t border-stone-200 pt-4">
                <button
                  onClick={() => openReassign(inspecting)}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2.5 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  <UserCog className="h-3.5 w-3.5 text-teal-300" />
                  {inspecting.providerId ? 'Reassign Provider' : 'Assign Provider'}
                </button>
                <button
                  onClick={() => setCancelTarget(inspecting)}
                  className="btn-press flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reassign Modal */}
      {reassignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
          <div className="animate-scale-in w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">Assign Provider</h2>
              <button
                onClick={() => setReassignTarget(null)}
                className="rounded-md p-1 text-zinc-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 rounded-lg border border-stone-200 bg-[#fafaf9] p-3 text-xs text-zinc-600">
              <p className="font-semibold text-zinc-900">{reassignTarget.service.name}</p>
              <p className="mt-0.5 tabular-nums">
                {reassignTarget.scheduledDate} · {reassignTarget.timeSlot}
              </p>
              <p className="mt-0.5">Customer: {reassignTarget.customer.name}</p>
            </div>

            {modalError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={submitReassign} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Verified Provider
                </label>
                {providers.length === 0 ? (
                  <p className="text-xs text-amber-700">No verified providers available.</p>
                ) : (
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.specialty ? `(${p.specialty})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-2">
                <button
                  type="button"
                  onClick={() => setReassignTarget(null)}
                  className="btn-press rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusy || providers.length === 0}
                  className="btn-press rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {actionBusy ? 'Assigning...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
          <div className="animate-scale-in w-full max-w-sm rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <h2 className="text-base font-semibold text-zinc-900">Cancel this booking?</h2>
            <p className="mt-1.5 text-xs text-zinc-600">
              {cancelTarget.service.name} for <strong>{cancelTarget.customer.name}</strong> on{' '}
              {cancelTarget.scheduledDate} ({cancelTarget.timeSlot}) will be marked as Cancelled.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="btn-press rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
              >
                Keep Booking
              </button>
              <button
                disabled={actionBusy}
                onClick={confirmCancel}
                className="btn-press rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {actionBusy ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
