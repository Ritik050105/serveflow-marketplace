'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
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

const STATUS_TABS: Array<'ALL' | BookingStatus> = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [reassignTarget, setReassignTarget] = useState<BookingItem | null>(null);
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
      setToast('Booking provider reassigned successfully.');
      setReassignTarget(null);
      await loadData();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to reassign provider.');
    } finally {
      setActionBusy(false);
    }
  }

  async function cancelBooking(booking: BookingItem) {
    setError('');
    try {
      await apiRequest(`/bookings/${booking.id}/cancel`, { method: 'PATCH' });
      setToast(`Booking for ${booking.service.name} has been cancelled.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to cancel booking.');
    }
  }

  return (
    <AdminShell
      title="Bookings Control"
      subtitle="Monitor all bookings, reassign providers, or cancel conflicting jobs"
    >
      {toast && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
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
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData(statusFilter, search);
          }}
          className="flex gap-2 max-w-md flex-1"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, service, provider, address..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-hidden focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No bookings match this filter</p>
          <p className="mt-1 text-sm text-slate-500">
            Try switching the status filter or clearing your search query.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Service & Slot</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Provider</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Review</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => {
                  const canModify = b.status !== 'COMPLETED' && b.status !== 'CANCELLED';
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {b.service.name}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            (${b.totalPrice})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.scheduledDate} · {b.timeSlot}
                        </p>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-400">
                          {b.address}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{b.customer.name}</p>
                        <p className="text-xs text-slate-500">{b.customer.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        {b.provider ? (
                          <div>
                            <p className="font-medium text-slate-800">{b.provider.name}</p>
                            <p className="text-xs text-slate-500">{b.provider.email}</p>
                          </div>
                        ) : (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4">
                        {b.review ? (
                          <div className="max-w-[180px]">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {b.review.rating}/5
                            </span>
                            <p className="truncate text-xs text-slate-500">{b.review.comment}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {canModify ? (
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => openReassign(b)}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <UserCog className="h-3.5 w-3.5" />
                              {b.providerId ? 'Reassign' : 'Assign'}
                            </button>
                            <button
                              onClick={() => cancelBooking(b)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Finalized</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reassign Provider Modal */}
      {reassignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Assign / Reassign Provider</h2>
              <button
                onClick={() => setReassignTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">{reassignTarget.service.name}</p>
              <p className="mt-0.5">
                {reassignTarget.scheduledDate} · {reassignTarget.timeSlot}
              </p>
              <p className="mt-0.5">Customer: {reassignTarget.customer.name}</p>
            </div>

            {modalError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={submitReassign} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Select Approved Provider
                </label>
                {providers.length === 0 ? (
                  <p className="text-sm text-amber-700">No approved providers available.</p>
                ) : (
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-hidden focus:border-indigo-500"
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.specialty ? `(${p.specialty})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReassignTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionBusy || providers.length === 0}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {actionBusy ? 'Saving...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
