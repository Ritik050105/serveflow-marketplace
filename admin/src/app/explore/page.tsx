'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Droplets,
  Hammer,
  Info,
  LayoutGrid,
  Loader2,
  LocateFixed,
  LogIn,
  MapPin,
  Search,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { detectCurrentLocation } from '@/lib/location';
import { apiRequest, ApiError, getStoredToken, getStoredUser } from '@/lib/api';
import { getServiceImage } from '@/lib/serviceImages';
import { getTradeOperationalSpec } from '@/lib/tradeSpecs';
import type { BookingItem, ServiceItem, ServiceReviewItem, User } from '@/lib/types';

const FALLBACK_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
];

const ADDRESS_PRESETS = [
  { label: 'Home', value: '100 Example Avenue, Willowbrook' },
  { label: 'Office', value: '250 Sample Terrace, Harborview' },
];

type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'duration_asc'
  | 'rating_desc'
  | 'name_asc';

function getCategoryMeta(cat: string) {
  const key = cat.trim().toLowerCase();
  if (key === 'all') {
    return { Icon: LayoutGrid, iconColor: '#2A1228', discBg: '#F4EDF3' };
  }
  if (key.includes('clean')) {
    return { Icon: Sparkles, iconColor: '#0E7490', discBg: '#ECFEFF' };
  }
  if (key.includes('plumb')) {
    return { Icon: Droplets, iconColor: '#154E8A', discBg: '#E8F2FC' };
  }
  if (key.includes('electr')) {
    return { Icon: Zap, iconColor: '#9A4D06', discBg: '#FEF4E2' };
  }
  if (key.includes('ac')) {
    return { Icon: Snowflake, iconColor: '#3730A3', discBg: '#EEF2FF' };
  }
  if (key.includes('carpent')) {
    return { Icon: Hammer, iconColor: '#7C3D18', discBg: '#F6EDE4' };
  }
  return { Icon: Wrench, iconColor: '#2A1228', discBg: '#F4EDF3' };
}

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
  return `${hour12}:${String(m).padStart(2, '0')} ₹${suffix}`;
}

function formatSlotLabel(slot: string): string {
  const parts = slot.split('-');
  if (parts.length !== 2) return slot;
  return `${formatTimePart(parts[0])} – ₹${formatTimePart(parts[1])}`;
}

export default function CustomerExplorePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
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
  const [bookingPrepOpen, setBookingPrepOpen] = useState(false);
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
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [landmark, setLandmark] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [preferredContact, setPreferredContact] = useState<'CALL' | 'WHATSAPP' | 'SMS'>('CALL');
  const [slaPriority, setSlaPriority] = useState<'STANDARD' | 'URGENT' | 'EMERGENCY'>('STANDARD');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (bookingService && currentUser?.phone && !contactPhone) {
      setContactPhone(currentUser.phone);
    }
    if (bookingService && !address && typeof window !== 'undefined') {
      const savedAddr = localStorage.getItem('mender_saved_address');
      if (savedAddr) setAddress(savedAddr);
    }
  }, [bookingService, currentUser, contactPhone, address]);

  const refreshCustomerBookings = useCallback(() => {
    const token = getStoredToken();
    const user = getStoredUser<User>();
    if (!token || user?.role !== 'CUSTOMER') {
      setCustomerBookings([]);
      return;
    }
    apiRequest<{ bookings: BookingItem[] }>('/bookings/my')
      .then((res) => setCustomerBookings(res.bookings ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function syncAuth() {
      const token = getStoredToken();
      const user = getStoredUser<User>();
      const validUser = token && user ? user : null;
      setCurrentUser(validUser);
      if (validUser?.role === 'CUSTOMER') {
        refreshCustomerBookings();
      } else {
        setCustomerBookings([]);
      }
    }

    const urlCat = new URLSearchParams(window.location.search).get('category');
    if (urlCat) {
      setCategory(urlCat);
    }

    syncAuth();
    window.addEventListener('storage', syncAuth);
    window.addEventListener('focus', syncAuth);
    window.addEventListener('serveflow-auth-changed', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('focus', syncAuth);
      window.removeEventListener('serveflow-auth-changed', syncAuth);
    };
  }, [refreshCustomerBookings]);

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

  const activeBookingServiceIds = useMemo(() => {
    return new Set(
      customerBookings
        .filter((b) => ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status))
        .map((b) => b.serviceId),
    );
  }, [customerBookings]);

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
      router.push('/login?next=/explore');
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

    refreshCustomerBookings();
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
    if (contactPhone.trim().length > 0 && contactPhone.trim().length < 7) {
      setModalError('Please enter a valid direct phone number (min 7 digits).');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: bookingService.id,
          address: address.trim(),
          landmark: landmark.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          alternatePhone: alternatePhone.trim() || undefined,
          preferredContact,
          slaPriority,
          notes: notes.trim() || undefined,
          scheduledDate,
          timeSlot,
        }),
      });
      const bookedName = bookingService.name;
      setBookingService(null);
      setAddress('');
      setLandmark('');
      setAlternatePhone('');
      setPreferredContact('CALL');
      setSlaPriority('STANDARD');
      setNotes('');
      setToast(`Booking requested for "₹${bookedName}". Track SLA & status in My Bookings.`);
      refreshCustomerBookings();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  function renderRoleActionButton(svc: ServiceItem, size: 'card' | 'modal') {
    const pad = size === 'modal' ? 'px-5 py-2' : 'px-3 py-2';

    if (!currentUser) {
      return (
        <Link
          href="/login?next=/explore"
          className={`btn-press btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent bg-[#2244FF] ₹${pad} text-xs font-semibold text-white shadow-xs hover:bg-[#1834D9] active:bg-[#1228B3]`}
        >
          <LogIn className="h-3.5 w-3.5" />
          Sign in to Book
        </Link>
      );
    }

    if (currentUser.role === 'PROVIDER') {
      return (
        <Link
          href="/provider"
          className={`btn-press btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent bg-[#2A1228] ₹${pad} text-xs font-semibold text-[#F9F8F6] shadow-xs hover:bg-[#170816] active:bg-[#170816]`}
        >
          <Briefcase className="h-3.5 w-3.5 text-[#F5BE3B]" />
          Open Workbench
        </Link>
      );
    }

    if (currentUser.role === 'ADMIN') {
      return (
        <Link
          href="/services"
          className={`btn-press btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent bg-[#2A1228] ₹${pad} text-xs font-semibold text-[#F9F8F6] shadow-xs hover:bg-[#170816] active:bg-[#170816]`}
        >
          <Settings2 className="h-3.5 w-3.5 text-[#F5BE3B]" />
          Manage in Admin
        </Link>
      );
    }

    const hasActive = activeBookingServiceIds.has(svc.id);
    return (
      <button
        type="button"
        onClick={() => openBookingModal(svc)}
        className={`btn-press btn-sheen whitespace-nowrap rounded-xl border border-transparent bg-[#2244FF] ₹${pad} text-xs font-semibold text-white shadow-xs hover:bg-[#1834D9] active:bg-[#1228B3]`}
      >
        {hasActive ? 'Book Another' : 'Select Slot'}
      </button>
    );
  }

  return (
    <PortalShell>
      {/* 20% Deep Aubergine Hero Banner */}
      <section className="animate-fade-up mb-6 overflow-hidden rounded-2xl border border-[#4B2748] bg-[#2A1228] p-6 text-[#F9F8F6] shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4B2748] bg-[#170816] px-3 py-1 text-xs font-medium text-[#D8C7D6]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F5BE3B]" />
              Verified Professionals · Conflict-Guarded Slots
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#F9F8F6] sm:text-3xl">
              Book trusted home services in seconds
            </h1>
            <p className="mt-2 text-sm text-[#D8C7D6]">
              Transparent upfront pricing, real-time slot scheduling, and verified local experts.
            </p>
          </div>

          <div className="flex w-full max-w-md items-center rounded-xl border border-[#4B2748] bg-[#170816] p-1.5 transition focus-within:border-[#F5BE3B] focus-within:ring-2 focus-within:ring-[#F5BE3B]/25">
            <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#D8C7D6]/80" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cleaning, plumbing, AC repair..."
              className="w-full bg-transparent px-3 py-2 text-sm text-[#F9F8F6] placeholder-[#D8C7D6]/60 outline-hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="mr-1 rounded-md p-1 text-[#D8C7D6]/80 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Provider Context Banner */}
      {currentUser?.role === 'PROVIDER' && (
        <div className="animate-fade-up mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] px-4 py-3 text-xs font-medium text-[#2A1228]">
          <span className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 shrink-0 text-[#1834D9]" />
            Signed in as Provider — switch to a Customer account to book services
          </span>
          <Link
            href="/provider"
            className="font-semibold text-[#1834D9] underline hover:text-[#2A1228]"
          >
            Open Provider Workbench →
          </Link>
        </div>
      )}

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] px-4 py-3 text-xs font-semibold text-[#2A1228]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1834D9]" />
            {toast}
          </span>
          <div className="flex items-center gap-3">
            {currentUser?.role === 'CUSTOMER' && (
              <button
                type="button"
                onClick={() => router.push('/my-bookings')}
                className="font-semibold text-[#1834D9] underline hover:text-[#2A1228]"
              >
                View My Bookings →
              </button>
            )}
            <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-4 py-3 text-xs font-medium text-[#C2183A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Unified Filter & Sort Toolbar Card */}
      <div className="material-card mb-6 flex flex-col gap-3 rounded-2xl p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {['ALL', ...categories].map((cat) => {
            const { Icon, iconColor, discBg } = getCategoryMeta(cat);
            const isSelected = category === cat;
            return (
              <button
                type="button"
                key={cat}
                onClick={() => setCategory(cat)}
                className={`btn-press group inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ₹${
                  isSelected
                    ? 'border-[#2A1228] bg-[#F4EDF3] text-[#2A1228] ring-1 ring-[#2A1228]'
                    : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#171317] hover:bg-[#E3DFDA]/70'
                }`}
              >
                <span
                  className="icon-tilt inline-flex h-5 w-5 items-center justify-center rounded-full"
                  style={{ backgroundColor: discBg, color: iconColor }}
                >
                  <Icon className="h-3 w-3" />
                </span>
                {cat === 'ALL' ? 'All Services' : cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DBD6D0] pt-3 lg:border-t-0 lg:pt-0">
          <span className="rounded-lg border border-[#DBD6D0] bg-[#EFECE9] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#473F47]">
            {sortedServices.length} {sortedServices.length === 1 ? 'service' : 'services'}
          </span>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#625A62]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort services"
              className="rounded-xl border border-[#797279] bg-white px-3 py-2 text-xs font-semibold text-[#171317] outline-hidden focus:border-[#2A1228]"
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
      </div>

      {/* Service Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="skeleton-shimmer h-80 rounded-2xl border border-[#DBD6D0]" />
          ))}
        </div>
      ) : sortedServices.length === 0 ? (
        <div className="material-card rounded-2xl p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#625A62]" />
          <p className="mt-3 text-sm font-semibold text-[#171317]">No matching services</p>
          <p className="mt-1 text-xs text-[#625A62]">Try clearing your category or search query.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sortedServices.map((svc, idx) => {
            const catMeta = getCategoryMeta(svc.category);
            const CatIcon = catMeta.Icon;
            const hasActiveBooking =
              currentUser?.role === 'CUSTOMER' && activeBookingServiceIds.has(svc.id);

            return (
              <div
                key={svc.id}
                onClick={() => openDetailModal(svc)}
                style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
                className="material-card material-card-hover animate-fade-up group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl"
              >
                <div>
                  <div className="relative h-36 w-full overflow-hidden bg-[#EFECE9]">
                    <img
                      src={getServiceImage(svc.name, svc.category)}
                      alt={`${svc.name} — ₹${svc.category}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#170816]/75 via-[#170816]/15 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-95" />
                    <div className="img-caption-reveal pointer-events-none absolute right-3 top-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#2244FF] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                        <Info className="h-3 w-3" />
                        Quick View
                      </span>
                    </div>
                    <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate rounded-lg border border-white/25 bg-[#F9F8F6]/96 px-2 py-1 text-[11px] font-semibold text-[#171317]">
                        <span
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: catMeta.discBg, color: catMeta.iconColor }}
                        >
                          <CatIcon className="h-2.5 w-2.5" />
                        </span>
                        <span className="truncate">{svc.category}</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2A1228]/90 px-2 py-1 text-[11px] font-semibold text-[#F9F8F6] tabular-nums">
                        {svc.avgRating != null && (
                          <span className="inline-flex items-center gap-0.5 text-[#EAD09C]">
                            <Star className="h-3 w-3 fill-[#EAD09C] text-[#EAD09C]" />
                            {svc.avgRating}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {svc.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#171317] transition group-hover:text-[#2A1228]">
                        {svc.name}
                      </h3>
                      {hasActiveBooking && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#1834D9]" />
                          Active Booking
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#473F47]">
                      {svc.description}
                    </p>

                    <div className="mt-2.5 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#B5DBD0] bg-[#E9F5F1] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#0F5C48]">
                        <ShieldCheck className="h-3 w-3" />
                        {getTradeOperationalSpec(svc.category).warrantyDays}d Warranty
                      </span>
                    </div>

                    <div className="spec-grid mt-3 grid-cols-2">
                      <div className="bg-[#F9F8F6] px-3 py-2">
                        <p className="spec-label">Duration</p>
                        <p className="spec-value font-mono-num">{svc.durationMinutes} min</p>
                      </div>
                      <div className="bg-[#F9F8F6] px-3 py-2">
                        <p className="spec-label">Reviews</p>
                        <p className="spec-value font-mono-num">
                          {svc.avgRating != null
                            ? `${svc.avgRating}★ (${svc.reviewCount ?? 1})`
                            : 'New'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="mx-5 mb-5 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DBD6D0] pt-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <p className="text-[11px] text-[#625A62]">Starting at</p>
                    <p className="text-xl font-bold text-[#171317] tabular-nums">₹${svc.basePrice}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDetailModal(svc)}
                      className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#DBD6D0] bg-white px-3 py-2 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
                    >
                      <Info className="h-3.5 w-3.5 text-[#473F47]" />
                      Details
                    </button>
                    {renderRoleActionButton(svc, 'card')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Detail Modal */}
      {detailService &&
        (() => {
          const tradeSpec = getTradeOperationalSpec(detailService.category);
          return (
            <div
              className="animate-fade-in mender-modal-backdrop"
              onClick={() => setDetailService(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ '--modal-max-w': '44rem' } as React.CSSProperties}
                className="animate-scale-in mender-modal-panel border border-[#DBD6D0] bg-white p-0 shadow-2xl"
              >
            {/* Sticky Header */}
            <div className="mender-modal-header flex items-center justify-between gap-3 border-b border-[#DBD6D0] bg-[#F9F8F6]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                    {detailService.category}
                  </span>
                  {currentUser?.role === 'CUSTOMER' &&
                    activeBookingServiceIds.has(detailService.id) && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#BFCBFF] bg-[#ECEFFF] px-2 py-0.5 text-[10px] font-semibold text-[#1834D9]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2244FF]" />
                        Active Booking
                      </span>
                    )}
                </div>
                <h2 className="mt-1 truncate text-base font-bold text-[#171317]">
                  {detailService.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailService(null)}
                aria-label="Close service details"
                className="btn-press shrink-0 rounded-lg border border-[#DBD6D0] bg-white p-1.5 text-[#473F47] hover:bg-[#E3DFDA] hover:text-[#171317]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="relative h-40 w-full overflow-hidden rounded-xl border border-[#DBD6D0] bg-[#EFECE9]">
                <img
                  src={getServiceImage(detailService.name, detailService.category)}
                  alt={`${detailService.name} — ₹${detailService.category}`}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#170816]/55 via-transparent to-transparent" />
              </div>

              <div className="spec-grid grid-cols-2 sm:grid-cols-4">
                <div className="bg-[#F9F8F6] px-3 py-2.5">
                  <p className="spec-label">Category</p>
                  <p className="spec-value truncate">{detailService.category}</p>
                </div>
                <div className="bg-[#F9F8F6] px-3 py-2.5">
                  <p className="spec-label">Duration</p>
                  <p className="spec-value font-mono-num">{detailService.durationMinutes} min</p>
                </div>
                <div className="bg-[#F9F8F6] px-3 py-2.5">
                  <p className="spec-label">Rating</p>
                  <p className="spec-value font-mono-num">
                    {ratingBreakdown.avg !== null ? `${ratingBreakdown.avg} / 5` : 'New'}
                  </p>
                </div>
                <div className="bg-[#F9F8F6] px-3 py-2.5">
                  <p className="spec-label">Base Rate</p>
                  <p className="spec-value font-mono-num text-[#2A1228]">
                    ₹${detailService.basePrice}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#625A62]">
                  Service Scope
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#473F47]">
                  {detailService.description}
                </p>
              </div>

              {/* Trade Inclusions & Homeowner Preparation */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#B5DBD0] bg-[#E9F5F1]/65 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F5C48]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    What&apos;s Included
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-[#171317]">
                    {tradeSpec.whatsIncluded.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F5C48]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#EAD09C] bg-[#FEF6E6]/75 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#854D0E]">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Homeowner Preparation
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-[#171317]">
                    {tradeSpec.homeownerPrep.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#854D0E]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2A1228]">
                    <ShieldCheck className="h-4 w-4 text-[#2244FF]" />
                    {tradeSpec.warrantyLabel}
                  </span>
                  <span className="rounded-md bg-[#2A1228] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#F9F8F6]">
                    {tradeSpec.warrantyDays}-DAY GUARANTEE · {tradeSpec.arrivalSla}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#473F47]">
                  {tradeSpec.warrantyCoverage}
                </p>
              </div>

              {/* Rating Breakdown */}
              <div className="rounded-xl border border-[#DBD6D0] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#171317]">Customer Rating Breakdown</p>
                  {ratingBreakdown.avg !== null ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171317] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                      {ratingBreakdown.avg} / 5 ({detailService.reviewCount ?? ratingBreakdown.total}{' '}
                      reviews)
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#625A62]">No reviews yet</span>
                  )}
                </div>

                {ratingBreakdown.total > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = ratingBreakdown.counts[stars] ?? 0;
                      const pct = Math.round((count / ratingBreakdown.total) * 100);
                      return (
                        <div key={stars} className="flex items-center gap-2 text-[11px]">
                          <span className="w-7 font-semibold text-[#473F47] tabular-nums">
                            {stars}★
                          </span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFECE9]">
                            <div
                              className="h-full rounded-full bg-[#854D0E]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-6 text-right text-[#625A62] tabular-nums">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Customer Reviews */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#171317]">Recent Customer Reviews</p>
                {detailLoading ? (
                  <div className="space-y-2">
                    {[1, 2].map((i) => (
                      <div key={i} className="skeleton-shimmer h-16 rounded-xl border border-[#DBD6D0]" />
                    ))}
                  </div>
                ) : detailError ? (
                  <div className="rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-3 text-xs text-[#C2183A]">
                    {detailError}
                  </div>
                ) : detailReviews.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#DBD6D0] p-4 text-center text-xs text-[#625A62]">
                    Be the first to review this service after booking!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {detailReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#171317]">{rev.customer.name}</span>
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#854D0E] tabular-nums">
                            <Star className="h-3 w-3 fill-[#854D0E] text-[#854D0E]" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 text-[#473F47]">&ldquo;{rev.comment}&rdquo;</p>
                        <p className="mt-1 text-[10px] text-[#625A62] tabular-nums">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex items-center justify-between border-t border-[#DBD6D0] bg-[#F9F8F6] px-6 py-4">
              <div>
                <p className="text-[11px] text-[#625A62]">Starting at</p>
                <p className="font-mono-num text-lg font-bold text-[#171317]">
                  ₹${detailService.basePrice}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDetailService(null)}
                  className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
                >
                  Close
                </button>
                {renderRoleActionButton(detailService, 'modal')}
              </div>
            </div>
          </div>
        </div>
          );
        })()}

      {/* Slot Booking Modal */}
      {bookingService &&
        (() => {
          const bookingSpec = getTradeOperationalSpec(bookingService.category);
          return (
        <div
          className="animate-fade-in mender-modal-backdrop"
          onClick={() => setBookingService(null)}
        >
          <form
            onSubmit={submitBooking}
            onClick={(e) => e.stopPropagation()}
            style={{ '--modal-max-w': '34rem' } as React.CSSProperties}
            className="animate-scale-in mender-modal-panel border border-[#DBD6D0] bg-white p-0 shadow-2xl"
          >
            {/* Sticky Header */}
            <div className="mender-modal-header flex items-start justify-between border-b border-[#DBD6D0] bg-[#F9F8F6]">
              <div>
                <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                  {bookingService.category}
                </span>
                <h2 className="mt-1 text-base font-bold text-[#171317]">{bookingService.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingService(null)}
                aria-label="Close booking modal"
                className="btn-press rounded-lg border border-[#DBD6D0] bg-white p-1.5 text-[#473F47] hover:bg-[#E3DFDA] hover:text-[#171317]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="mender-modal-body space-y-3.5">
              <div className="spec-grid grid-cols-3">
                <div className="bg-[#F9F8F6] px-3 py-2">
                  <p className="spec-label">Date</p>
                  <p className="spec-value font-mono-num">{scheduledDate}</p>
                </div>
                <div className="bg-[#F9F8F6] px-3 py-2">
                  <p className="spec-label">Window</p>
                  <p className="spec-value font-mono-num">{formatSlotLabel(timeSlot)}</p>
                </div>
                <div className="bg-[#F9F8F6] px-3 py-2">
                  <p className="spec-label">Duration / Rate</p>
                  <p className="spec-value font-mono-num">
                    {bookingService.durationMinutes}m · ₹${bookingService.basePrice}
                  </p>
                </div>
              </div>

              {/* Expandable Prep & Warranty Checklist */}
              <div className="overflow-hidden rounded-xl border border-[#DBD6D0] bg-[#F9F8F6]">
                <button
                  type="button"
                  aria-expanded={bookingPrepOpen}
                  onClick={() => setBookingPrepOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#171317] hover:bg-[#EFECE9]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ClipboardCheck className="h-3.5 w-3.5 text-[#2244FF]" />
                    Prep checklist ({bookingSpec.homeownerPrep.length} steps) &amp;{' '}
                    {bookingSpec.warrantyDays}-day guarantee
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#473F47] transition-transform duration-200 ₹${
                      bookingPrepOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div className="accordion-panel" data-open={bookingPrepOpen ? 'true' : 'false'}>
                  <div className="accordion-inner">
                    <div className="space-y-2.5 border-t border-[#DBD6D0] bg-white p-3.5 text-[11px] text-[#473F47]">
                      <div>
                        <p className="font-bold text-[#0F5C48]">Included Scope</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          {bookingSpec.whatsIncluded.slice(0, 3).map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold text-[#854D0E]">Before Your Mender Arrives</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          {bookingSpec.homeownerPrep.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {modalError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-3 text-xs font-medium text-[#C2183A]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#171317]">
                  <Calendar className="h-3.5 w-3.5 text-[#2244FF]" />
                  Select Date
                </label>
                <div className="overflow-x-auto pb-1">
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                    {days.map((d) => (
                      <button
                        type="button"
                        key={d.iso}
                        onClick={() => setScheduledDate(d.iso)}
                        className={`btn-press rounded-xl border py-2 text-center ₹${
                          scheduledDate === d.iso
                            ? 'border-[#2A1228] bg-[#2A1228] text-[#F9F8F6]'
                            : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#171317] hover:bg-[#E3DFDA]'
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
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#171317]">
                  <Clock className="h-3.5 w-3.5 text-[#2244FF]" />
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
                        className={`btn-press flex flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-xs font-semibold ₹${
                          isPast
                            ? 'cursor-not-allowed border-[#DBD6D0] bg-[#EFECE9] text-[#625A62]'
                            : timeSlot === slot
                              ? 'border-[#2A1228] bg-[#F4EDF3] text-[#2A1228] ring-1 ring-[#2A1228]'
                              : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#473F47] hover:bg-[#E3DFDA] hover:text-[#171317]'
                        }`}
                      >
                        <span>{formatSlotLabel(slot)}</span>
                        {isPast && (
                          <span className="mt-0.5 text-[10px] font-medium text-[#625A62]">
                            Passed
                          </span>
                        )}
                        {!isPast && alreadyBooked && (
                          <span className="mt-0.5 rounded bg-[#FEF6E6] px-1.5 py-0.5 text-[10px] font-semibold text-[#854D0E]">
                            Already booked
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#171317]">
                    <MapPin className="h-3.5 w-3.5 text-[#2244FF]" />
                    Service Address
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      setModalError('');
                      setDetectingLoc(true);
                      try {
                        const detected = await detectCurrentLocation();
                        setAddress(detected);
                      } catch (err) {
                        setModalError(err instanceof Error ? err.message : 'Unable to detect location.');
                      } finally {
                        setDetectingLoc(false);
                      }
                    }}
                    disabled={detectingLoc}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#BFCBFF] bg-[#ECEFFF] px-2.5 py-1 text-[11px] font-semibold text-[#1834D9] transition hover:bg-[#DCE3FF] disabled:opacity-60"
                  >
                    {detectingLoc ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <LocateFixed className="h-3 w-3" />
                    )}
                    {detectingLoc ? 'Detecting...' : 'Detect Current Location'}
                  </button>
                </div>
                <div className="mb-2 flex gap-2">
                  {ADDRESS_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() => setAddress(preset.value)}
                      className="rounded-lg border border-[#DBD6D0] bg-[#F9F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#473F47] hover:border-[#CDB8CB] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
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
                  placeholder="House/Flat no., building name, street"
                  className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
                    Direct Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+1-555-0199"
                    className="w-full rounded-xl border border-[#797279] bg-white px-3 py-2 text-xs text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
                    Alternate Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                    placeholder="Backup contact number"
                    className="w-full rounded-xl border border-[#797279] bg-white px-3 py-2 text-xs text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">
                  Landmark / Floor / Gate Code (optional)
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Central Clocktower, 4th floor, Gate #0000"
                  className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-xs text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#171317]">Preferred Contact</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['CALL', 'WHATSAPP', 'SMS'] as const).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setPreferredContact(ch)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ₹${
                          preferredContact === ch
                            ? 'border-[#2244FF] bg-[#ECEFFF] text-[#1834D9]'
                            : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#473F47] hover:bg-[#EFECE9]'
                        }`}
                      >
                        {ch === 'WHATSAPP' ? 'WhatsApp' : ch === 'SMS' ? 'SMS' : 'Call'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#171317]">Ticket SLA Window</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'STANDARD', label: 'Std · 24h' },
                        { id: 'URGENT', label: 'Urg · 6h' },
                        { id: 'EMERGENCY', label: 'Emg · 2h' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSlaPriority(opt.id)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ₹${
                          slaPriority === opt.id
                            ? opt.id === 'EMERGENCY'
                              ? 'border-[#C2183A] bg-[#FFF0F3] text-[#C2183A]'
                              : opt.id === 'URGENT'
                                ? 'border-[#A86207] bg-[#FEF6E6] text-[#854D0E]'
                                : 'border-[#2244FF] bg-[#ECEFFF] text-[#1834D9]'
                            : 'border-[#DBD6D0] bg-[#F9F8F6] text-[#473F47] hover:bg-[#EFECE9]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">
                  Notes for Provider (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, appliance model, issue details..."
                  className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2A1228]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold text-[#473F47]">
                <span className="rounded-md bg-[#EFECE9] px-2 py-1">
                  Fixed ₹${bookingService.basePrice} base rate
                </span>
                <span className="rounded-md bg-[#E9F5F1] px-2 py-1 text-[#0F5C48]">
                  {bookingSpec.warrantyDays}d workmanship warranty
                </span>
                <span className="rounded-md bg-[#F4EDF3] px-2 py-1 text-[#2A1228]">
                  Free cancel pre-dispatch
                </span>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex items-center justify-between border-t border-[#DBD6D0] bg-[#F9F8F6] px-6 py-4">
              <div>
                <p className="text-[11px] text-[#625A62]">Estimated Total</p>
                <p className="font-mono-num text-lg font-bold text-[#171317]">
                  ₹${bookingService.basePrice}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBookingService(null)}
                  className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2.5 text-xs font-semibold text-[#171317] hover:bg-[#E3DFDA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || isSlotPastForDate(timeSlot, scheduledDate)}
                  className="btn-press btn-sheen inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9] active:bg-[#1228B3] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {submitting ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </form>
        </div>
          );
        })()}
    </PortalShell>
  );
}
