'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Power,
  Search,
  Sparkles,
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

const SERVICE_TEMPLATES: Array<{ label: string; form: ServiceFormState }> = [
  {
    label: 'Kitchen Deep Clean',
    form: {
      name: 'Kitchen Chimney & Degreasing Clean',
      category: 'Home Cleaning',
      description: 'Exhaust chimney degreasing, cabinet wipe-down, stovetop & tile descaling.',
      basePrice: '59',
      durationMinutes: '90',
      isActive: true,
    },
  },
  {
    label: 'AC Seasonal Tune-Up',
    form: {
      name: 'Window AC Jet Wash & Inspection',
      category: 'AC Repair',
      description: 'High-pressure coil rinse, filter wash, drain tray clearing, and thermostat check.',
      basePrice: '49',
      durationMinutes: '60',
      isActive: true,
    },
  },
  {
    label: 'Emergency Pipe Fix',
    form: {
      name: 'Concealed Valve & Pipe Seal Repair',
      category: 'Plumbing',
      description: 'Stop-cock replacement, washer sealing, and pressure-test for bathroom lines.',
      basePrice: '45',
      durationMinutes: '60',
      isActive: true,
    },
  },
  {
    label: 'Inverter & Wiring Check',
    form: {
      name: 'Home Inverter & MCB Diagnostics',
      category: 'Electrician',
      description: 'Load balancing, MCB trip inspection, and battery terminal servicing.',
      basePrice: '39',
      durationMinutes: '45',
      isActive: true,
    },
  },
  {
    label: 'Door & Hinge Carpentry',
    form: {
      name: 'Door Lock, Hinge & Latch Alignment',
      category: 'Carpentry',
      description: 'Plane sticking wooden doors, tighten hinges, and fit mortise or deadbolt locks.',
      basePrice: '42',
      durationMinutes: '60',
      isActive: true,
    },
  },
];

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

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

  function openCreateModal(initialForm: ServiceFormState = EMPTY_FORM) {
    setEditing(null);
    setForm(initialForm);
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

  function duplicateService(svc: ServiceItem) {
    openCreateModal({
      name: `${svc.name} (Copy)`,
      category: svc.category,
      description: svc.description,
      basePrice: String(svc.basePrice),
      durationMinutes: String(svc.durationMinutes),
      isActive: true,
    });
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
      setToast(`${svc.name} is now ${!svc.isActive ? 'active' : 'archived'}.`);
      await loadServices();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update service status.');
    }
  }

  return (
    <AdminShell
      title="Service Catalog"
      subtitle="Configure categories, base rates, templates, and availability"
      actions={
        <>
          <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'grid' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'table' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            onClick={() => openCreateModal()}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Service
          </button>
        </>
      }
    >
      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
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

      {/* Quick Templates Strip */}
      <div className="mb-5 rounded-xl border border-stone-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Quick Templates:
          </span>
          {SERVICE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              onClick={() => openCreateModal(tpl.form)}
              className="btn-press rounded-md border border-stone-200 bg-[#fafaf9] px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Category Chips */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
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
              className={`btn-press rounded-lg px-3 py-1.5 text-xs font-medium ${
                categoryFilter === cat
                  ? 'bg-zinc-900 text-white'
                  : 'border border-stone-200 bg-white text-zinc-600 hover:bg-stone-100'
              }`}
            >
              {cat === 'ALL' ? `All (${services.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-shimmer h-44 rounded-xl border border-stone-200" />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-700">No matching services found</p>
          <p className="mt-1 text-xs text-zinc-500">
            Clear your filters or use a Quick Template above to add one.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((svc, idx) => (
            <div
              key={svc.id}
              style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
              className={`animate-fade-up flex flex-col justify-between rounded-xl border bg-white p-5 transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-xs ${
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

                <div className="mt-3 flex gap-1.5">
                  <button
                    onClick={() => openEditModal(svc)}
                    className="btn-press flex flex-1 items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => duplicateService(svc)}
                    title="Duplicate service"
                    className="btn-press flex items-center justify-center rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-stone-50"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => toggleActive(svc)}
                    className={`btn-press flex flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      svc.isActive
                        ? 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100/70'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/70'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {svc.isActive ? 'Archive' : 'Publish'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-[#fafaf9] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Base Price</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredServices.map((svc) => (
                  <tr key={svc.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-zinc-900">{svc.name}</p>
                      <p className="max-w-md truncate text-[11px] text-zinc-500">
                        {svc.description}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-zinc-600">{svc.category}</td>
                    <td className="px-5 py-3 font-semibold text-zinc-900 tabular-nums">
                      ${svc.basePrice}
                    </td>
                    <td className="px-5 py-3 text-zinc-600 tabular-nums">
                      {svc.durationMinutes} min
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          svc.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {svc.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => openEditModal(svc)}
                          className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-stone-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => duplicateService(svc)}
                          className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-stone-50"
                        >
                          Clone
                        </button>
                        <button
                          onClick={() => toggleActive(svc)}
                          className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-stone-50"
                        >
                          {svc.isActive ? 'Archive' : 'Publish'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
          <div className="animate-scale-in w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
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

            {!editing && (
              <div className="mb-4">
                <p className="mb-1.5 text-[11px] font-medium text-zinc-500">Fill from template</p>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setForm(tpl.form)}
                      className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:border-teal-300 hover:bg-teal-50"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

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

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-press rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-press rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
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
