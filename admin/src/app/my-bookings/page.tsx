'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Star,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { SlaBadge } from '@/components/SlaBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { BookingItem, BookingStatus } from '@/lib/types';

const LIFECYCLE_STEPS: Array<{ key: BookingStatus; label: string }> = [
  { key: 'PENDING', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

const QUICK_PRAISE = ['Punctual', 'Thorough work', 'Polite pro', 'Great value'];

type SortOption = 'newest' | 'soonest' | 'price_desc';

export default function CustomerMyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [inspecting, setInspecting] = useState<BookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [reviewTarget, setReviewTarget] = useState<BookingItem | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState('');
  const [cancelError, setCancelError] = useState('');

  const inspectingIdRef = useRef<string | null>(null);
  inspectingIdRef.current = inspecting?.id ?? null;

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ bookings: BookingItem[] }>('/bookings/my');
      setBookings(res.bookings);
      if (inspectingIdRef.current) {
        const refreshed = res.bookings.find((b) => b.id === inspectingIdRef.current);
        setInspecting(refreshed ?? null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    if (!inspecting && !cancelTarget && !reviewTarget) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (reviewTarget) setReviewTarget(null);
        else if (cancelTarget) setCancelTarget(null);
        else if (inspecting) setInspecting(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspecting, cancelTarget, reviewTarget]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = bookings.filter((b) => {
      if (filter === 'ACTIVE' && !['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status)) {
        return false;
      }
      if (filter === 'COMPLETED' && b.status !== 'COMPLETED') return false;
      if (filter === 'CANCELLED' && b.status !== 'CANCELLED') return false;
      if (q) {
        return (
          b.service.name.toLowerCase().includes(q) ||
          b.service.category.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          (b.provider?.name ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'soonest':
          return (
            a.scheduledDate.localeCompare(b.scheduledDate) ||
            a.timeSlot.localeCompare(b.timeSlot)
          );
        case 'price_desc':
          return b.totalPrice - a.totalPrice;
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [bookings, filter, search, sortBy]);

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusy(true);
    setCancelError('');
    try {
      await apiRequest(`/bookings/${cancelTarget.id}/cancel`, { method: 'PATCH' });
      setToast(`Cancelled booking for "${cancelTarget.service.name}".`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : 'Unable to cancel booking.');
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
      {/* Structured Page Header Card */}
      <div className="bento-card mb-5 flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2A1228]">
            Customer Schedule
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#171317]">My Bookings</h1>
          <p className="mt-0.5 text-xs text-[#473F47]">
            Track live service progress, cancel pending requests, and submit post-completion reviews
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadBookings}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#DBD6D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link
            href="/explore"
            className="btn-press btn-sheen inline-flex items-center justify-center rounded-xl border border-transparent bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9] active:bg-[#1228B3]"
          >
            + Book Another Service
          </Link>
        </div>
      </div>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] px-4 py-3 text-xs font-semibold text-[#2A1228]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#1834D9]" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-4 py-3 text-xs font-medium text-[#C2183A]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadBookings}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#F5C2CD] bg-white px-3 py-1 text-xs font-semibold text-[#C2183A] hover:bg-[#C2183A] hover:text-white disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {/* Customer Bookings Telemetry Strip */}
      {!loading && bookings.length > 0 && (
        <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
          <div className="bento-card bento-card-interactive group flex items-center justify-between rounded-2xl p-4">
            <div>
              <p className="text-xs font-medium text-[#625A62]">Active Bookings</p>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#2A1228] tabular-nums">
                {
                  bookings.filter(
                    (b) =>
                      b.status === 'PENDING' ||
                      b.status === 'ACCEPTED' ||
                      b.status === 'IN_PROGRESS',
                  ).length
                }
              </p>
            </div>
            <span className="icon-tilt inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228]">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <div className="bento-card bento-card-interactive group flex items-center justify-between rounded-2xl p-4">
            <div>
              <p className="text-xs font-medium text-[#625A62]">Completed Services</p>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#2244FF] tabular-nums">
                {bookings.filter((b) => b.status === 'COMPLETED').length}
              </p>
            </div>
            <span className="icon-tilt inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#BFCBFF] bg-[#ECEFFF] text-[#2244FF]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <div className="bento-card bento-card-interactive group flex items-center justify-between rounded-2xl p-4">
            <div>
              <p className="text-xs font-medium text-[#625A62]">Total Completed Spend</p>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#171317] tabular-nums">
                $
                {bookings
                  .filter((b) => b.status === 'COMPLETED')
                  .reduce((sum, b) => sum + b.totalPrice, 0)}
              </p>
            </div>
            <span className="icon-tilt inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAD09C] bg-[#FEF6E6] text-[#854D0E]">
              <DollarSign className="h-5 w-5" />
            </span>
          </div>
        </div>
      )}

      {/* Unified Tabbed Filter & Search Toolbar Card */}
      <div className="material-card mb-6 space-y-3 rounded-2xl p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#625A62]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service, address, or provider..."
              className="w-full rounded-xl border border-[#797279] bg-white py-2 pl-9 pr-8 text-xs text-[#171317] outline-hidden transition placeholder:text-[#625A62] focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 rounded p-0.5 text-[#625A62] hover:bg-[#E3DFDA] hover:text-[#171317]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <span className="rounded-lg border border-[#DBD6D0] bg-[#EFECE9] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#473F47]">
              {filtered.length} {filtered.length === 1 ? 'booking' : 'bookings'}
            </span>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#625A62]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort bookings"
                className="rounded-xl border border-[#797279] bg-white px-3 py-2 text-xs font-semibold text-[#171317] outline-hidden focus:border-[#2A1228]"
              >
                <option value="newest">Sort: Newest</option>
                <option value="soonest">Soonest Scheduled</option>
                <option value="price_desc">Price: High-Low</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#DBD6D0] pt-3">
          {(
            [
              {
                key: 'ALL',
                label: 'All Bookings',
                count: bookings.length,
              },
              {
                key: 'ACTIVE',
                label: 'Active',
                count: bookings.filter(
                  (b) =>
                    b.status === 'PENDING' || b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS',
                ).length,
              },
              {
                key: 'COMPLETED',
                label: 'Completed',
                count: bookings.filter((b) => b.status === 'COMPLETED').length,
              },
              {
                key: 'CANCELLED',
                label: 'Cancelled',
                count: bookings.filter((b) => b.status === 'CANCELLED').length,
              },
            ] as const
          ).map((tab) => (
            <button
              type="button"
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                filter === tab.key
                  ? 'border border-[#2A1228] bg-[#2A1228] text-[#F9F8F6]'
                  : 'border border-[#DBD6D0] bg-[#F9F8F6] text-[#473F47] hover:bg-[#E3DFDA] hover:text-[#171317]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] ${
                  filter === tab.key
                    ? 'bg-[#4B2748] text-[#F9F8F6]'
                    : 'bg-[#EFECE9] text-[#625A62]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-52 rounded-2xl border border-[#DBD6D0]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-[#171317]">No bookings in this view</p>
          <p className="mt-1 text-xs text-[#625A62]">
            {search
              ? 'Try clearing your search or switching status tabs.'
              : 'Explore our catalog to schedule your next home service.'}
          </p>
          <Link
            href="/explore"
            className="btn-press mt-4 inline-flex rounded-xl border border-transparent bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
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
                onClick={() => setInspecting(b)}
                style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                className="material-card material-card-hover animate-fade-up flex cursor-pointer flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                        {b.service.category}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-[#171317]">{b.service.name}</h3>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <BookingStatusBadge status={b.status} />
                      <SlaBadge
                        slaPriority={b.slaPriority}
                        slaDueAt={b.slaDueAt}
                        resolvedAt={b.resolvedAt}
                        status={b.status}
                      />
                    </div>
                  </div>

                  <div className="spec-grid mt-3 grid-cols-2">
                    <div className="bg-[#F9F8F6] px-3 py-2">
                      <p className="spec-label flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[#2244FF]" />
                        Scheduled Slot
                      </p>
                      <p className="spec-value font-mono-num">
                        {b.scheduledDate} · {b.timeSlot}
                      </p>
                    </div>
                    <div className="bg-[#F9F8F6] px-3 py-2">
                      <p className="spec-label flex items-center gap-1">
                        <UserCheck className="h-3 w-3 text-[#2A1228]" />
                        Assigned Pro
                      </p>
                      <p className="spec-value truncate">
                        {b.provider ? b.provider.name : 'Pending dispatch'}
                      </p>
                    </div>
                    <div className="col-span-2 bg-[#F9F8F6] px-3 py-2">
                      <p className="spec-label flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#625A62]" />
                        Service Address
                      </p>
                      <p className="spec-value text-xs font-medium text-[#473F47]">{b.address}</p>
                    </div>
                  </div>

                  {b.status !== 'CANCELLED' && (
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {LIFECYCLE_STEPS.map((step, i) => {
                        const reached = stepIdx >= i;
                        return (
                          <div key={step.key}>
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                reached ? 'bg-[#2A1228]' : 'bg-[#DBD6D0]'
                              }`}
                            />
                            <p
                              className={`mt-1 text-[10px] ${
                                reached ? 'font-semibold text-[#171317]' : 'text-[#625A62]'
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
                    <div className="mt-4 rounded-xl border border-[#EAD09C] bg-[#FEF6E6]/60 p-3 text-xs">
                      <div className="flex items-center gap-1 font-bold text-[#854D0E]">
                        <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                        {b.review.rating}/5 Your Feedback
                      </div>
                      <p className="mt-1 text-[#854D0E]">&ldquo;{b.review.comment}&rdquo;</p>
                    </div>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center justify-between border-t border-[#DBD6D0] pt-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-base font-bold text-[#171317] tabular-nums">
                    ${b.totalPrice}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspecting(b)}
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#DBD6D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#473F47]" />
                      Details
                    </button>

                    {b.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(b);
                          setCancelError('');
                        }}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3 py-1.5 text-xs font-semibold text-[#C2183A] hover:bg-[#C2183A] hover:text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Request
                      </button>
                    )}

                    {b.status === 'COMPLETED' && !b.review && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget(b);
                          setRating(5);
                          setComment('');
                          setModalError('');
                        }}
                        className="btn-press btn-sheen inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#2A1228] px-3.5 py-2 text-xs font-semibold text-[#F9F8F6] hover:bg-[#170816] active:bg-[#170816]"
                      >
                        <Star className="h-3.5 w-3.5 fill-[#F5BE3B] text-[#F5BE3B]" />
                        Leave Feedback
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Detail Slide-Over Drawer */}
      {inspecting && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#170816]/45 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-dvh max-h-dvh w-full max-w-md flex-col justify-between overflow-hidden border-l border-[#DBD6D0] bg-white p-5 shadow-2xl sm:p-6">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              <div className="flex items-start justify-between border-b border-[#DBD6D0] pb-4">
                <div>
                  <span className="inline-block rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                    {inspecting.service.category}
                  </span>
                  <h2 className="mt-1 text-base font-bold text-[#171317]">
                    {inspecting.service.name}
                  </h2>
                  {inspecting.service.durationMinutes && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#625A62] tabular-nums">
                      <Clock className="h-3 w-3" />
                      Est. {inspecting.service.durationMinutes} minutes
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspecting(null)}
                  aria-label="Close booking details"
                  className="rounded-lg p-1 text-[#625A62] hover:bg-[#E3DFDA] hover:text-[#171317]"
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
                  <p className="spec-label">Total Rate</p>
                  <p className="spec-value mt-0.5 font-mono-num text-base font-bold text-[#2A1228]">
                    ${inspecting.totalPrice}
                  </p>
                </div>
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Scheduled Date</p>
                  <p className="spec-value mt-0.5 font-mono-num">{inspecting.scheduledDate}</p>
                </div>
                <div className="bg-[#F9F8F6] px-3.5 py-2.5">
                  <p className="spec-label">Arrival Window</p>
                  <p className="spec-value mt-0.5 font-mono-num">{inspecting.timeSlot}</p>
                </div>
              </div>

              {/* Timeline */}
              {inspecting.status !== 'CANCELLED' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#625A62]">
                    Service Timeline
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIFECYCLE_STEPS.map((step, i) => {
                      const activeIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === inspecting.status);
                      const reached = activeIdx >= i;
                      return (
                        <div key={step.key} className="space-y-1">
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
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Address & Notes */}
              <div className="space-y-2.5 rounded-xl border border-[#DBD6D0] p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#625A62]">
                  Service Location &amp; Notes
                </p>
                <p className="flex items-start gap-2 text-[#473F47]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2244FF]" />
                  {inspecting.address}
                </p>
                {inspecting.notes && (
                  <div className="rounded-lg bg-[#F9F8F6] p-2.5 text-[#473F47]">
                    <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#625A62]">
                      Notes
                    </p>
                    <p className="italic">&ldquo;{inspecting.notes}&rdquo;</p>
                  </div>
                )}
              </div>

              {/* Assigned Provider Card */}
              <div className="rounded-xl border border-[#DBD6D0] p-4 text-xs">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#625A62]">
                  Assigned Professional
                </p>
                {inspecting.provider ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#171317]">
                          {inspecting.provider.name}
                        </p>
                        {inspecting.provider.specialty && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#1834D9]">
                            <Briefcase className="h-3 w-3" />
                            {inspecting.provider.specialty}
                          </p>
                        )}
                      </div>
                      {inspecting.provider.avgRating != null && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#EAD09C] bg-[#FEF6E6] px-2 py-0.5 text-xs font-semibold text-[#854D0E] tabular-nums">
                          <Star className="h-3 w-3 fill-[#854D0E] text-[#854D0E]" />
                          {inspecting.provider.avgRating}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3 border-t border-[#DBD6D0] pt-2 text-[11px] text-[#473F47]">
                      {typeof inspecting.provider.completedJobs === 'number' && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Award className="h-3.5 w-3.5 text-[#2A1228]" />
                          {inspecting.provider.completedJobs} completed jobs
                        </span>
                      )}
                      {(inspecting.status === 'ACCEPTED' ||
                        inspecting.status === 'IN_PROGRESS') &&
                        inspecting.provider.phone && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#171317] tabular-nums">
                            <Phone className="h-3.5 w-3.5 text-[#2A1228]" />
                            {inspecting.provider.phone}
                          </span>
                        )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[#625A62]">
                    Waiting for an approved specialist to accept your request.
                  </p>
                )}
              </div>

              {inspecting.review && (
                <div className="rounded-xl border border-[#EAD09C] bg-[#FEF6E6]/60 p-3.5 text-xs">
                  <div className="flex items-center gap-1 font-bold text-[#854D0E]">
                    <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                    Your Feedback: {inspecting.review.rating}/5
                  </div>
                  <p className="mt-1 text-[#854D0E]">&ldquo;{inspecting.review.comment}&rdquo;</p>
                </div>
              )}
            </div>

            <div className="flex gap-2 border-t border-[#DBD6D0] pt-4">
              {inspecting.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(inspecting);
                    setCancelError('');
                  }}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-[#C2183A] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#9F1239] active:bg-[#881337]"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel Request
                </button>
              )}
              {inspecting.status === 'COMPLETED' && !inspecting.review && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewTarget(inspecting);
                    setRating(5);
                    setComment('');
                    setModalError('');
                  }}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-[#2A1228] px-3 py-2.5 text-xs font-semibold text-[#F9F8F6] hover:bg-[#170816] active:bg-[#170816]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                  Leave Feedback
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2.5 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#170816]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setCancelTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-white p-6 shadow-2xl"
          >
            <h2 className="text-base font-bold text-[#171317]">Cancel booking?</h2>
            <p className="mt-1.5 text-xs text-[#473F47]">
              Cancel <strong>{cancelTarget.service.name}</strong> scheduled for{' '}
              {cancelTarget.scheduledDate} ({cancelTarget.timeSlot})?
            </p>
            {cancelError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-2.5 text-xs font-medium text-[#C2183A]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cancelError}</span>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmCancel}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#C2183A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9F1239] active:bg-[#881337] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {busy ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review & Feedback Modal */}
      {reviewTarget && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#170816]/55 p-3 sm:p-4"
          onClick={() => setReviewTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-white p-5 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#171317]">Rate &amp; Review</h2>
                <p className="text-xs font-medium text-[#1834D9]">{reviewTarget.service.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Close review modal"
                className="rounded-lg p-1 text-[#625A62] hover:bg-[#E3DFDA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mb-3 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-2.5 text-xs text-[#C2183A]">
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
                    aria-label={`Rate ${star} stars`}
                    className="btn-press p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= rating ? 'fill-[#854D0E] text-[#854D0E]' : 'text-[#DBD6D0]'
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
                    className="rounded-lg border border-[#DBD6D0] bg-[#F9F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#473F47] hover:border-[#CDB8CB] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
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
                className="w-full rounded-xl border border-[#797279] bg-white p-3 text-sm text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#2244FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1834D9] active:bg-[#1228B3] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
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
