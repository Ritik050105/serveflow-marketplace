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
      setToast(`${provider.name} is now ${status}.`);
      await loadProviders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update provider status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      title="Service Providers"
      subtitle="Approve new provider applications or suspend inactive accounts"
    >
      {toast && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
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
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === status
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No providers in this filter</p>
          <p className="mt-1 text-sm text-slate-500">
            Switch status tabs to view other registered providers.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Provider</th>
                  <th className="px-6 py-3.5 font-semibold">Specialty</th>
                  <th className="px-6 py-3.5 font-semibold">Status</th>
                  <th className="px-6 py-3.5 font-semibold">Jobs</th>
                  <th className="px-6 py-3.5 font-semibold">Rating</th>
                  <th className="px-6 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.email}
                        {p.phone ? ` · ${p.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {p.specialty ?? <span className="text-slate-400">General</span>}
                    </td>
                    <td className="px-6 py-4">
                      <ProviderStatusBadge status={p.providerStatus} />
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {p.completedJobs} completed / {p.totalJobs} total
                    </td>
                    <td className="px-6 py-4">
                      {p.avgRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {p.avgRating}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No ratings yet</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex gap-2">
                        {p.providerStatus !== 'APPROVED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'APPROVED')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        {p.providerStatus !== 'SUSPENDED' && (
                          <button
                            disabled={busyId === p.id}
                            onClick={() => updateStatus(p, 'SUSPENDED')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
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
