'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ProviderStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { ProviderStatus, ProviderSummary } from '@/lib/types';

type SortOption = 'top_rated' | 'completed_jobs' | 'total_jobs' | 'name_asc';

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function parseProviderStatus(raw: string | null): 'ALL' | ProviderStatus {
  if (!raw) return 'ALL';
  const upper = raw.toUpperCase();
  if (upper === 'PENDING' || upper === 'APPROVED' || upper === 'SUSPENDED') {
    return upper;
  }
  return 'ALL';
}

function AdminProvidersContent() {
  const searchParams = useSearchParams();
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [filter, setFilter] = useState<'ALL' | ProviderStatus>(() =>
    parseProviderStatus(searchParams.get('status')),
  );
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('top_rated');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyStatus, setBusyStatus] = useState<ProviderStatus | null>(null);
  const [inspecting, setInspecting] = useState<ProviderSummary | null>(null);

  const inspectingIdRef = useRef<string | null>(null);
  inspectingIdRef.current = inspecting?.id ?? null;

  useEffect(() => {
    setFilter(parseProviderStatus(searchParams.get('status')));
  }, [searchParams]);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ providers: ProviderSummary[] }>('/admin/providers');
      setProviders(res.providers);
      if (inspectingIdRef.current) {
        const refreshed = res.providers.find((p) => p.id === inspectingIdRef.current);
        setInspecting(refreshed ?? null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load providers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  useEffect(() => {
    if (!inspecting) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setInspecting(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspecting]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = providers.filter((p) => {
      if (filter !== 'ALL' && p.providerStatus !== filter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          (p.specialty ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'completed_jobs':
          return b.completedJobs - a.completedJobs || (b.avgRating ?? -1) - (a.avgRating ?? -1);
        case 'total_jobs':
          return b.totalJobs - a.totalJobs || b.completedJobs - a.completedJobs;
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'top_rated':
        default:
          return (b.avgRating ?? -1) - (a.avgRating ?? -1) || b.completedJobs - a.completedJobs;
      }
    });
  }, [providers, filter, search, sortBy]);

  async function updateStatus(provider: ProviderSummary, status: ProviderStatus) {
    setBusyId(provider.id);
    setBusyStatus(status);
    setError('');
    try {
      await apiRequest(`/admin/providers/${provider.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setToast(`${provider.name} updated to ${status.toLowerCase()}.`);
      await loadProviders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update provider status.');
    } finally {
      setBusyId(null);
      setBusyStatus(null);
    }
  }

  return (
    <AdminShell
      title="Providers"
      subtitle="Verify incoming provider applications, inspect performance, and manage access"
      actions={
        <button
          onClick={loadProviders}
          disabled={loading}
          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-[#2A1228]/25 bg-[#F4EDF3] px-4 py-2.5 text-xs font-semibold text-[#2A1228]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1834D9]" />
            {toast}
          </span>
          <button
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
            className="text-[#1834D9] hover:text-[#2A1228]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-4 py-2.5 text-xs font-medium text-[#C2183A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#625A62]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search providers by name, email, specialty..."
            className="w-full rounded-xl border border-[#797279] bg-[#FFFFFF] py-2 pl-9 pr-8 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2 rounded p-0.5 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#625A62]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort providers"
            className="rounded-xl border border-[#797279] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
          >
            <option value="top_rated">Sort: Top Rated</option>
            <option value="completed_jobs">Completed Jobs</option>
            <option value="total_jobs">Total Jobs</option>
            <option value="name_asc">Name A-Z</option>
          </select>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {(['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
              filter === status
                ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                : 'border border-[#DBD6D0] bg-[#FFFFFF] text-[#473F47] hover:bg-[#F4EDF3] hover:text-[#2A1228]'
            }`}
          >
            {status === 'ALL'
              ? 'All Providers'
              : status === 'PENDING'
                ? 'Pending Review'
                : status === 'APPROVED'
                  ? 'Verified'
                  : 'Suspended'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer h-20 rounded-2xl border border-[#DBD6D0]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DBD6D0] bg-[#FFFFFF] p-12 text-center shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <p className="text-sm font-semibold text-[#171317]">No providers in this view</p>
          <p className="mt-1 text-xs text-[#625A62]">
            Switch filters or clear search to view other provider accounts.
          </p>
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
                <tr>
                  <th className="px-5 py-3">Provider</th>
                  <th className="px-5 py-3">Specialty</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Fulfillment</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DBD6D0]">
                {filtered.map((p) => {
                  const isRowBusy = busyId === p.id;
                  const isApproving = isRowBusy && busyStatus === 'APPROVED';
                  const isSuspending = isRowBusy && busyStatus === 'SUSPENDED';
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setInspecting(p)}
                      className="cursor-pointer transition-colors hover:bg-[#E3DFDA]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#2A1228]/20 bg-[#F4EDF3] text-xs font-semibold text-[#2A1228]">
                            {initialsOf(p.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-[#171317]">{p.name}</p>
                            <p className="text-[11px] text-[#625A62]">
                              {p.email}
                              {p.phone ? ` · ${p.phone}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#473F47]">
                        {p.specialty ?? <span className="text-[#625A62]">General</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <ProviderStatusBadge status={p.providerStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-[#473F47] tabular-nums">
                        {p.completedJobs} completed · {p.totalJobs} total
                      </td>
                      <td className="px-5 py-3.5">
                        {p.avgRating !== null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#854D0E] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#854D0E] text-[#854D0E]" />
                            {p.avgRating}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#625A62]">No reviews</span>
                        )}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setInspecting(p)}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228]"
                          >
                            <Eye className="h-3 w-3" />
                            Inspect
                          </button>
                          {p.providerStatus !== 'APPROVED' && (
                            <button
                              disabled={isRowBusy}
                              onClick={() => updateStatus(p, 'APPROVED')}
                              className="btn-press inline-flex items-center gap-1 rounded-lg bg-[#2244FF] px-3 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                            >
                              {isApproving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" />
                              )}
                              {isApproving ? 'Approving...' : 'Approve'}
                            </button>
                          )}
                          {p.providerStatus !== 'SUSPENDED' && (
                            <button
                              disabled={isRowBusy}
                              onClick={() => updateStatus(p, 'SUSPENDED')}
                              className="btn-press inline-flex items-center gap-1 rounded-lg border border-[#F5C2CD] bg-[#FFF0F3] px-3 py-1.5 text-[11px] font-semibold text-[#C2183A] hover:bg-[#FAD6DC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                            >
                              {isSuspending ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Ban className="h-3.5 w-3.5" />
                              )}
                              {isSuspending ? 'Suspending...' : 'Suspend'}
                            </button>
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

      {/* Slide-over Provider Inspector Drawer */}
      {inspecting && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#2A1228]/35 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-dvh max-h-dvh w-full max-w-md flex-col justify-between overflow-hidden border-l border-[#DBD6D0] bg-[#FFFFFF] p-5 shadow-2xl sm:p-6">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              <div className="flex items-start justify-between border-b border-[#DBD6D0] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2A1228]/20 bg-[#F4EDF3] text-sm font-semibold text-[#2A1228]">
                    {initialsOf(inspecting.name)}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#171317]">{inspecting.name}</h2>
                    <p className="text-xs text-[#473F47]">{inspecting.email}</p>
                    <span className="mt-1 inline-flex items-center rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-semibold text-[#075985]">
                      {inspecting.specialty ?? 'General Home Services'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setInspecting(null)}
                  aria-label="Close provider inspector"
                  className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#DBD6D0] bg-[#EFECE9] p-3.5">
                <span className="text-xs font-medium text-[#473F47]">Verification Status</span>
                <ProviderStatusBadge status={inspecting.providerStatus} />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#DBD6D0] p-3">
                  <p className="text-[11px] text-[#625A62]">Total Jobs</p>
                  <p className="mt-1 text-lg font-bold text-[#171317] tabular-nums">
                    {inspecting.totalJobs}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DBD6D0] p-3">
                  <p className="text-[11px] text-[#625A62]">Completed</p>
                  <p className="mt-1 text-lg font-bold text-[#171317] tabular-nums">
                    {inspecting.completedJobs}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DBD6D0] p-3">
                  <p className="text-[11px] text-[#625A62]">Avg Rating</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-lg font-bold text-[#854D0E] tabular-nums">
                    {inspecting.avgRating !== null && (
                      <Star className="h-4 w-4 fill-[#854D0E] text-[#854D0E]" />
                    )}
                    {inspecting.avgRating ?? '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#DBD6D0] p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#625A62]">Specialty</span>
                  <span className="font-semibold text-[#171317]">
                    {inspecting.specialty ?? 'General Home Services'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#625A62]">Phone</span>
                  <span className="font-semibold text-[#171317]">
                    {inspecting.phone ?? 'Not listed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#625A62]">Joined</span>
                  <span className="font-semibold text-[#171317] tabular-nums">
                    {new Date(inspecting.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 border-t border-[#DBD6D0] pt-4">
              {inspecting.providerStatus !== 'APPROVED' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'APPROVED')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2244FF] px-3 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {busyId === inspecting.id && busyStatus === 'APPROVED' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {busyId === inspecting.id && busyStatus === 'APPROVED'
                    ? 'Approving...'
                    : 'Approve Provider'}
                </button>
              )}
              {inspecting.providerStatus !== 'PENDING' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'PENDING')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3 py-2.5 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {busyId === inspecting.id && busyStatus === 'PENDING' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  {busyId === inspecting.id && busyStatus === 'PENDING'
                    ? 'Updating...'
                    : 'Set Pending'}
                </button>
              )}
              {inspecting.providerStatus !== 'SUSPENDED' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'SUSPENDED')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3 py-2.5 text-xs font-semibold text-[#C2183A] hover:bg-[#FAD6DC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {busyId === inspecting.id && busyStatus === 'SUSPENDED' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Ban className="h-3.5 w-3.5" />
                  )}
                  {busyId === inspecting.id && busyStatus === 'SUSPENDED'
                    ? 'Suspending...'
                    : 'Suspend'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminProvidersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
        </div>
      }
    >
      <AdminProvidersContent />
    </Suspense>
  );
}
