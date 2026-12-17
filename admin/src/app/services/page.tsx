'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Power,
  RefreshCw,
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

type StatusFilter = 'ALL' | 'ACTIVE' | 'ARCHIVED';
type SortOption =
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'duration_asc'
  | 'most_booked'
  | 'name_asc';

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

function AdminServicesContent() {
  const searchParams = useSearchParams();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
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

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setForm(EMPTY_FORM);
      setFormError('');
      setModalOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const categories = useMemo(() => {
    const set = new Set<string>(services.map((s) => s.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [services]);

  const filteredServices = useMemo(() => {
    const list = services.filter((s) => {
      if (statusFilter === 'ACTIVE' && !s.isActive) return false;
      if (statusFilter === 'ARCHIVED' && s.isActive) return false;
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

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.basePrice - b.basePrice;
        case 'price_desc':
          return b.basePrice - a.basePrice;
        case 'duration_asc':
          return a.durationMinutes - b.durationMinutes;
        case 'most_booked': {
          const aCount = a.bookingCount ?? a._count?.bookings ?? 0;
          const bCount = b.bookingCount ?? b._count?.bookings ?? 0;
          return bCount - aCount;
        }
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [services, statusFilter, categoryFilter, search, sortBy]);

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
          <button
            onClick={loadServices}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            onClick={() => openCreateModal()}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-teal-400" />
            New Service
          </button>
        </>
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

      {/* Quick Templates Strip */}
      <div className="material-card mb-5 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Quick Templates:
          </span>
          {SERVICE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              onClick={() => openCreateModal(tpl.form)}
              className="btn-press rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-800"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search, Status Filter & Sort Bar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter services..."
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

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
            {(
              [
                { key: 'ALL', label: 'All' },
                { key: 'ACTIVE', label: 'Active' },
                { key: 'ARCHIVED', label: 'Archived' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                onClick={() => setStatusFilter(item.key)}
                className={`btn-press rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === item.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort services"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden focus:border-teal-600"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low-High</option>
            <option value="price_desc">Price: High-Low</option>
            <option value="duration_asc">Duration: Shortest</option>
            <option value="most_booked">Most Booked</option>
            <option value="name_asc">Name A-Z</option>
          </select>
        </div>
      </div>

      {/* Category Chips */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold ${
              categoryFilter === cat
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat === 'ALL' ? `All Categories (${services.length})` : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-shimmer h-44 rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="material-card rounded-2xl border-dashed p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">No matching services found</p>
          <p className="mt-1 text-xs text-slate-500">
            Clear your filters or use a Quick Template above to add one.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((svc, idx) => {
            const jobCount = svc.bookingCount ?? svc._count?.bookings ?? 0;
            return (
              <div
                key={svc.id}
                style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
                className={`material-card material-card-hover animate-fade-up flex flex-col justify-between rounded-2xl p-5 ${
                  svc.isActive ? '' : 'bg-slate-50/70 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                      {svc.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        svc.isActive ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          svc.isActive ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}
                      />
                      {svc.isActive ? 'Active' : 'Archived'}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-slate-900">{svc.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {svc.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-bold text-slate-900 tabular-nums">
                      ${svc.basePrice}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {svc.durationMinutes} min · {jobCount} jobs
                    </span>
                  </div>

                  <div className="mt-3 flex gap-1.5">
                    <button
                      onClick={() => openEditModal(svc)}
                      className="btn-press flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => duplicateService(svc)}
                      title="Duplicate service"
                      className="btn-press flex items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => toggleActive(svc)}
                      className={`btn-press flex flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        svc.isActive
                          ? 'border-rose-200 bg-rose-50/80 text-rose-700 hover:bg-rose-100/80'
                          : 'border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100/80'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {svc.isActive ? 'Archive' : 'Publish'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="material-card animate-fade-up overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Base Price</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Bookings</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredServices.map((svc) => {
                  const jobCount = svc.bookingCount ?? svc._count?.bookings ?? 0;
                  return (
                    <tr key={svc.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{svc.name}</p>
                        <p className="max-w-md truncate text-[11px] text-slate-500">
                          {svc.description}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{svc.category}</td>
                      <td className="px-5 py-3 font-semibold text-slate-900 tabular-nums">
                        ${svc.basePrice}
                      </td>
                      <td className="px-5 py-3 text-slate-600 tabular-nums">
                        {svc.durationMinutes} min
                      </td>
                      <td className="px-5 py-3 text-slate-600 tabular-nums">{jobCount}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            svc.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {svc.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => openEditModal(svc)}
                            className="btn-press rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => duplicateService(svc)}
                            className="btn-press rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Clone
                          </button>
                          <button
                            onClick={() => toggleActive(svc)}
                            className="btn-press rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {svc.isActive ? 'Archive' : 'Publish'}
                          </button>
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

      {modalOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Service' : 'New Service'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!editing && (
              <div className="mb-4">
                <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
                  Fill from template
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setForm(tpl.form)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Service Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Split AC Foam-Jet Service"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-hidden focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <input
                  type="text"
                  required
                  list="service-categories"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g., AC Repair"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-hidden focus:border-teal-600 focus:bg-white"
                />
                <datalist id="service-categories">
                  {SUGGESTED_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Scope of work and inclusions..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-hidden focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-hidden focus:border-teal-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    required
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-hidden focus:border-teal-600 focus:bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600"
                />
                Published in customer catalog
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-press rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-press rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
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

export default function AdminServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        </div>
      }
    >
      <AdminServicesContent />
    </Suspense>
  );
}
