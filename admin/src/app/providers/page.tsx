'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ProviderStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError } from '@/lib/api';
import type { ProviderStatus, ProviderSummary } from '@/lib/types';

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [filter, setFilter] = useState<'ALL' | ProviderStatus>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadProviders() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ providers: ProviderSummary[] }>('/admin/providers');
      setProviders(res.providers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load providers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProviders();
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return providers;
    return providers.filter((p) => p.providerStatus === filter);
  }, [providers, filter]);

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
      subtitle="Verify incoming provider applications, monitor job ratings, and manage access"
    >
      {toast && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button onClick={() => setToast('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-1.5">
        {(['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              filter === status
                ? 'bg-zinc-900 text-white'
                : 'border border-stone-200 bg-white text-zinc-600 hover:bg-stone-100'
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
            <div key={i} className="h-20 animate-pulse rounded-xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-700">No providers in this view</p>
          <p className="mt-1 text-xs text-zinc-500">
            Switch filters above to view other provider accounts.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-[#fafaf9] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Provider</th>
                  <th className="px-5 py-3">Specialty</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Fulfillment</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-zinc-700">
                          {initialsOf(p.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900">{p.name}</p>
                          <p className="text-[11px] text-zinc-500">
                            {p.email}
                            {p.phone ? ` · ${p.phone}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-600">
                      {p.specialty ?? <span className="text-zinc-400">General</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <ProviderStatusBadge status={p.providerStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-zinc-700 tabular-nums">
                      {p.completedJobs} completed · {p.totalJobs} total
                    </td>
                    <td className="px-5 py-3.5">
                      {p.avgRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-900 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {p.avgRating}
                        </span>
                      ) : (
                        <span className="text-[11px] text-zinc-400">No reviews</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        {p.providerStatus !== 'APPROVED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
                            Approve
                          </button>
                        )}
                        {p.providerStatus !== 'SUSPENDED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'SUSPENDED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-[11px] font-medium text-rose-700 transition hover:bg-rose-100/70 disabled:opacity-50"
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
    </AdminShell>
  );
}
