'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  DollarSign,
  Search,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { apiRequest, ApiError } from '@/lib/api';
import type { CustomerSummary } from '@/lib/types';

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<{ customers: CustomerSummary[] }>('/admin/customers');
        setCustomers(res.customers);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load customers.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q),
    );
  }, [customers, search]);

  const repeatCustomers = customers.filter((c) => c.totalBookings >= 2).length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);

  return (
    <AdminShell
      title="Customers"
      subtitle="Customer directory, repeat booking activity, and lifetime spend"
    >
      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="animate-fade-up rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Total Customers</span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900 tabular-nums">
            {customers.length}
          </p>
        </div>
        <div className="animate-fade-up rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Repeat Customers (2+ bookings)</span>
            <CalendarClock className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900 tabular-nums">
            {repeatCustomers}
          </p>
        </div>
        <div className="animate-fade-up rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Completed Customer Spend</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900 tabular-nums">
            ${totalRevenue.toFixed(0)}
          </p>
        </div>
      </div>

      <div className="mb-5 max-w-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-xs outline-hidden focus:border-zinc-900"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer h-16 rounded-xl border border-stone-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-700">No customers found</p>
          <p className="mt-1 text-xs text-zinc-500">Try clearing your search filter.</p>
        </div>
      ) : (
        <div className="animate-fade-up overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-[#fafaf9] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Bookings</th>
                  <th className="px-5 py-3">Completed Spend</th>
                  <th className="px-5 py-3">Last Scheduled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-stone-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-zinc-700">
                          {initialsOf(c.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900">{c.name}</p>
                          <p className="text-[11px] text-zinc-500">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-600 tabular-nums">
                      {c.phone ?? <span className="text-zinc-400">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-zinc-700 tabular-nums">
                      {c.totalBookings} total · {c.completedBookings} completed
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-zinc-900 tabular-nums">
                      ${c.totalSpent.toFixed(0)}
                    </td>
                    <td className="px-5 py-3.5 text-zinc-600 tabular-nums">
                      {c.lastBookedDate ?? <span className="text-zinc-400">Never</span>}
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
