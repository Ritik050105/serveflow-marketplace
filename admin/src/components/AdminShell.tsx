'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  CalendarClock,
  Compass,
  Contact,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { clearAuthSession, getStoredToken, getStoredUser } from '@/lib/api';
import type { User } from '@/lib/types';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/bookings', label: 'Bookings', icon: CalendarClock },
  { href: '/providers', label: 'Providers', icon: Users },
  { href: '/customers', label: 'Customers', icon: Contact },
  { href: '/services', label: 'Services', icon: Layers },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser<User>();
    if (!token || !storedUser) {
      clearAuthSession();
      router.replace('/login');
      return;
    }
    if (storedUser.role === 'CUSTOMER') {
      router.replace('/explore');
      return;
    }
    if (storedUser.role === 'PROVIDER') {
      router.replace('/provider');
      return;
    }
    if (storedUser.role !== 'ADMIN') {
      clearAuthSession();
      router.replace('/login');
      return;
    }
    setUser(storedUser);
    setReady(true);
  }, [router]);

  function handleLogout() {
    clearAuthSession();
    window.dispatchEvent(new Event('serveflow-auth-changed'));
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FBF9F5]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#1D3557] border-t-transparent" />
      </div>
    );
  }

  const initials = (user?.name ?? 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#2C4B75] bg-[#112138] px-3.5 py-5 text-[#FBF9F5]">
      <div>
        <div className="flex items-center justify-between px-2 pb-5">
          <Link href="/admin">
            <BrandLogo inverted size="sm" showSubtitle subtitle="Operations" />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#2C4B75] bg-[#1D3557] px-2 py-0.5 text-[10px] font-semibold text-[#FBF9F5]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E06D4B]" />
            Live
          </span>
        </div>

        <div className="mb-2 px-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EDE8E0]/60">
            Platform Control
          </p>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`btn-press relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#1D3557] text-[#FBF9F5] ring-1 ring-[#2C4B75] shadow-xs'
                    : 'text-[#EDE8E0]/85 hover:bg-[#1D3557]/70 hover:text-[#FBF9F5]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#E85D04]"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#E06D4B]' : 'text-[#EDE8E0]/65'
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-[#2C4B75] pt-4">
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#EDE8E0]/60">
            Customer View
          </p>
          <Link
            href="/explore"
            onClick={() => setMobileOpen(false)}
            className="btn-press flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#EDE8E0] hover:bg-[#1D3557] hover:text-[#FBF9F5]"
          >
            <Compass className="h-4 w-4 shrink-0 text-[#E06D4B]" />
            Public Catalog
          </Link>
        </div>
      </div>

      <div className="space-y-2 border-t border-[#2C4B75] pt-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#2C4B75] bg-[#1D3557] px-2.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E85D04] text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#FBF9F5]">{user?.name}</p>
            <p className="truncate text-[11px] text-[#EDE8E0]/75">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn-press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE8E0]/85 transition-colors hover:bg-[#BE123C] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-[#112138]/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-md p-1 text-[#EDE8E0]/80 hover:bg-[#1D3557] hover:text-[#FBF9F5]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-60">
        <header className="glass-panel sticky top-0 z-30 border-b border-[#E4DDD0]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="btn-press rounded-lg border border-[#E4DDD0] bg-white p-1.5 text-[#44403C] hover:bg-[#EAE3D5] hover:text-[#1C1917] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="lg:hidden">
                <Link href="/admin">
                  <BrandLogo size="sm" />
                </Link>
              </div>
              <div className="hidden lg:block">
                <h1 className="text-base font-semibold tracking-tight text-[#1C1917] sm:text-lg">
                  {title}
                </h1>
                {subtitle && <p className="text-xs text-[#44403C]">{subtitle}</p>}
              </div>
              <div className="border-l border-[#E4DDD0] pl-3 lg:hidden">
                <h1 className="text-sm font-semibold tracking-tight text-[#1C1917]">{title}</h1>
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
