'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Ban,
  Briefcase,
  Calendar,
  CheckCircle2,
  Hourglass,
  Loader2,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  Search,
  Star,
  User as UserIcon,
  X,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { ProviderAnalyticsCards } from '@/components/charts/ProviderAnalyticsCards';
import { BookingStatusBadge, ProviderStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError, getStoredToken, setAuthSession } from '@/lib/api';
import type { BookingItem, ProviderStatus, User } from '@/lib/types';

type ScheduleFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';
type SortOption = 'soonest' | 'payout_desc';

function parseSlotRange(slot: string): { start: number; end: number } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.exec(slot.trim());
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  return end > start ? { start, end } : null;
}

function slotsOverlap(slotA: string, slotB: string): boolean {
  const a = parseSlotRange(slotA);
  const b = parseSlotRange(slotB);
  if (!a || !b) return slotA.trim() === slotB.trim();
  return a.start < b.end && b.start < a.end;
}

export default function ProviderWorkbenchPage() {
  const [tab, setTab] = useState<'incoming' | 'assigned'>('incoming');
  const [providerUser, setProviderUser] = useState<User | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>('APPROVED');
  const [incoming, setIncoming] = useState<BookingItem[]>([]);
  const [assigned, setAssigned] = useState<BookingItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('soonest');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, jobsRes] = await Promise.all([
        apiRequest<{ user: User }>('/auth/me'),
        apiRequest<{
          providerStatus: ProviderStatus;
          incoming: BookingItem[];
          assigned: BookingItem[];
        }>('/bookings/my'),
      ]);
      const token = getStoredToken();
      if (token) setAuthSession(token, meRes.user);
      setProviderUser(meRes.user);
      setProviderStatus(jobsRes.providerStatus);
      setIncoming(jobsRes.incoming);
      setAssigned(jobsRes.assigned);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load provider jobs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function runAction(bookingId: string, action: 'accept' | 'start' | 'complete') {
    setBusyId(bookingId);
    setError('');
    try {
      await apiRequest(`/bookings/${bookingId}/${action}`, { method: 'PATCH' });
      const labels = {
        accept: 'Job accepted and added to My Schedule.',
        start: 'Job marked In Progress.',
        complete: 'Job marked Completed!',
      };
      setToast(labels[action]);
      if (action === 'accept') setTab('assigned');
      await loadJobs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update job.');
    } finally {
      setBusyId(null);
    }
  }

  const activeScheduleBookings = useMemo(
    () => assigned.filter((j) => ['ACCEPTED', 'IN_PROGRESS'].includes(j.status)),
    [assigned],
  );

  const hasOverlapWithSchedule = useCallback(
    (job: BookingItem) =>
      activeScheduleBookings.some(
        (b) => b.scheduledDate === job.scheduledDate && slotsOverlap(b.timeSlot, job.timeSlot),
      ),
    [activeScheduleBookings],
  );

  const categories = useMemo(() => {
    const source = tab === 'incoming' ? incoming : assigned;
    const set = new Set(source.map((j) => j.service.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [tab, incoming, assigned]);

  const filteredList = useMemo(() => {
    const source = tab === 'incoming' ? incoming : assigned;
    const q = search.trim().toLowerCase();

    const filtered = source.filter((job) => {
      if (categoryFilter !== 'ALL' && job.service.category !== categoryFilter) return false;
      if (tab === 'assigned') {
        if (
          scheduleFilter === 'ACTIVE' &&
          !['ACCEPTED', 'IN_PROGRESS'].includes(job.status)
        ) {
          return false;
        }
        if (scheduleFilter === 'COMPLETED' && job.status !== 'COMPLETED') return false;
      }
      if (q) {
        return (
          job.service.name.toLowerCase().includes(q) ||
          job.service.category.toLowerCase().includes(q) ||
          job.customer.name.toLowerCase().includes(q) ||
          job.address.toLowerCase().includes(q) ||
          (job.notes ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'payout_desc') {
        return b.totalPrice - a.totalPrice;
      }
      return (
        a.scheduledDate.localeCompare(b.scheduledDate) || a.timeSlot.localeCompare(b.timeSlot)
      );
    });
  }, [tab, incoming, assigned, categoryFilter, scheduleFilter, search, sortBy]);

  const activeJobs = activeScheduleBookings.length;
  const completedJobs = assigned.filter((j) => j.status === 'COMPLETED').length;

  return (
    <PortalShell requireAuth allowedRoles={['PROVIDER']}>
      {/* Architectural Indigo .glass-dark Provider Command Banner */}
      <section className="glass-dark animate-fade-up relative mb-6 overflow-hidden rounded-2xl p-6 text-[#FAF8F4]">
        <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A5242] bg-[#10241C] px-3 py-1 text-[11px] font-semibold text-[#C8D6CE]">
                <Briefcase className="h-3.5 w-3.5 text-[#E0A334]" />
                {providerUser?.specialty ?? 'Service Specialist'}
              </span>
              <ProviderStatusBadge status={providerStatus} />
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#FAF8F4]">
              Provider Workbench{providerUser ? ` · ${providerUser.name}` : ''}
            </h1>
            <p className="mt-1 text-xs text-[#C8D6CE]">
              Accept available requests, manage your time slots, and complete scheduled jobs
            </p>
          </div>
          <button
            type="button"
            onClick={loadJobs}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-[#2A5242] bg-[#10241C] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:border-[#B8CCC1]/40 hover:bg-[#173328] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56] sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {providerStatus === 'APPROVED' && (
          <div className="relative mt-5 grid gap-3 border-t border-[#2A5242] pt-5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#2A5242] bg-[#10241C]/90 px-4 py-3">
              <p className="text-xs text-[#C8D6CE]">Available Requests</p>
              <p className="mt-1 text-2xl font-bold text-[#FAF8F4] tabular-nums">
                {incoming.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#2A5242] bg-[#10241C]/90 px-4 py-3">
              <p className="text-xs text-[#C8D6CE]">Active Scheduled</p>
              <p className="mt-1 text-2xl font-bold text-[#E0A334] tabular-nums">{activeJobs}</p>
            </div>
            <div className="rounded-xl border border-[#2A5242] bg-[#10241C]/90 px-4 py-3">
              <p className="text-xs text-[#C8D6CE]">Completed Jobs</p>
              <p className="mt-1 text-2xl font-bold text-[#B8CCC1] tabular-nums">
                {completedJobs}
              </p>
            </div>
          </div>
        )}
      </section>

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
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] px-4 py-3 text-xs font-medium text-[#A61C2B]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {providerStatus !== 'APPROVED' ? (
        <div className="material-card animate-fade-up mx-auto max-w-lg rounded-2xl p-8 text-center">
          {providerStatus === 'PENDING' ? (
            <Hourglass className="mx-auto h-10 w-10 text-[#D97706]" />
          ) : (
            <Ban className="mx-auto h-10 w-10 text-[#A61C2B]" />
          )}
          <h2 className="mt-3 text-lg font-bold text-[#1C1A17]">
            {providerStatus === 'PENDING'
              ? 'Provider Verification Pending'
              : 'Provider Account Suspended'}
          </h2>
          <p className="mt-1.5 text-sm text-[#4A453E]">
            {providerStatus === 'PENDING'
              ? 'An administrator must approve your account before you can accept customer bookings.'
              : 'Your provider account is currently suspended. Contact an administrator.'}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={loadJobs}
            className="btn-press mt-5 inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#173328] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#10241C] active:bg-[#10241C] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loading ? 'Checking...' : 'Check Approval Status'}
          </button>
        </div>
      ) : (
        <>
          <ProviderAnalyticsCards incoming={incoming} assigned={assigned} />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex self-start rounded-xl border border-[#DDD6CA] bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('incoming');
                  setCategoryFilter('ALL');
                }}
                className={`btn-press rounded-lg px-4 py-2 text-xs font-semibold ${
                  tab === 'incoming'
                    ? 'bg-[#173328] text-[#FAF8F4]'
                    : 'text-[#4A453E] hover:text-[#1C1A17]'
                }`}
              >
                Incoming Requests ({incoming.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('assigned');
                  setCategoryFilter('ALL');
                }}
                className={`btn-press rounded-lg px-4 py-2 text-xs font-semibold ${
                  tab === 'assigned'
                    ? 'bg-[#173328] text-[#FAF8F4]'
                    : 'text-[#4A453E] hover:text-[#1C1A17]'
                }`}
              >
                My Schedule ({assigned.length})
              </button>
            </div>

            {tab === 'assigned' && (
              <div className="inline-flex self-start rounded-xl border border-[#DDD6CA] bg-white p-1">
                {(
                  [
                    { key: 'ALL', label: 'All' },
                    { key: 'ACTIVE', label: 'Active' },
                    { key: 'COMPLETED', label: 'Completed' },
                  ] as const
                ).map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => setScheduleFilter(item.key)}
                    className={`btn-press rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      scheduleFilter === item.key
                        ? 'bg-[#C23B1D] text-white'
                        : 'text-[#4A453E] hover:text-[#1C1A17]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search, Category & Sort Controls */}
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search service, customer, address..."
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

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-xl border border-[#857D71] bg-white px-3 py-2 text-xs font-semibold text-[#1C1A17] outline-hidden focus:border-[#173328]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#665F56]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort jobs"
                className="rounded-xl border border-[#857D71] bg-white px-3 py-2 text-xs font-semibold text-[#1C1A17] outline-hidden focus:border-[#173328]"
              >
                <option value="soonest">Sort: Soonest Slot</option>
                <option value="payout_desc">Highest Payout</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-48 rounded-2xl border border-[#DDD6CA]" />
              ))}
            </div>
          ) : filteredList.length === 0 ? (
            <div className="material-card rounded-2xl p-12 text-center">
              <p className="text-sm font-semibold text-[#1C1A17]">
                {tab === 'incoming' ? 'No matching open requests' : 'No matching scheduled jobs'}
              </p>
              <p className="mt-1 text-xs text-[#665F56]">
                {search || categoryFilter !== 'ALL'
                  ? 'Try clearing your search or category filter.'
                  : tab === 'incoming'
                    ? 'New customer bookings will appear here automatically.'
                    : 'Accept an incoming request to add it to your schedule.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredList.map((job, idx) => {
                const overlapWarning = tab === 'incoming' && hasOverlapWithSchedule(job);
                const isBusy = busyId === job.id;
                return (
                  <div
                    key={job.id}
                    style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                    className="material-card animate-fade-up flex flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold text-[#1E4D3B]">
                            {job.service.category} · {job.service.durationMinutes} min
                          </span>
                          <h3 className="text-base font-bold text-[#1C1A17]">{job.service.name}</h3>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <BookingStatusBadge status={job.status} />
                          {overlapWarning && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#E8D3A1] bg-[#FBF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#8C5A08]">
                              <AlertTriangle className="h-3 w-3 text-[#D97706]" />
                              Overlaps your schedule
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F4] p-3 text-xs text-[#4A453E]">
                        <p className="flex items-center gap-2 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-[#665F56]" />
                          {job.scheduledDate} · {job.timeSlot}
                        </p>
                        <p className="flex items-center gap-2">
                          <UserIcon className="h-3.5 w-3.5 text-[#665F56]" />
                          Customer: {job.customer.name}
                        </p>
                        {tab === 'assigned' && job.customer.phone && (
                          <p className="flex items-center gap-2 font-semibold text-[#1C1A17] tabular-nums">
                            <Phone className="h-3.5 w-3.5 text-[#173328]" />
                            {job.customer.phone}
                          </p>
                        )}
                        <p className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-[#665F56]" />
                          {job.address}
                        </p>
                      </div>

                      {job.notes && (
                        <p className="mt-2.5 text-xs italic text-[#4A453E]">
                          Note: &ldquo;{job.notes}&rdquo;
                        </p>
                      )}

                      {job.review && (
                        <div className="mt-3 rounded-xl border border-[#E8D3A1] bg-[#FBF3E0]/60 p-2.5 text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-[#8C5A08]">
                            <Star className="h-3.5 w-3.5 fill-[#8C5A08] text-[#8C5A08]" />
                            {job.review.rating}/5
                          </span>{' '}
                          <span className="text-[#8C5A08]">&ldquo;{job.review.comment}&rdquo;</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD6CA] pt-3.5">
                      <span className="text-base font-bold text-[#1C1A17] tabular-nums">
                        ${job.totalPrice}
                      </span>

                      {job.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={isBusy || overlapWarning}
                          onClick={() => runAction(job.id, 'accept')}
                          className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
                        >
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {overlapWarning
                            ? 'Schedule Conflict'
                            : isBusy
                              ? 'Accepting...'
                              : 'Accept Request'}
                        </button>
                      )}
                      {job.status === 'ACCEPTED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'start')}
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#173328] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#10241C] active:bg-[#10241C] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-[#E0A334]" />
                          )}
                          {isBusy ? 'Starting...' : 'Start Service'}
                        </button>
                      )}
                      {job.status === 'IN_PROGRESS' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'complete')}
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {isBusy ? 'Completing...' : 'Mark Completed'}
                        </button>
                      )}
                      {job.status === 'COMPLETED' && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#B8CCC1] bg-[#E9F0EC] px-2.5 py-1 text-[11px] font-semibold text-[#173328]">
                          <CheckCircle2 className="h-3 w-3 text-[#C23B1D]" />
                          Completed · Earned
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </PortalShell>
  );
}
