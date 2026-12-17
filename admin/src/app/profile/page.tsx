'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  Compass,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { ProviderStatusBadge } from '@/components/StatusBadge';
import { apiRequest, getStoredUser } from '@/lib/api';
import type { User } from '@/lib/types';

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<{ total: number; completed: number }>({
    total: 0,
    completed: 0,
  });

  useEffect(() => {
    const stored = getStoredUser<User>();
    if (stored) setUser(stored);

    apiRequest<{ user: User }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {});

    apiRequest<{ bookings?: Array<{ status: string }>; assigned?: Array<{ status: string }> }>(
      '/bookings/my',
    )
      .then((res) => {
        const list = res.bookings ?? res.assigned ?? [];
        setStats({
          total: list.length,
          completed: list.filter((b) => b.status === 'COMPLETED').length,
        });
      })
      .catch(() => {});
  }, []);

  const initials = (user?.name ?? 'SF')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <PortalShell requireAuth>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="animate-fade-up relative overflow-hidden rounded-2xl border border-[#2C4B75] bg-[#1D3557] p-6 text-[#FBF9F5] shadow-md sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#E85D04]/20 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2C4B75] bg-[#112138] text-lg font-bold text-[#FBF9F5]">
                {initials}
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#FBF9F5]">{user?.name ?? 'Account'}</h1>
                <p className="text-xs text-[#EDE8E0]">{user?.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#2C4B75] bg-[#112138] px-2.5 py-0.5 text-[11px] font-semibold text-[#FBF9F5]">
                    {user?.role}
                  </span>
                  {user?.role === 'PROVIDER' && (
                    <ProviderStatusBadge status={user.providerStatus} />
                  )}
                </div>
              </div>
            </div>

            {user?.role === 'CUSTOMER' && (
              <Link
                href="/my-bookings"
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#E85D04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B00]"
              >
                <CalendarCheck className="h-4 w-4" />
                My Bookings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            {user?.role === 'PROVIDER' && (
              <Link
                href="/provider"
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#E85D04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B00]"
              >
                <Briefcase className="h-4 w-4" />
                Open Workbench
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#E85D04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B00]"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Console
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="material-card rounded-2xl p-5">
            <p className="text-xs font-medium text-[#78716C]">
              {user?.role === 'PROVIDER' ? 'Assigned Jobs' : 'Total Bookings'}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#1C1917] tabular-nums">{stats.total}</p>
          </div>
          <div className="material-card rounded-2xl p-5">
            <p className="text-xs font-medium text-[#78716C]">Completed</p>
            <p className="mt-1.5 text-2xl font-bold text-[#166534] tabular-nums">
              {stats.completed}
            </p>
          </div>
        </div>

        <div className="material-card rounded-2xl p-6">
          <h2 className="text-sm font-bold text-[#1C1917]">Account Details</h2>
          <div className="mt-4 divide-y divide-[#E4DDD0] text-xs">
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2 text-[#44403C]">
                <UserIcon className="h-3.5 w-3.5 text-[#78716C]" />
                Full Name
              </span>
              <span className="font-semibold text-[#1C1917]">{user?.name}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2 text-[#44403C]">
                <Mail className="h-3.5 w-3.5 text-[#78716C]" />
                Email
              </span>
              <span className="font-semibold text-[#1C1917]">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2 text-[#44403C]">
                <Phone className="h-3.5 w-3.5 text-[#78716C]" />
                Phone
              </span>
              <span className="font-semibold text-[#1C1917]">
                {user?.phone ?? 'Not provided'}
              </span>
            </div>
            {user?.specialty && (
              <div className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2 text-[#44403C]">
                  <Briefcase className="h-3.5 w-3.5 text-[#78716C]" />
                  Specialty
                </span>
                <span className="font-semibold text-[#1C1917]">{user.specialty}</span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E4DDD0] pt-4">
            <Link
              href="/explore"
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#1D3557] bg-white px-4 py-2 text-xs font-semibold text-[#1D3557] hover:bg-[#EDF2F9]"
            >
              <Compass className="h-3.5 w-3.5" />
              Browse Services
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
