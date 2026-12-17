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
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1A17]">My Bookings</h1>
          <p className="text-xs text-[#4A453E]">
            Track live service progress, cancel pending requests, and submit post-completion reviews
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadBookings}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1A17] hover:bg-[#E6E0D5] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link
            href="/explore"
            className="btn-press inline-flex items-center justify-center rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610]"
          >
            + Book Another Service
          </Link>
        </div>
      </div>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#B8CCC1] bg-[#E9F0EC] px-4 py-3 text-xs font-semibold text-[#173328]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#1E4D3B]" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] px-4 py-3 text-xs font-medium text-[#A61C2B]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadBookings}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#F3C2C9] bg-white px-3 py-1 text-xs font-semibold text-[#A61C2B] hover:bg-[#A61C2B] hover:text-white disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Retry
          </button>
        </div>
      )}

      {/* Customer Bookings Telemetry Strip */}
      {!loading && bookings.length > 0 && (
        <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
          <div className="bento-card rounded-2xl p-4">
            <p className="text-xs font-medium text-[#665F56]">Active Bookings</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#173328] tabular-nums">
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
          <div className="bento-card rounded-2xl p-4">
            <p className="text-xs font-medium text-[#665F56]">Completed Services</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#C23B1D] tabular-nums">
              {bookings.filter((b) => b.status === 'COMPLETED').length}
            </p>
          </div>
          <div className="bento-card rounded-2xl p-4">
            <p className="text-xs font-medium text-[#665F56]">Total Completed Spend</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#1C1A17] tabular-nums">
              $
              {bookings
                .filter((b) => b.status === 'COMPLETED')
                .reduce((sum, b) => sum + b.totalPrice, 0)}
            </p>
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service, address, or provider..."
            className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-8 text-xs text-[#1C1A17] outline-hidden transition placeholder:text-[#665F56] focus:border-[#173328] focus:ring-2 focus:ring-[#173328]/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2 rounded p-0.5 text-[#665F56] hover:bg-[#E6E0D5] hover:text-[#1C1A17]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#665F56]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort bookings"
            className="rounded-xl border border-[#857D71] bg-white px-3 py-2 text-xs font-semibold text-[#1C1A17] outline-hidden focus:border-[#173328]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="soonest">Soonest Scheduled</option>
            <option value="price_desc">Price: High-Low</option>
          </select>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {(['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
          <button
            type="button"
            key={tab}
            onClick={() => setFilter(tab)}
            className={`btn-press rounded-xl px-3.5 py-2 text-xs font-semibold ${
              filter === tab
                ? 'border border-[#173328] bg-[#173328] text-[#FAF8F4]'
                : 'border border-[#DDD6CA] bg-white text-[#4A453E] hover:bg-[#E6E0D5] hover:text-[#1C1A17]'
            }`}
          >
            {tab === 'ALL' ? 'All Bookings' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-52 rounded-2xl border border-[#DDD6CA]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-[#1C1A17]">No bookings in this view</p>
          <p className="mt-1 text-xs text-[#665F56]">
            {search
              ? 'Try clearing your search or switching status tabs.'
              : 'Explore our catalog to schedule your next home service.'}
          </p>
          <Link
            href="/explore"
            className="btn-press mt-4 inline-flex rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82F15]"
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
                      <span className="text-[11px] font-semibold text-[#1E4D3B]">
                        {b.service.category}
                      </span>
                      <h3 className="text-base font-bold text-[#1C1A17]">{b.service.name}</h3>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F4] p-3 text-xs text-[#4A453E]">
                    <p className="flex items-center gap-2 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[#665F56]" />
                      {b.scheduledDate} · {b.timeSlot}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#665F56]" />
                      {b.address}
                    </p>
                    {b.provider && (
                      <p className="flex items-center gap-2 font-semibold text-[#173328]">
                        <UserCheck className="h-3.5 w-3.5 text-[#1E4D3B]" />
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
                                reached ? 'bg-[#173328]' : 'bg-[#DDD6CA]'
                              }`}
                            />
                            <p
                              className={`mt-1 text-[10px] ${
                                reached ? 'font-semibold text-[#1C1A17]' : 'text-[#665F56]'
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
                    <div className="mt-4 rounded-xl border border-[#E8D3A1] bg-[#FBF3E0]/60 p-3 text-xs">
                      <div className="flex items-center gap-1 font-bold text-[#8C5A08]">
                        <Star className="h-3.5 w-3.5 fill-[#8C5A08] text-[#8C5A08]" />
                        {b.review.rating}/5 Your Feedback
                      </div>
                      <p className="mt-1 text-[#8C5A08]">&ldquo;{b.review.comment}&rdquo;</p>
                    </div>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center justify-between border-t border-[#DDD6CA] pt-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-base font-bold text-[#1C1A17] tabular-nums">
                    ${b.totalPrice}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspecting(b)}
                      className="btn-press inline-flex items-center gap-1 rounded-xl border border-[#DDD6CA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1A17] hover:bg-[#E6E0D5]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#4A453E]" />
                      Details
                    </button>

                    {b.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(b);
                          setCancelError('');
                        }}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] px-3 py-1.5 text-xs font-semibold text-[#A61C2B] hover:bg-[#A61C2B] hover:text-white"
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
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#173328] px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#10241C] active:bg-[#10241C]"
                      >
                        <Star className="h-3.5 w-3.5 fill-[#8C5A08] text-[#8C5A08]" />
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
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#10241C]/45 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-[#DDD6CA] bg-white p-6 shadow-2xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[#DDD6CA] pb-4">
                <div>
                  <span className="text-[11px] font-semibold text-[#1E4D3B]">
                    {inspecting.service.category}
                  </span>
                  <h2 className="text-base font-bold text-[#1C1A17]">{inspecting.service.name}</h2>
                  {inspecting.service.durationMinutes && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#665F56] tabular-nums">
                      <Clock className="h-3 w-3" />
                      Est. {inspecting.service.durationMinutes} minutes
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspecting(null)}
                  aria-label="Close booking details"
                  className="rounded-lg p-1 text-[#665F56] hover:bg-[#E6E0D5] hover:text-[#1C1A17]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DDD6CA] bg-[#FAF8F4] p-3.5">
                <BookingStatusBadge status={inspecting.status} />
                <span className="text-base font-bold text-[#1C1A17] tabular-nums">
                  ${inspecting.totalPrice}
                </span>
              </div>

              {/* Timeline */}
              {inspecting.status !== 'CANCELLED' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#665F56]">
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
                              reached ? 'bg-[#173328]' : 'bg-[#DDD6CA]'
                            }`}
                          />
                          <p
                            className={`text-[10px] ${
                              reached ? 'font-semibold text-[#1C1A17]' : 'text-[#665F56]'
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

              {/* Schedule & Notes */}
              <div className="space-y-2.5 rounded-xl border border-[#DDD6CA] p-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#665F56]">
                  Appointment Details
                </p>
                <p className="flex items-center gap-2 font-semibold text-[#1C1A17] tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#C23B1D]" />
                  {inspecting.scheduledDate} · {inspecting.timeSlot}
                </p>
                <p className="flex items-start gap-2 text-[#4A453E]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#665F56]" />
                  {inspecting.address}
                </p>
                {inspecting.notes && (
                  <div className="rounded-lg bg-[#FAF8F4] p-2.5 text-[#4A453E]">
                    <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#665F56]">
                      Notes
                    </p>
                    <p className="italic">&ldquo;{inspecting.notes}&rdquo;</p>
                  </div>
                )}
              </div>

              {/* Assigned Provider Card */}
              <div className="rounded-xl border border-[#DDD6CA] p-4 text-xs">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#665F56]">
                  Assigned Professional
                </p>
                {inspecting.provider ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#1C1A17]">
                          {inspecting.provider.name}
                        </p>
                        {inspecting.provider.specialty && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#1E4D3B]">
                            <Briefcase className="h-3 w-3" />
                            {inspecting.provider.specialty}
                          </p>
                        )}
                      </div>
                      {inspecting.provider.avgRating != null && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E8D3A1] bg-[#FBF3E0] px-2 py-0.5 text-xs font-semibold text-[#8C5A08] tabular-nums">
                          <Star className="h-3 w-3 fill-[#8C5A08] text-[#8C5A08]" />
                          {inspecting.provider.avgRating}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3 border-t border-[#DDD6CA] pt-2 text-[11px] text-[#4A453E]">
                      {typeof inspecting.provider.completedJobs === 'number' && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Award className="h-3.5 w-3.5 text-[#173328]" />
                          {inspecting.provider.completedJobs} completed jobs
                        </span>
                      )}
                      {(inspecting.status === 'ACCEPTED' ||
                        inspecting.status === 'IN_PROGRESS') &&
                        inspecting.provider.phone && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#1C1A17] tabular-nums">
                            <Phone className="h-3.5 w-3.5 text-[#173328]" />
                            {inspecting.provider.phone}
                          </span>
                        )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[#665F56]">
                    Waiting for an approved specialist to accept your request.
                  </p>
                )}
              </div>

              {inspecting.review && (
                <div className="rounded-xl border border-[#E8D3A1] bg-[#FBF3E0]/60 p-3.5 text-xs">
                  <div className="flex items-center gap-1 font-bold text-[#8C5A08]">
                    <Star className="h-3.5 w-3.5 fill-[#8C5A08] text-[#8C5A08]" />
                    Your Feedback: {inspecting.review.rating}/5
                  </div>
                  <p className="mt-1 text-[#8C5A08]">&ldquo;{inspecting.review.comment}&rdquo;</p>
                </div>
              )}
            </div>

            <div className="flex gap-2 border-t border-[#DDD6CA] pt-4">
              {inspecting.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(inspecting);
                    setCancelError('');
                  }}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-[#A61C2B] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#9F1239] active:bg-[#881337]"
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
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-[#173328] px-3 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#10241C] active:bg-[#10241C]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#8C5A08] text-[#8C5A08]" />
                  Leave Feedback
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="btn-press rounded-xl border border-[#DDD6CA] bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1A17] hover:bg-[#E6E0D5]"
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
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#10241C]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setCancelTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-[#DDD6CA] bg-white p-6 shadow-2xl"
          >
            <h2 className="text-base font-bold text-[#1C1A17]">Cancel booking?</h2>
            <p className="mt-1.5 text-xs text-[#4A453E]">
              Cancel <strong>{cancelTarget.service.name}</strong> scheduled for{' '}
              {cancelTarget.scheduledDate} ({cancelTarget.timeSlot})?
            </p>
            {cancelError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] p-2.5 text-xs font-medium text-[#A61C2B]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cancelError}</span>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="btn-press rounded-xl border border-[#DDD6CA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1A17] hover:bg-[#E6E0D5]"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmCancel}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#A61C2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9F1239] active:bg-[#881337] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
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
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#10241C]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setReviewTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DDD6CA] bg-white p-6 shadow-2xl"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1C1A17]">Rate &amp; Review</h2>
                <p className="text-xs font-medium text-[#1E4D3B]">{reviewTarget.service.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Close review modal"
                className="rounded-lg p-1 text-[#665F56] hover:bg-[#E6E0D5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mb-3 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] p-2.5 text-xs text-[#A61C2B]">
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
                        star <= rating ? 'fill-[#8C5A08] text-[#8C5A08]' : 'text-[#DDD6CA]'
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
                    className="rounded-lg border border-[#DDD6CA] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-[#4A453E] hover:border-[#B8CCC1] hover:bg-[#E9F0EC] hover:text-[#173328]"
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
                className="w-full rounded-xl border border-[#857D71] bg-white p-3 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="btn-press rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-xs font-semibold text-[#1C1A17] hover:bg-[#E6E0D5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#C23B1D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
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
