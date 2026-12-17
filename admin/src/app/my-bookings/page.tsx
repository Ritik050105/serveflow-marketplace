'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Star,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { BookingItem, BookingStatus } from '@/lib/types';

const LIFECYCLE_STEPS: Array<{ key: BookingStatus; label: string }> = [
  { key: 'PENDING', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

const QUICK_PRAISE = ['Punctual', 'Thorough work', 'Polite pro', 'Great value'];

export default function CustomerMyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [reviewTarget, setReviewTarget] = useState<BookingItem | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ bookings: BookingItem[] }>('/bookings/my');
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return bookings;
    if (filter === 'ACTIVE') {
      return bookings.filter((b) => ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status));
    }
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/bookings/${cancelTarget.id}/cancel`, { method: 'PATCH' });
      setToast(`Cancelled booking for "${cancelTarget.service.name}".`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel booking.');
      setCancelTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setModalError('');
    if (comment.trim().length < 3) {
      setModalError('Please write at least 3 characters.');
      return;
    }

    setBusy(true);
    try {
      await apiRequest(`/bookings/${reviewTarget.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      setToast('Thank you! Your feedback has been submitted.');
      setReviewTarget(null);
      setComment('');
      setRating(5);
      await loadBookings();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to submit review.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalShell requireAuth allowedRoles={['CUSTOMER']}>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="text-xs text-slate-500">
            Track live service progress, cancel pending requests, and submit post-completion reviews
          </p>
        </div>
        <Link
          href="/explore"
          className="btn-press inline-flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
        >
          + Book Another Service
        </Link>
      </div>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
            {toast}
          </span>
          <button onClick={() => setToast('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {(['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`btn-press rounded-xl px-3.5 py-2 text-xs font-semibold ${
              filter === tab
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab === 'ALL' ? 'All Bookings' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-52 rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-800">No bookings in this tab</p>
          <p className="mt-1 text-xs text-slate-500">
            Explore our catalog to schedule your next home service.
          </p>
          <Link
            href="/explore"
            className="mt-4 inline-flex rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Browse Services
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((b, idx) => {
            const stepIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === b.status);
            return (
              <div
                key={b.id}
                style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                className="material-card animate-fade-up flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold text-teal-700">
                        {b.service.category}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{b.service.name}</h3>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <p className="flex items-center gap-2 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {b.scheduledDate} · {b.timeSlot}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {b.address}
                    </p>
                    {b.provider && (
                      <p className="flex items-center gap-2 font-semibold text-teal-700">
                        <UserCheck className="h-3.5 w-3.5" />
                        Provider: {b.provider.name}
                      </p>
                    )}
                  </div>

                  {b.status !== 'CANCELLED' && (
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {LIFECYCLE_STEPS.map((step, i) => {
                        const reached = stepIdx >= i;
                        return (
                          <div key={step.key}>
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                reached ? 'bg-teal-600' : 'bg-slate-200'
                              }`}
                            />
                            <p
                              className={`mt-1 text-[10px] ${
                                reached ? 'font-semibold text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {b.review && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                      <div className="flex items-center gap-1 font-bold text-amber-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {b.review.rating}/5 Your Feedback
                      </div>
                      <p className="mt-1 text-amber-900/90">"{b.review.comment}"</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    ${b.totalPrice}
                  </span>

                  {b.status === 'PENDING' && (
                    <button
                      onClick={() => setCancelTarget(b)}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Request
                    </button>
                  )}

                  {b.status === 'COMPLETED' && !b.review && (
                    <button
                      onClick={() => {
                        setReviewTarget(b);
                        setRating(5);
                        setComment('');
                        setModalError('');
                      }}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Star className="h-3.5 w-3.5 text-amber-400" />
                      Leave Feedback
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="animate-scale-in w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-base font-bold text-slate-900">Cancel booking?</h2>
            <p className="mt-1.5 text-xs text-slate-600">
              Cancel <strong>{cancelTarget.service.name}</strong> scheduled for{' '}
              {cancelTarget.scheduledDate} ({cancelTarget.timeSlot})?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="btn-press rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Keep Booking
              </button>
              <button
                disabled={busy}
                onClick={confirmCancel}
                className="btn-press rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busy ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review & Feedback Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="animate-scale-in w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Rate & Review</h2>
                <p className="text-xs font-medium text-teal-700">{reviewTarget.service.name}</p>
              </div>
              <button
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {modalError}
              </div>
            )}

            <form onSubmit={submitReview} className="space-y-4">
              <div className="flex justify-center gap-2 py-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="btn-press p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-1.5">
                {QUICK_PRAISE.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    onClick={() =>
                      setComment((prev) =>
                        prev.toLowerCase().includes(tag.toLowerCase())
                          ? prev
                          : prev.trim()
                            ? `${prev.trim()}, ${tag}`
                            : tag,
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-teal-400 hover:text-teal-700"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how punctual and thorough your pro was..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-hidden focus:border-teal-600 focus:bg-white"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="btn-press rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-press rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
