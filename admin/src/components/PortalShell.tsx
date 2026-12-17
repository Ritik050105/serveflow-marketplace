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
    function syncAuth() {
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
    }

    syncAuth();
    window.addEventListener('storage', syncAuth);
    window.addEventListener('focus', syncAuth);
    window.addEventListener('serveflow-auth-changed', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('focus', syncAuth);
      window.removeEventListener('serveflow-auth-changed', syncAuth);
    };
  }, [requireAuth, allowedRoles, router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event('serveflow-auth-changed'));
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#1B1F4B] border-t-transparent" />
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
            ? 'bg-[#1B1F4B] text-[#F5F7FA]'
            : 'text-[#344054] hover:bg-[#DFE7F0] hover:text-[#101828]'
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
              ? 'bg-[#1B1F4B] text-[#F5F7FA]'
              : 'text-[#344054] hover:bg-[#DFE7F0] hover:text-[#101828]'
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
              ? 'bg-[#1B1F4B] text-[#F5F7FA]'
              : 'text-[#344054] hover:bg-[#DFE7F0] hover:text-[#101828]'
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
              ? 'bg-[#1B1F4B] text-[#F5F7FA]'
              : 'text-[#2563EB] hover:bg-[#EEF0FB]'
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
      {/* Glassmorphic Top Navbar (Spotless Mineral, Architectural Indigo, Craftsman Teal) */}
      <header className="glass-panel sticky top-0 z-40 border-b border-[#DCE3EC]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/">
              <BrandLogo size="sm" showSubtitle subtitle="Marketplace" />
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">{navLinks}</nav>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="hidden items-center gap-2 rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] px-2.5 py-1 transition hover:border-[#1B1F4B] hover:bg-white sm:flex"
                >
                  <span className="h-2 w-2 rounded-full bg-[#087F72]" />
                  <span className="text-xs font-semibold text-[#101828]">{user.name}</span>
                  <span className="rounded bg-[#EAEFF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#344054]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-press hidden items-center gap-1.5 rounded-lg border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#FDA4AF] hover:bg-[#FFF1F2] hover:text-[#BE123C] sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#C7CDF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#087F72] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#06675D] active:bg-[#05524A]"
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
              className="btn-press inline-flex items-center justify-center rounded-lg border border-[#DCE3EC] bg-white p-2 text-[#101828] hover:bg-[#DFE7F0] sm:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Responsive Slide-Down Mobile Menu Drawer (<640px) */}
        {mobileMenuOpen && (
          <div className="animate-slide-down border-t border-[#DCE3EC] bg-white/95 px-4 py-3 backdrop-blur-md sm:hidden">
            <nav className="flex flex-col gap-1">{navLinks}</nav>

            <div className="mt-3 border-t border-[#DCE3EC] pt-3">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-[#EEF0FB]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#087F72]" />
                    <span className="text-xs font-semibold text-[#101828]">{user.name}</span>
                    <span className="rounded bg-[#EAEFF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#344054]">
                      {user.role}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#FDA4AF] bg-[#FFF1F2] px-3 py-1.5 text-xs font-semibold text-[#BE123C] hover:bg-[#BE123C] hover:text-white"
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
                    className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C7CDF0] bg-white px-3 py-2 text-xs font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg border border-transparent bg-[#087F72] px-3 py-2 text-xs font-semibold text-white hover:bg-[#06675D]"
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      <footer className="border-t border-[#DCE3EC] bg-white/75 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-[#475467] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#087F72]" />
            <span className="font-semibold text-[#101828]">HomeCraft Home Services</span>
            <span className="text-[#475467]">· Verified local professionals</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link href="/" className="transition hover:text-[#2563EB]">
              Home
            </Link>
            <Link href="/explore" className="transition hover:text-[#2563EB]">
              Explore Services
            </Link>
            {user?.role === 'CUSTOMER' && (
              <Link href="/my-bookings" className="transition hover:text-[#2563EB]">
                My Bookings
              </Link>
            )}
            {user?.role === 'PROVIDER' && (
              <Link href="/provider" className="transition hover:text-[#2563EB]">
                Provider Workbench
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link href="/admin" className="transition hover:text-[#2563EB]">
                Admin Console
              </Link>
            )}
            {!user && (
              <>
                <Link href="/signup?role=PROVIDER" className="transition hover:text-[#2563EB]">
                  Join as Provider
                </Link>
                <Link href="/login" className="transition hover:text-[#2563EB]">
                  Sign in
                </Link>
              </>
            )}
            <Link href="/terms" className="transition hover:text-[#2563EB]">
              Terms
            </Link>
            <Link href="/privacy" className="transition hover:text-[#2563EB]">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
