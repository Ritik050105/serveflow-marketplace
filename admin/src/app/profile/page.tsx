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
  const [loadingStats, setLoadingStats] = useState(true);
  const [stats, setStats] = useState<{ total: number; completed: number }>({
    total: 0,
    completed: 0,
  });

  useEffect(() => {
    const stored = getStoredUser<User>();
    if (stored) setUser(stored);

    apiRequest<{ user: User }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        if (res.user.role === 'CUSTOMER' || res.user.role === 'PROVIDER') {
          return apiRequest<{ bookings?: Array<{ status: string }>; assigned?: Array<{ status: string }> }>(
            '/bookings/my',
          ).then((bRes) => {
            const list = bRes.bookings ?? bRes.assigned ?? [];
            setStats({
              total: list.length,
              completed: list.filter((b) => b.status === 'COMPLETED').length,
            });
          });
        }
        return undefined;
      })
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, []);

  const initials = (user?.name ?? 'HC')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <PortalShell requireAuth>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="glass-dark animate-fade-up relative overflow-hidden rounded-2xl p-6 text-[#F5F7FA] sm:p-8">
          <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-20" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#087F72]/25 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#2E346E] bg-[#0E102B] text-lg font-bold text-[#F5F7FA]">
                {initials}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-[#F5F7FA]">{user?.name ?? 'Account'}</h1>
                <p className="truncate text-xs text-[#CBD5E1]">{user?.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#2E346E] bg-[#0E102B] px-2.5 py-0.5 text-[11px] font-semibold text-[#F5F7FA]">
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
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#087F72] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#06675D]"
              >
                <CalendarCheck className="h-4 w-4" />
                My Bookings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            {user?.role === 'PROVIDER' && (
              <Link
                href="/provider"
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#087F72] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#06675D]"
              >
                <Briefcase className="h-4 w-4" />
                Open Workbench
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#087F72] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#06675D]"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Console
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {user?.role === 'ADMIN' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href="/admin"
              className="bento-card bento-card-interactive group rounded-2xl p-5"
            >
              <p className="text-xs font-medium text-[#475467]">Operations Workspace</p>
              <p className="mt-1.5 flex items-center justify-between text-base font-bold text-[#1B1F4B]">
                <span>Open Admin Overview</span>
                <ArrowRight className="arrow-slide h-4 w-4 text-[#087F72]" />
              </p>
            </Link>
            <Link
              href="/bookings"
              className="bento-card bento-card-interactive group rounded-2xl p-5"
            >
              <p className="text-xs font-medium text-[#475467]">Dispatch Control</p>
              <p className="mt-1.5 flex items-center justify-between text-base font-bold text-[#1B1F4B]">
                <span>Inspect Live Booking Queue</span>
                <ArrowRight className="arrow-slide h-4 w-4 text-[#087F72]" />
              </p>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bento-card rounded-2xl p-5">
              <p className="text-xs font-medium text-[#475467]">
                {user?.role === 'PROVIDER' ? 'Assigned Jobs' : 'Total Bookings'}
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#101828] tabular-nums">
                {loadingStats ? '—' : stats.total}
              </p>
            </div>
            <div className="bento-card rounded-2xl p-5">
              <p className="text-xs font-medium text-[#475467]">Completed</p>
              <p className="mt-1.5 text-2xl font-bold text-[#087F72] tabular-nums">
                {loadingStats ? '—' : stats.completed}
              </p>
            </div>
          </div>
        )}

        <div className="bento-card rounded-2xl p-6">
          <h2 className="text-sm font-bold text-[#101828]">Account Details</h2>
          <div className="mt-4 divide-y divide-[#DCE3EC] text-xs">
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="flex shrink-0 items-center gap-2 text-[#344054]">
                <UserIcon className="h-3.5 w-3.5 text-[#475467]" />
                Full Name
              </span>
              <span className="truncate text-right font-semibold text-[#101828]">{user?.name}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="flex shrink-0 items-center gap-2 text-[#344054]">
                <Mail className="h-3.5 w-3.5 text-[#475467]" />
                Email
              </span>
              <span className="truncate text-right font-semibold text-[#101828]">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="flex shrink-0 items-center gap-2 text-[#344054]">
                <Phone className="h-3.5 w-3.5 text-[#475467]" />
                Phone
              </span>
              <span className="truncate text-right font-semibold text-[#101828]">
                {user?.phone ?? 'Not provided'}
              </span>
            </div>
            {user?.specialty && (
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="flex shrink-0 items-center gap-2 text-[#344054]">
                  <Briefcase className="h-3.5 w-3.5 text-[#475467]" />
                  Specialty
                </span>
                <span className="truncate text-right font-semibold text-[#101828]">
                  {user.specialty}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#DCE3EC] pt-4">
            <Link
              href={
                user?.role === 'ADMIN'
                  ? '/services'
                  : user?.role === 'PROVIDER'
                    ? '/provider'
                    : '/explore'
              }
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#1B1F4B] bg-white px-4 py-2 text-xs font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
            >
              <Compass className="h-3.5 w-3.5" />
              {user?.role === 'ADMIN'
                ? 'Manage Services'
                : user?.role === 'PROVIDER'
                  ? 'Open Provider Workbench'
                  : 'Browse Services'}
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
