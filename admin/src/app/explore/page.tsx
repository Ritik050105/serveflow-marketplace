'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { apiRequest, ApiError, getStoredToken, getStoredUser } from '@/lib/api';
import type { ServiceItem, User } from '@/lib/types';

const TIME_SLOTS = [
  { value: '09:00-11:00', label: '9:00 – 11:00 AM' },
  { value: '11:00-13:00', label: '11:00 AM – 1:00 PM' },
  { value: '14:00-16:00', label: '2:00 – 4:00 PM' },
  { value: '16:00-18:00', label: '4:00 – 6:00 PM' },
  { value: '18:00-20:00', label: '6:00 – 8:00 PM' },
];

const ADDRESS_PRESETS = [
  { label: 'Home', value: '402 Maple Residency, Indiranagar' },
  { label: 'Office', value: '18 Oakwood Tech Park, Koramangala' },
];

function upcomingDays(count = 7) {
  const days: Array<{ iso: string; day: string; num: string; month: string }> = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push({
      iso: d.toISOString().slice(0, 10),
      day: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: String(d.getDate()),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return days;
}

export default function CustomerExplorePage() {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const days = useMemo(() => upcomingDays(7), []);
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);
  const [scheduledDate, setScheduledDate] = useState(days[1]?.iso ?? days[0].iso);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0].value);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadServices = useCallback(async (cat = category, q = query) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (cat !== 'ALL') params.set('category', cat);
      if (q.trim()) params.set('q', q.trim());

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
  }, [category, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadServices(category, query);
    }, 220);
    return () => clearTimeout(timer);
  }, [category, query, loadServices]);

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
    setBookingService(svc);
    setModalError('');
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingService) return;
    setModalError('');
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
            <Search className="ml-2.5 h-4 w-4 text-slate-300 shrink-0" />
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
            <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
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

      {/* Category Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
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

      {/* Service Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-shimmer h-48 rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No matching services</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing your category or search query.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc, idx) => (
            <div
              key={svc.id}
              style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
              className="material-card material-card-hover animate-fade-up flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700">
                    {svc.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {svc.durationMinutes} min
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{svc.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {svc.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-[11px] text-slate-400">Starting at</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums">${svc.basePrice}</p>
                </div>
                <button
                  onClick={() => openBookingModal(svc)}
                  className="btn-press rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
                >
                  Select Slot
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slot Booking Modal */}
      {bookingService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[3px]">
          <div className="animate-scale-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold text-teal-700">
                  {bookingService.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{bookingService.name}</h2>
                <p className="text-xs text-slate-500">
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
                <div className="grid grid-cols-7 gap-1.5">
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

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  Arrival Time Slot
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot.value}
                      onClick={() => setTimeSlot(slot.value)}
                      className={`btn-press rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                        timeSlot === slot.value
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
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
                    disabled={submitting}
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
