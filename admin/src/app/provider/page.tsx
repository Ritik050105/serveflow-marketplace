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
      {/* Harbor Navy #1D3557 Provider Summary Header */}
      <section className="animate-fade-up mb-6 rounded-2xl border border-[#2C4B75] bg-[#1D3557] p-6 text-[#FBF9F5] shadow-md">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2C4B75] bg-[#112138] px-3 py-1 text-[11px] font-semibold text-[#EDE8E0]">
                <Briefcase className="h-3.5 w-3.5 text-[#E06D4B]" />
                {providerUser?.specialty ?? 'Service Specialist'}
              </span>
              <ProviderStatusBadge status={providerStatus} />
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#FBF9F5]">
              Provider Workbench{providerUser ? ` · ${providerUser.name}` : ''}
            </h1>
            <p className="mt-1 text-xs text-[#EDE8E0]">
              Accept available requests, manage your time slots, and complete scheduled jobs
            </p>
          </div>
          <button
            type="button"
            onClick={loadJobs}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-[#2C4B75] bg-[#112138] px-4 py-2 text-xs font-semibold text-[#FBF9F5] hover:bg-[#112138] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C] sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {providerStatus === 'APPROVED' && (
          <div className="mt-5 grid gap-3 border-t border-[#2C4B75] pt-5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#2C4B75] bg-[#112138] p-4">
              <p className="text-xs text-[#EDE8E0]/80">Available Requests</p>
              <p className="mt-1 text-2xl font-bold text-[#FBF9F5] tabular-nums">
                {incoming.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#2C4B75] bg-[#112138] p-4">
              <p className="text-xs text-[#EDE8E0]/80">Active Scheduled</p>
              <p className="mt-1 text-2xl font-bold text-[#E06D4B] tabular-nums">{activeJobs}</p>
            </div>
            <div className="rounded-xl border border-[#2C4B75] bg-[#112138] p-4">
              <p className="text-xs text-[#EDE8E0]/80">Completed Jobs</p>
              <p className="mt-1 text-2xl font-bold text-[#5EEAD4] tabular-nums">
                {completedJobs}
              </p>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#5EEAD4] bg-[#CCFBF1] px-4 py-3 text-xs font-semibold text-[#115E59]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-4 py-3 text-xs font-medium text-[#BE123C]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {providerStatus !== 'APPROVED' ? (
        <div className="material-card animate-fade-up mx-auto max-w-lg rounded-2xl p-8 text-center">
          {providerStatus === 'PENDING' ? (
            <Hourglass className="mx-auto h-10 w-10 text-[#D97706]" />
          ) : (
            <Ban className="mx-auto h-10 w-10 text-[#BE123C]" />
          )}
          <h2 className="mt-3 text-lg font-bold text-[#1C1917]">
            {providerStatus === 'PENDING'
              ? 'Provider Verification Pending'
              : 'Provider Account Suspended'}
          </h2>
          <p className="mt-1.5 text-sm text-[#44403C]">
            {providerStatus === 'PENDING'
              ? 'An administrator must approve your account before you can accept customer bookings.'
              : 'Your provider account is currently suspended. Contact an administrator.'}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={loadJobs}
            className="btn-press mt-5 inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#1D3557] px-5 py-2.5 text-xs font-semibold text-[#FBF9F5] hover:bg-[#162A47] active:bg-[#112138] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loading ? 'Checking...' : 'Check Approval Status'}
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex self-start rounded-xl border border-[#E4DDD0] bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('incoming');
                  setCategoryFilter('ALL');
                }}
                className={`btn-press rounded-lg px-4 py-2 text-xs font-semibold ${
                  tab === 'incoming'
                    ? 'bg-[#1D3557] text-[#FBF9F5]'
                    : 'text-[#44403C] hover:text-[#1C1917]'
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
                    ? 'bg-[#1D3557] text-[#FBF9F5]'
                    : 'text-[#44403C] hover:text-[#1C1917]'
                }`}
              >
                My Schedule ({assigned.length})
              </button>
            </div>

            {tab === 'assigned' && (
              <div className="inline-flex self-start rounded-xl border border-[#E4DDD0] bg-white p-1">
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
                        ? 'bg-[#E85D04] text-white'
                        : 'text-[#44403C] hover:text-[#1C1917]'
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
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#78716C]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search service, customer, address..."
                  className="w-full rounded-xl border border-[#8C8275] bg-white py-2 pl-9 pr-8 text-xs text-[#1C1917] outline-hidden transition placeholder:text-[#78716C] focus:border-[#1D3557] focus:ring-2 focus:ring-[#1D3557]/15"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2 rounded p-0.5 text-[#78716C] hover:bg-[#EAE3D5] hover:text-[#1C1917]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-xl border border-[#8C8275] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] outline-hidden focus:border-[#1D3557]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#78716C]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort jobs"
                className="rounded-xl border border-[#8C8275] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] outline-hidden focus:border-[#1D3557]"
              >
                <option value="soonest">Sort: Soonest Slot</option>
                <option value="payout_desc">Highest Payout</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-48 rounded-2xl border border-[#E4DDD0]" />
              ))}
            </div>
          ) : filteredList.length === 0 ? (
            <div className="material-card rounded-2xl p-12 text-center">
              <p className="text-sm font-semibold text-[#1C1917]">
                {tab === 'incoming' ? 'No matching open requests' : 'No matching scheduled jobs'}
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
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
                        <div>
                          <span className="text-[11px] font-semibold text-[#1E4E8C]">
                            {job.service.category}
                          </span>
                          <h3 className="text-base font-bold text-[#1C1917]">{job.service.name}</h3>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <BookingStatusBadge status={job.status} />
                          {overlapWarning && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                              <AlertTriangle className="h-3 w-3 text-[#D97706]" />
                              Overlaps your schedule
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 rounded-xl border border-[#E4DDD0] bg-[#FBF9F5] p-3 text-xs text-[#44403C]">
                        <p className="flex items-center gap-2 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-[#78716C]" />
                          {job.scheduledDate} · {job.timeSlot}
                        </p>
                        <p className="flex items-center gap-2">
                          <UserIcon className="h-3.5 w-3.5 text-[#78716C]" />
                          Customer: {job.customer.name}
                        </p>
                        {tab === 'assigned' && job.customer.phone && (
                          <p className="flex items-center gap-2 font-semibold text-[#1C1917] tabular-nums">
                            <Phone className="h-3.5 w-3.5 text-[#1D3557]" />
                            {job.customer.phone}
                          </p>
                        )}
                        <p className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-[#78716C]" />
                          {job.address}
                        </p>
                      </div>

                      {job.notes && (
                        <p className="mt-2.5 text-xs italic text-[#44403C]">
                          Note: &ldquo;{job.notes}&rdquo;
                        </p>
                      )}

                      {job.review && (
                        <div className="mt-3 rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/60 p-2.5 text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-[#92400E]">
                            <Star className="h-3.5 w-3.5 fill-[#B45309] text-[#B45309]" />
                            {job.review.rating}/5
                          </span>{' '}
                          <span className="text-[#92400E]">&ldquo;{job.review.comment}&rdquo;</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E4DDD0] pt-3.5">
                      <span className="text-base font-bold text-[#1C1917] tabular-nums">
                        ${job.totalPrice}
                      </span>

                      {job.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'accept')}
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#E85D04] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C84B00] active:bg-[#A63D00] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
                        >
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {isBusy ? 'Accepting...' : 'Accept Request'}
                        </button>
                      )}
                      {job.status === 'ACCEPTED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'start')}
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#1D3557] px-4 py-2 text-xs font-semibold text-[#FBF9F5] hover:bg-[#162A47] active:bg-[#112138] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-[#E06D4B]" />
                          )}
                          {isBusy ? 'Starting...' : 'Start Service'}
                        </button>
                      )}
                      {job.status === 'IN_PROGRESS' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'complete')}
                          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#E85D04] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C84B00] active:bg-[#A63D00] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C]"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {isBusy ? 'Completing...' : 'Mark Completed'}
                        </button>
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
