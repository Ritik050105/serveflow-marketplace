'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  Ban,
  CheckCircle2,
  Eye,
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
          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            {toast}
          </span>
          <button onClick={() => setToast('')} className="text-teal-700 hover:text-teal-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search providers by name, email, specialty..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 outline-hidden transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort providers"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden focus:border-teal-600"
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
            className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold ${
              filter === status
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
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
            <div key={i} className="skeleton-shimmer h-20 rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="material-card rounded-2xl border-dashed p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">No providers in this view</p>
          <p className="mt-1 text-xs text-slate-500">
            Switch filters or clear search to view other provider accounts.
          </p>
        </div>
      ) : (
        <div className="material-card animate-fade-up overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Provider</th>
                  <th className="px-5 py-3">Specialty</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Fulfillment</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setInspecting(p)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal-200/70 bg-teal-50 text-xs font-semibold text-teal-800">
                          {initialsOf(p.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.email}
                            {p.phone ? ` · ${p.phone}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {p.specialty ?? <span className="text-slate-400">General</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <ProviderStatusBadge status={p.providerStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                      {p.completedJobs} completed · {p.totalJobs} total
                    </td>
                    <td className="px-5 py-3.5">
                      {p.avgRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {p.avgRating}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">No reviews</span>
                      )}
                    </td>
                    <td
                      className="px-5 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => setInspecting(p)}
                          className="btn-press inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                        {p.providerStatus !== 'APPROVED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'APPROVED')}
                            className="btn-press inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
                            Approve
                          </button>
                        )}
                        {p.providerStatus !== 'SUSPENDED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'SUSPENDED')}
                            className="btn-press inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100/80 disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-over Provider Inspector Drawer */}
      {inspecting && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setInspecting(null)} />
          <div className="animate-slide-right relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-slate-200 bg-white p-6 shadow-2xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-sm font-semibold text-teal-800">
                    {initialsOf(inspecting.name)}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{inspecting.name}</h2>
                    <p className="text-xs text-slate-500">{inspecting.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setInspecting(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <span className="text-xs font-medium text-slate-600">Verification Status</span>
                <ProviderStatusBadge status={inspecting.providerStatus} />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">Total Jobs</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {inspecting.totalJobs}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">Completed</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {inspecting.completedJobs}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">Avg Rating</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {inspecting.avgRating ?? '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Specialty</span>
                  <span className="font-semibold text-slate-900">
                    {inspecting.specialty ?? 'General Home Services'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-semibold text-slate-900">
                    {inspecting.phone ?? 'Not listed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Joined</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {new Date(inspecting.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 border-t border-slate-200 pt-4">
              {inspecting.providerStatus !== 'APPROVED' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'APPROVED')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                  Approve Provider
                </button>
              )}
              {inspecting.providerStatus !== 'PENDING' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'PENDING')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Set Pending
                </button>
              )}
              {inspecting.providerStatus !== 'SUSPENDED' && (
                <button
                  disabled={busyId === inspecting.id}
                  onClick={() => updateStatus(inspecting, 'SUSPENDED')}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Suspend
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
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        </div>
      }
    >
      <AdminProvidersContent />
    </Suspense>
  );
}
