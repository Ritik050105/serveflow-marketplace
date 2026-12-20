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
  Loader2,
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
  const [busyId, setBusyId] = useState<string | null>(null);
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
    setBusyId(svc.id);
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
    } finally {
      setBusyId(null);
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
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="inline-flex rounded-xl border border-[#DBD6D0] bg-[#FFFFFF] p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
                viewMode === 'grid'
                  ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                  : 'text-[#473F47] hover:bg-[#EFECE9] hover:text-[#171317]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-lg p-1.5 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
                viewMode === 'table'
                  ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                  : 'text-[#473F47] hover:bg-[#EFECE9] hover:text-[#171317]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            onClick={() => openCreateModal()}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F8F6]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Service
          </button>
        </>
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

      {/* Quick Templates Strip */}
      <div className="mb-5 rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
            <Sparkles className="h-3.5 w-3.5 text-[#2244FF]" />
            Quick Templates:
          </span>
          {SERVICE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              onClick={() => openCreateModal(tpl.form)}
              className="btn-press rounded-lg border border-[#DBD6D0] bg-[#EFECE9]/80 px-2.5 py-1 text-xs font-medium text-[#171317] hover:border-[#2A1228] hover:bg-[#F4EDF3] hover:text-[#2A1228] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228]"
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
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#625A62]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter services..."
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

          <div className="inline-flex rounded-xl border border-[#DBD6D0] bg-[#FFFFFF] p-0.5">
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
                className={`btn-press rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
                  statusFilter === item.key
                    ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                    : 'text-[#473F47] hover:bg-[#EFECE9] hover:text-[#171317]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#625A62]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort services"
            className="rounded-xl border border-[#797279] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/20"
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
            className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] ${
              categoryFilter === cat
                ? 'bg-[#2A1228] text-[#FFFFFF] hover:bg-[#170816]'
                : 'border border-[#DBD6D0] bg-[#FFFFFF] text-[#473F47] hover:bg-[#F4EDF3] hover:text-[#2A1228]'
            }`}
          >
            {cat === 'ALL' ? `All Categories (${services.length})` : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-shimmer h-44 rounded-2xl border border-[#DBD6D0]" />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DBD6D0] bg-[#FFFFFF] p-12 text-center shadow-[0_1px_2px_rgba(30,27,24,0.04)]">
          <p className="text-sm font-semibold text-[#171317]">No matching services found</p>
          <p className="mt-1 text-xs text-[#625A62]">
            Clear your filters or use a Quick Template above to add one.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((svc, idx) => {
            const jobCount = svc.bookingCount ?? svc._count?.bookings ?? 0;
            const isRowBusy = busyId === svc.id;
            return (
              <div
                key={svc.id}
                style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
                className={`animate-fade-up flex flex-col justify-between rounded-2xl border border-[#DBD6D0] p-5 shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)] transition hover:-translate-y-0.5 hover:border-[#2A1228]/35 hover:shadow-md ${
                  svc.isActive ? 'bg-[#FFFFFF]' : 'bg-[#EFECE9]/70 opacity-90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075985]">
                      {svc.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        svc.isActive ? 'text-[#2244FF]' : 'text-[#625A62]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          svc.isActive ? 'bg-[#2244FF]' : 'bg-[#797279]'
                        }`}
                      />
                      {svc.isActive ? 'Active' : 'Archived'}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-[#171317]">{svc.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#473F47]">
                    {svc.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#DBD6D0] pt-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-bold text-[#171317] tabular-nums">
                      ${svc.basePrice}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#625A62] tabular-nums">
                      <Clock className="h-3 w-3" />
                      {svc.durationMinutes} min · {jobCount} jobs
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-[1fr_auto_1fr] gap-1.5">
                    <button
                      disabled={isRowBusy}
                      onClick={() => openEditModal(svc)}
                      className="btn-press flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      disabled={isRowBusy}
                      onClick={() => duplicateService(svc)}
                      title="Duplicate service"
                      aria-label={`Duplicate ${svc.name}`}
                      className="btn-press flex items-center justify-center rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      disabled={isRowBusy}
                      onClick={() => toggleActive(svc)}
                      className={`btn-press flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62] ${
                        svc.isActive
                          ? 'border-[#F5C2CD] bg-[#FFF0F3] text-[#C2183A] hover:bg-[#FAD6DC]'
                          : 'border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228] hover:bg-[#99F6E4]/60'
                      }`}
                    >
                      {isRowBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Power className="h-3 w-3" />
                      )}
                      {isRowBusy
                        ? svc.isActive
                          ? 'Archiving...'
                          : 'Publishing...'
                        : svc.isActive
                          ? 'Archive'
                          : 'Publish'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(30,27,24,0.04),0_4px_12px_rgba(30,27,24,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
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
              <tbody className="divide-y divide-[#DBD6D0]">
                {filteredServices.map((svc) => {
                  const jobCount = svc.bookingCount ?? svc._count?.bookings ?? 0;
                  const isRowBusy = busyId === svc.id;
                  return (
                    <tr key={svc.id} className="transition-colors hover:bg-[#E3DFDA]">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#171317]">{svc.name}</p>
                        <p className="max-w-md truncate text-[11px] text-[#625A62]">
                          {svc.description}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[11px] font-semibold text-[#075985]">
                          {svc.category}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#171317] tabular-nums">
                        ${svc.basePrice}
                      </td>
                      <td className="px-5 py-3 text-[#473F47] tabular-nums">
                        {svc.durationMinutes} min
                      </td>
                      <td className="px-5 py-3 text-[#473F47] tabular-nums">{jobCount}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            svc.isActive
                              ? 'bg-[#F4EDF3] text-[#2A1228]'
                              : 'bg-[#EFECE9] text-[#473F47]'
                          }`}
                        >
                          {svc.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            disabled={isRowBusy}
                            onClick={() => openEditModal(svc)}
                            className="btn-press rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                          >
                            Edit
                          </button>
                          <button
                            disabled={isRowBusy}
                            onClick={() => duplicateService(svc)}
                            className="btn-press rounded-lg border border-[#2A1228] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                          >
                            Clone
                          </button>
                          <button
                            disabled={isRowBusy}
                            onClick={() => toggleActive(svc)}
                            className={`btn-press inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62] ${
                              svc.isActive
                                ? 'border-[#F5C2CD] bg-[#FFF0F3] text-[#C2183A] hover:bg-[#FAD6DC]'
                                : 'border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228] hover:bg-[#99F6E4]/60'
                            }`}
                          >
                            {isRowBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                            {isRowBusy
                              ? svc.isActive
                                ? 'Archiving...'
                                : 'Publishing...'
                              : svc.isActive
                                ? 'Archive'
                                : 'Publish'}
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
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2A1228]/50 p-3 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-[#FFFFFF] p-5 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171317]">
                {editing ? 'Edit Service' : 'New Service'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close service modal"
                className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!editing && (
              <div className="mb-4">
                <p className="mb-1.5 text-[11px] font-semibold text-[#473F47]">
                  Fill from template
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setForm(tpl.form)}
                      className="rounded-lg border border-[#DBD6D0] bg-[#EFECE9] px-2 py-1 text-[11px] font-medium text-[#171317] hover:border-[#2A1228] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formError && (
              <div className="mb-4 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-2.5 text-xs font-medium text-[#C2183A]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">
                  Service Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Split AC Foam-Jet Service"
                  className="w-full rounded-xl border border-[#797279] bg-[#F9F8F6] px-3 py-2 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2A1228]/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">Category</label>
                <input
                  type="text"
                  required
                  list="service-categories"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g., AC Repair"
                  className="w-full rounded-xl border border-[#797279] bg-[#F9F8F6] px-3 py-2 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2A1228]/20"
                />
                <datalist id="service-categories">
                  {SUGGESTED_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Scope of work and inclusions..."
                  className="w-full rounded-xl border border-[#797279] bg-[#F9F8F6] px-3 py-2 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2A1228]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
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
                    className="w-full rounded-xl border border-[#797279] bg-[#F9F8F6] px-3 py-2 text-xs text-[#171317] placeholder:text-[#625A62] outline-hidden transition focus:border-[#2A1228] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2A1228]/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    required
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full rounded-xl border border-[#797279] bg-[#F9F8F6] px-3 py-2 text-xs text-[#171317] outline-hidden transition focus:border-[#2A1228] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#2A1228]/20"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#171317]">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-[#797279] accent-[#2A1228]"
                />
                Published in customer catalog
              </label>

              <div className="flex justify-end gap-2 border-t border-[#DBD6D0] pt-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="btn-press rounded-xl border border-[#2A1228] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1834D9] active:bg-[#1228B3] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#2A1228] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62]"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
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
        <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
        </div>
      }
    >
      <AdminServicesContent />
    </Suspense>
  );
}
