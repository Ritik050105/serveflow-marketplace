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
  Menu,
  ShieldCheck,
  UserPlus,
  X,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      if (storedUser.role === 'ADMIN') router.replace('/admin');
      else if (storedUser.role === 'PROVIDER') router.replace('/provider');
      else router.replace('/explore');
      return;
    }

    setUser(storedUser);
    setReady(true);
  }, [requireAuth, allowedRoles, router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setMobileMenuOpen(false);
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
      </div>
    );
  }

  const navLinks = (
    <>
      <Link
        href="/explore"
        onClick={() => setMobileMenuOpen(false)}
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
          onClick={() => setMobileMenuOpen(false)}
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
          onClick={() => setMobileMenuOpen(false)}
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
          href="/admin"
          onClick={() => setMobileMenuOpen(false)}
          className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            pathname === '/admin'
              ? 'bg-slate-900 text-white'
              : 'text-teal-700 hover:bg-teal-50'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin Console
        </Link>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      {/* Glassmorphic Top Navbar (70% white/glass, 20% navy ink, 10% teal CTA) */}
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-200/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/">
              <BrandLogo size="sm" showSubtitle subtitle="Marketplace" />
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">{navLinks}</nav>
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
                  className="btn-press hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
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
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="btn-press inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 sm:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Responsive Slide-Down Mobile Menu Drawer (<640px) */}
        {mobileMenuOpen && (
          <div className="animate-slide-down border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:hidden">
            <nav className="flex flex-col gap-1">{navLinks}</nav>

            <div className="mt-3 border-t border-slate-100 pt-3">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-teal-500" />
                    <span className="text-xs font-semibold text-slate-800">{user.name}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {user.role}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      <footer className="border-t border-slate-200/80 bg-white/60 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            <span className="font-semibold text-slate-700">ServeFlow Home Services</span>
            <span className="text-slate-400">· Verified local professionals</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link href="/" className="transition hover:text-slate-900">
              Home
            </Link>
            <Link href="/explore" className="transition hover:text-slate-900">
              Explore Services
            </Link>
            {user?.role === 'CUSTOMER' && (
              <Link href="/my-bookings" className="transition hover:text-slate-900">
                My Bookings
              </Link>
            )}
            {user?.role === 'PROVIDER' && (
              <Link href="/provider" className="transition hover:text-slate-900">
                Provider Workbench
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link href="/admin" className="transition hover:text-teal-700">
                Admin Console
              </Link>
            )}
            {!user && (
              <>
                <Link href="/signup" className="transition hover:text-slate-900">
                  Join as Provider
                </Link>
                <Link href="/login" className="transition hover:text-slate-900">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
