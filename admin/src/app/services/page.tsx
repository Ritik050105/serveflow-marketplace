'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Power,
  Search,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { apiRequest, ApiError } from '@/lib/api';
import type { ServiceItem } from '@/lib/types';

interface ServiceFormState {
  name: string;
  category: string;
  description: string;
  basePrice: string;
  durationMinutes: string;
  isActive: boolean;
}

const EMPTY_FORM: ServiceFormState = {
  name: '',
  category: 'Home Cleaning',
  description: '',
  basePrice: '',
  durationMinutes: '60',
  isActive: true,
};

const SUGGESTED_CATEGORIES = [
  'Home Cleaning',
  'Plumbing',
  'Electrician',
  'AC Repair',
  'Carpentry',
  'Appliance Repair',
];

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadServices() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ services: ServiceItem[] }>('/admin/services');
      setServices(res.services);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(services.map((s) => s.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, categoryFilter, search]);

  function openCreateModal() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(svc: ServiceItem) {
    setEditing(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      basePrice: String(svc.basePrice),
      durationMinutes: String(svc.durationMinutes),
      isActive: svc.isActive,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const price = Number(form.basePrice);
    const duration = Number(form.durationMinutes);
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Base price must be a positive number.');
      return;
    }
    if (!Number.isInteger(duration) || duration < 15) {
      setFormError('Duration must be at least 15 minutes.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        basePrice: price,
        durationMinutes: duration,
        isActive: form.isActive,
      };

      if (editing) {
        await apiRequest(`/services/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast(`Updated "${payload.name}"`);
      } else {
        await apiRequest('/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setToast(`Created "${payload.name}"`);
      }

      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(svc: ServiceItem) {
    setError('');
    try {
      await apiRequest(`/services/${svc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !svc.isActive }),
      });
      setToast(`${svc.name} is now ${!svc.isActive ? 'active' : 'inactive'}.`);
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update service status.');
    }
  }

  return (
    <AdminShell
      title="Service Catalog"
      subtitle="Configure categories, base rates, duration estimates, and availability"
      actions={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Service
        </button>
      }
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

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter services..."
            className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-xs text-zinc-900 outline-hidden transition focus:border-zinc-900"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-zinc-900 text-white'
                  : 'border border-stone-200 bg-white text-zinc-600 hover:bg-stone-100'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-700">No matching services found</p>
          <p className="mt-1 text-xs text-zinc-500">
            Clear your filters or create a new service offering.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((svc) => (
            <div
              key={svc.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition ${
                svc.isActive ? 'border-stone-200' : 'border-stone-200 bg-stone-50/70 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                    {svc.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                      svc.isActive ? 'text-emerald-700' : 'text-zinc-500'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        svc.isActive ? 'bg-emerald-600' : 'bg-zinc-400'
                      }`}
                    />
                    {svc.isActive ? 'Active' : 'Archived'}
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-semibold text-zinc-900">{svc.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                  {svc.description}
                </p>
              </div>

              <div className="mt-5 border-t border-stone-100 pt-3.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-semibold text-zinc-900 tabular-nums">
                    ${svc.basePrice}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {svc.durationMinutes} min · {svc._count?.bookings ?? 0} jobs
                  </span>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => openEditModal(svc)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-stone-50"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => toggleActive(svc)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      svc.isActive
                        ? 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100/70'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/70'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {svc.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">
                {editing ? 'Edit Service' : 'New Service'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-stone-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Service Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Split AC Foam-Jet Service"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Category</label>
                <input
                  type="text"
                  required
                  list="service-categories"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g., AC Repair"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                />
                <datalist id="service-categories">
                  {SUGGESTED_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Scope of work and inclusions..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Base Price ($)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                    placeholder="49"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    required
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-zinc-900"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-zinc-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-stone-300 text-zinc-900"
                />
                Published in customer catalog
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
