'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { apiRequest, ApiError, getStoredToken, getStoredUser } from '@/lib/api';
import type { BookingItem, ServiceItem, ServiceReviewItem, User } from '@/lib/types';

const FALLBACK_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
];

const ADDRESS_PRESETS = [
  { label: 'Home', value: '402 Maple Residency, Indiranagar' },
  { label: 'Office', value: '18 Oakwood Tech Park, Koramangala' },
];

type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'duration_asc'
  | 'rating_desc'
  | 'name_asc';

function formatLocalYmd(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function upcomingDays(count = 7) {
  const days: Array<{ iso: string; day: string; num: string; month: string }> = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    days.push({
      iso: formatLocalYmd(d),
      day: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: String(d.getDate()),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return days;
}

function parseSlotStartMinutes(slot: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.exec(slot.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatTimePart(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function formatSlotLabel(slot: string): string {
  const parts = slot.split('-');
  if (parts.length !== 2) return slot;
  return `${formatTimePart(parts[0])} – ${formatTimePart(parts[1])}`;
}

export default function CustomerExplorePage() {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Service Detail Modal state
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [detailReviews, setDetailReviews] = useState<ServiceReviewItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Booking Modal state
  const days = useMemo(() => upcomingDays(7), []);
  const todayIso = days[0].iso;
  const [availableSlots, setAvailableSlots] = useState<string[]>(FALLBACK_SLOTS);
  const [customerBookings, setCustomerBookings] = useState<BookingItem[]>([]);
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);
  const [scheduledDate, setScheduledDate] = useState(days[1]?.iso ?? days[0].iso);
  const [timeSlot, setTimeSlot] = useState(FALLBACK_SLOTS[0]);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadServices = useCallback(async (cat: string, q: string, sort: SortOption) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (cat !== 'ALL') params.set('category', cat);
      if (q.trim()) params.set('q', q.trim());
      params.set('sort', sort);

      const [svcRes, catRes] = await Promise.all([
        apiRequest<{ services: ServiceItem[] }>(`/services?${params.toString()}`),
        apiRequest<{ categories: string[] }>('/services/categories'),
      ]);
      setServices(svcRes.services);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadServices(category, query, sortBy);
    }, 220);
    return () => clearTimeout(timer);
  }, [category, query, sortBy, loadServices]);

  useEffect(() => {
    let active = true;
    apiRequest<{ slots: string[] }>('/bookings/slots')
      .then((res) => {
        if (active && Array.isArray(res.slots) && res.slots.length > 0) {
          setAvailableSlots(res.slots);
        }
      })
      .catch(() => {
        // Keep FALLBACK_SLOTS on error
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!detailService && !bookingService) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (bookingService) setBookingService(null);
        else if (detailService) setDetailService(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailService, bookingService]);

  const sortedServices = useMemo(() => {
    if (sortBy === 'featured') return services;
    return [...services].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.basePrice - b.basePrice;
        case 'price_desc':
          return b.basePrice - a.basePrice;
        case 'duration_asc':
          return a.durationMinutes - b.durationMinutes;
        case 'rating_desc':
          return (b.avgRating ?? -1) - (a.avgRating ?? -1) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
        case 'name_asc':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  }, [services, sortBy]);

  const isSlotPastForDate = useCallback(
    (slot: string, dateIso: string): boolean => {
      if (dateIso !== todayIso) return false;
      const startMin = parseSlotStartMinutes(slot);
      if (startMin === null) return false;
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      return startMin <= nowMin;
    },
    [todayIso],
  );

  // Ensure selected timeSlot isn't disabled when Today is selected
  useEffect(() => {
    if (!bookingService) return;
    if (isSlotPastForDate(timeSlot, scheduledDate)) {
      const nextValid = availableSlots.find((s) => !isSlotPastForDate(s, scheduledDate));
      if (nextValid) setTimeSlot(nextValid);
    }
  }, [bookingService, scheduledDate, timeSlot, availableSlots, isSlotPastForDate]);

  async function openDetailModal(svc: ServiceItem) {
    setDetailService(svc);
    setDetailReviews([]);
    setDetailError('');
    setDetailLoading(true);
    try {
      const res = await apiRequest<{ service: ServiceItem; reviews: ServiceReviewItem[] }>(
        `/services/${svc.id}`,
      );
      setDetailService((prev) => (prev ? { ...prev, ...res.service } : res.service));
      setDetailReviews(res.reviews ?? []);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Unable to load service details.');
    } finally {
      setDetailLoading(false);
    }
  }

  function openBookingModal(svc: ServiceItem) {
    const token = getStoredToken();
    const user = getStoredUser<User>();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      setToast('Switch to a Customer account to place service bookings.');
      return;
    }
    setDetailService(null);
    setBookingService(svc);
    setModalError('');

    const defaultDate = days[1]?.iso ?? days[0].iso;
    setScheduledDate(defaultDate);
    const firstSlot = availableSlots.find((s) => !isSlotPastForDate(s, defaultDate)) ?? availableSlots[0];
    if (firstSlot) setTimeSlot(firstSlot);

    apiRequest<{ bookings: BookingItem[] }>('/bookings/my')
      .then((res) => setCustomerBookings(res.bookings ?? []))
      .catch(() => {});
  }

  const bookedSlotsForSelected = useMemo(() => {
    if (!bookingService) return new Set<string>();
    return new Set(
      customerBookings
        .filter(
          (b) =>
            b.serviceId === bookingService.id &&
            b.scheduledDate === scheduledDate &&
            b.status !== 'CANCELLED',
        )
        .map((b) => b.timeSlot),
    );
  }, [bookingService, customerBookings, scheduledDate]);

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of detailReviews) {
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[rounded] += 1;
    }
    const total = detailReviews.length;
    const avg =
      detailService?.avgRating ??
      (total > 0
        ? Number((detailReviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1))
        : null);
    return { counts, total, avg };
  }, [detailReviews, detailService]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingService) return;
    setModalError('');
    if (isSlotPastForDate(timeSlot, scheduledDate)) {
      setModalError('Please choose an upcoming arrival time slot.');
      return;
    }
    if (address.trim().length < 5) {
      setModalError('Please enter your complete street/apartment address.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: bookingService.id,
          address: address.trim(),
          notes: notes.trim() || undefined,
          scheduledDate,
          timeSlot,
        }),
      });
      const bookedName = bookingService.name;
      setBookingService(null);
      setAddress('');
      setNotes('');
      setToast(`Booking requested for "${bookedName}". Track status in My Bookings.`);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalShell>
      {/* 20% Navy Hero Banner with 10% Teal Accents */}
      <section className="animate-fade-up mb-6 overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Professionals · Conflict-Guarded Slots
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Book trusted home services in seconds
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Transparent upfront pricing, real-time slot scheduling, and verified local experts.
            </p>
          </div>

          <div className="flex w-full max-w-md items-center rounded-xl bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur-md">
            <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-300" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cleaning, plumbing, AC repair..."
              className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-slate-400 outline-hidden"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="mr-1 rounded-md p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            {toast}
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/my-bookings')}
              className="underline hover:text-teal-700"
            >
              View My Bookings →
            </button>
            <button onClick={() => setToast('')}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Category Filter Pills & Sort Selector */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {['ALL', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`btn-press rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat === 'ALL' ? 'All Services' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort services"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden focus:border-teal-600"
          >
            <option value="featured">Sort: Recommended</option>
            <option value="price_asc">Price: Low-High</option>
            <option value="price_desc">Price: High-Low</option>
            <option value="duration_asc">Shortest Duration</option>
            <option value="rating_desc">Top Rated</option>
            <option value="name_asc">Name A-Z</option>
          </select>
        </div>
      </div>

      {/* Service Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-shimmer h-48 rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : sortedServices.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No matching services</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing your category or search query.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedServices.map((svc, idx) => (
            <div
              key={svc.id}
              onClick={() => openDetailModal(svc)}
              style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
              className="material-card material-card-hover animate-fade-up flex cursor-pointer flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700">
                    {svc.category}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {svc.avgRating != null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {svc.avgRating}
                        <span className="font-normal text-slate-400">
                          ({svc.reviewCount ?? 0})
                        </span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">New</span>
                    )}
                    <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {svc.durationMinutes} min
                    </span>
                  </div>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{svc.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {svc.description}
                </p>
              </div>

              <div
                className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div>
                  <p className="text-[11px] text-slate-400">Starting at</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums">${svc.basePrice}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openDetailModal(svc)}
                    className="btn-press inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Info className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => openBookingModal(svc)}
                    className="btn-press rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
                  >
                    Select Slot
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Service Detail Modal */}
      {detailService && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[3px]"
          onClick={() => setDetailService(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                  {detailService.category}
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">{detailService.name}</h2>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Est. {detailService.durationMinutes} min · ${detailService.basePrice} base rate
                </p>
              </div>
              <button
                onClick={() => setDetailService(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Service Scope
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {detailService.description}
              </p>
            </div>

            {/* Rating Breakdown */}
            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-900">Customer Rating Breakdown</p>
                {ratingBreakdown.avg !== null ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {ratingBreakdown.avg} / 5 ({detailService.reviewCount ?? ratingBreakdown.total}{' '}
                    reviews)
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">No reviews yet</span>
                )}
              </div>

              {ratingBreakdown.total > 0 && (
                <div className="mt-3 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = ratingBreakdown.counts[stars] ?? 0;
                    const pct = Math.round((count / ratingBreakdown.total) * 100);
                    return (
                      <div key={stars} className="flex items-center gap-2 text-[11px]">
                        <span className="w-7 font-semibold text-slate-600 tabular-nums">
                          {stars}★
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-slate-400 tabular-nums">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Customer Reviews */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold text-slate-900">Recent Customer Reviews</p>
              {detailLoading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <div key={i} className="skeleton-shimmer h-16 rounded-xl border border-slate-200" />
                  ))}
                </div>
              ) : detailError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {detailError}
                </div>
              ) : detailReviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                  Be the first to review this service after booking!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {detailReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{rev.customer.name}</span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 tabular-nums">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">&ldquo;{rev.comment}&rdquo;</p>
                      <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <div>
                <p className="text-[11px] text-slate-500">Starting at</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums">
                  ${detailService.basePrice}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDetailService(null)}
                  className="btn-press rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => openBookingModal(detailService)}
                  className="btn-press rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Select Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slot Booking Modal */}
      {bookingService && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[3px]"
          onClick={() => setBookingService(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold text-teal-700">
                  {bookingService.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{bookingService.name}</h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  Est. {bookingService.durationMinutes} min · ${bookingService.basePrice} base rate
                </p>
              </div>
              <button
                onClick={() => setBookingService(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={submitBooking} className="space-y-4">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-teal-600" />
                  Select Date
                </label>
                <div className="overflow-x-auto pb-1">
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                    {days.map((d) => (
                      <button
                        type="button"
                        key={d.iso}
                        onClick={() => setScheduledDate(d.iso)}
                        className={`btn-press rounded-xl border py-2 text-center ${
                          scheduledDate === d.iso
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <p className="text-[10px] opacity-80">{d.day}</p>
                        <p className="text-sm font-bold tabular-nums">{d.num}</p>
                        <p className="text-[10px] opacity-75">{d.month}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  Arrival Time Slot
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableSlots.map((slot) => {
                    const isPast = isSlotPastForDate(slot, scheduledDate);
                    const alreadyBooked = bookedSlotsForSelected.has(slot);
                    return (
                      <button
                        type="button"
                        key={slot}
                        disabled={isPast}
                        onClick={() => setTimeSlot(slot)}
                        className={`btn-press flex flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                          isPast
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60'
                            : timeSlot === slot
                              ? 'border-teal-600 bg-teal-50 text-teal-800'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span>{formatSlotLabel(slot)}</span>
                        {isPast && (
                          <span className="mt-0.5 text-[10px] font-medium text-slate-400">
                            Passed
                          </span>
                        )}
                        {!isPast && alreadyBooked && (
                          <span className="mt-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Already booked
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  Service Address
                </label>
                <div className="mb-2 flex gap-2">
                  {ADDRESS_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() => setAddress(preset.value)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-teal-400 hover:text-teal-700"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Flat no., street, landmark"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-hidden focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes for Provider (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, appliance model, issue details..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-hidden focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-[11px] text-slate-500">Estimated Total</p>
                  <p className="text-lg font-bold text-slate-900 tabular-nums">
                    ${bookingService.basePrice}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingService(null)}
                    className="btn-press rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || isSlotPastForDate(timeSlot, scheduledDate)}
                    className="btn-press rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                  >
                    {submitting ? 'Booking...' : 'Confirm Booking'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
