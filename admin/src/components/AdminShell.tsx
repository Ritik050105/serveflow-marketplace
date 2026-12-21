'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  CalendarClock,
  ChevronRight,
  Compass,
  Contact,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { AmbientBackground } from '@/components/AmbientBackground';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { SoundToggleButton } from '@/components/SoundController';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  logoutSession,
  verifyServerSession,
} from '@/lib/api';
import type { User } from '@/lib/types';

const OPS_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/bookings', label: 'Bookings', icon: CalendarClock },
  { href: '/services', label: 'Services', icon: Layers },
];

const DIRECTORY_NAV = [
  { href: '/providers', label: 'Providers', icon: Users },
  { href: '/customers', label: 'Customers', icon: Contact },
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
    let active = true;
    async function syncAdmin() {
      getStoredToken();
      let storedUser = getStoredUser<User>();
      if (!storedUser) {
        const verified = await verifyServerSession<User>();
        storedUser = verified?.user ?? null;
      }
      if (!active) return;

      if (!storedUser) {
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
    }
    syncAdmin();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    await logoutSession();
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
      </div>
    );
  }

  const initials = (user?.name ?? 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function renderNavGroup(label: string, items: typeof OPS_NAV) {
    return (
      <div>
        <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D8C7D6]/65">
          {label}
        </p>
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={`group btn-press relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#2A1228] text-[#F9F8F6] ring-1 ring-[#4B2748] shadow-xs'
                    : 'text-[#D8C7D6]/90 hover:bg-[#2A1228]/70 hover:text-[#F9F8F6]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#2244FF]"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#F5BE3B]' : 'text-[#D8C7D6]/70 group-hover:text-[#F9F8F6]'
                  }`}
                />
                <span>{item.label}</span>
                <ChevronRight
                  className={`arrow-slide ml-auto h-3.5 w-3.5 transition-opacity ${
                    active ? 'opacity-80 text-[#F5BE3B]' : 'opacity-0 group-hover:opacity-75'
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    );
  }

  function renderSidebarContent(isMobileDrawer = false) {
    return (
      <div className="flex h-full flex-col justify-between border-r border-[#4B2748] bg-[#170816] text-[#F9F8F6]">
        <div>
          {/* Aligned h-16 Header Datum */}
          <div className="flex h-16 items-center justify-between border-b border-[#4B2748] px-4">
            <Link href="/admin" onClick={() => setMobileOpen(false)}>
              <BrandLogo inverted size="sm" showSubtitle subtitle="Ops" />
            </Link>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#4B2748] bg-[#2A1228] px-2 py-0.5 text-[10px] font-semibold text-[#F9F8F6]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F5BE3B]" />
                Live
              </span>
              {isMobileDrawer && (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1 text-[#D8C7D6] hover:bg-[#2A1228] hover:text-[#F9F8F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-5 px-3.5 py-5">
            {renderNavGroup('Operations', OPS_NAV)}
            {renderNavGroup('Directory', DIRECTORY_NAV)}

            <div className="border-t border-[#4B2748] pt-4">
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D8C7D6]/65">
                Storefront
              </p>
              <Link
                href="/explore"
                onClick={() => setMobileOpen(false)}
                className="group btn-press flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#D8C7D6] hover:bg-[#2A1228] hover:text-[#F9F8F6]"
              >
                <Compass className="h-4 w-4 shrink-0 text-[#F5BE3B]" />
                <span>Public Catalog</span>
                <ChevronRight className="arrow-slide ml-auto h-3.5 w-3.5 opacity-0 group-hover:opacity-75" />
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t border-[#4B2748] px-3.5 py-4">
          <Link
            href="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 rounded-xl border border-[#4B2748] bg-[#2A1228] px-2.5 py-2 transition hover:border-[#F5BE3B]/55"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2244FF] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#F9F8F6]">{user?.name}</p>
              <p className="truncate text-[11px] text-[#D8C7D6]/75">{user?.email}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-press flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#D8C7D6]/90 transition-colors hover:bg-[#C2183A] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:z-20 lg:flex lg:w-64 lg:flex-col">
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-[#170816]/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="animate-slide-left relative z-10 w-72 max-w-[82vw] shadow-2xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      <div className="relative min-w-0 w-full flex-1 lg:pl-64">
        <AmbientBackground variant="admin" showScrollProgress />
        <header className="glass-panel sticky top-0 z-30 border-b border-[#DBD6D0]">
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="btn-press rounded-lg border border-[#DBD6D0] bg-white p-1.5 text-[#473F47] hover:bg-[#E3DFDA] hover:text-[#171317] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="lg:hidden">
                <Link href="/admin">
                  <BrandLogo size="sm" />
                </Link>
              </div>
              <div className="border-l border-[#DBD6D0] pl-3 lg:border-l-0 lg:pl-0">
                <p className="hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62] sm:block">
                  Operations / {title}
                </p>
                <h1 className="text-sm font-bold tracking-tight text-[#171317] sm:text-base">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden text-xs text-[#473F47] sm:block">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SoundToggleButton />
              <ThemeSwitcher />
              {actions}
            </div>
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
