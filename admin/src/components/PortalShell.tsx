'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  Compass,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { clearAuthSession, getStoredToken, getStoredUser } from '@/lib/api';
import type { User } from '@/lib/types';

export function PortalShell({
  children,
  requireAuth = false,
  allowedRoles,
}: {
  children: React.ReactNode;
  requireAuth?: boolean;
  allowedRoles?: Array<User['role']>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!requireAuth);

  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser<User>();

    if (!token || !storedUser) {
      if (requireAuth) {
        clearAuthSession();
        router.replace('/login');
        return;
      }
      setUser(null);
      setReady(true);
      return;
    }

    if (allowedRoles && !allowedRoles.includes(storedUser.role)) {
      if (storedUser.role === 'ADMIN') router.replace('/');
      else if (storedUser.role === 'PROVIDER') router.replace('/provider');
      else router.replace('/explore');
      return;
    }

    setUser(storedUser);
    setReady(true);
  }, [requireAuth, allowedRoles, router]);

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Glassmorphic Top Navbar (70% white/glass, 20% navy ink, 10% teal CTA) */}
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-200/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/explore">
              <BrandLogo size="sm" showSubtitle subtitle="Marketplace" />
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                href="/explore"
                className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  pathname === '/explore'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Explore Services
              </Link>

              {user?.role === 'CUSTOMER' && (
                <Link
                  href="/my-bookings"
                  className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    pathname === '/my-bookings'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  My Bookings
                </Link>
              )}

              {user?.role === 'PROVIDER' && (
                <Link
                  href="/provider"
                  className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    pathname === '/provider'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  Provider Workbench
                </Link>
              )}

              {user?.role === 'ADMIN' && (
                <Link
                  href="/"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Console
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 sm:flex">
                  <span className="h-2 w-2 rounded-full bg-teal-500" />
                  <span className="text-xs font-semibold text-slate-800">{user.name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
