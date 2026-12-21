'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  Compass,
  Home,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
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

export function PortalShell({
  children,
  requireAuth = false,
  allowedRoles,
  backgroundVariant = 'portal',
}: {
  children: React.ReactNode;
  requireAuth?: boolean;
  allowedRoles?: Array<User['role']>;
  backgroundVariant?: 'portal' | 'hero';
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!requireAuth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function syncAuth() {
      getStoredToken();
      let storedUser = getStoredUser<User>();

      if (!storedUser) {
        const verified = await verifyServerSession<User>();
        storedUser = verified?.user ?? null;
      }

      if (!active) return;

      if (!storedUser) {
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
      active = false;
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('focus', syncAuth);
      window.removeEventListener('serveflow-auth-changed', syncAuth);
    };
  }, [requireAuth, allowedRoles, router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  async function handleLogout() {
    await logoutSession();
    setUser(null);
    setMobileMenuOpen(false);
    router.replace('/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
      </div>
    );
  }

  const initials = (user?.name ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navLinks = (
    <>
      <Link
        href="/"
        aria-current={pathname === '/' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
        className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ₹${
          pathname === '/'
            ? 'bg-[#2A1228] text-[#F9F8F6] shadow-xs'
            : 'text-[#473F47] hover:bg-white hover:text-[#171317]'
        }`}
      >
        <Home className="h-3.5 w-3.5" />
        Home
      </Link>

      <Link
        href="/explore"
        aria-current={pathname === '/explore' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
        className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ₹${
          pathname === '/explore'
            ? 'bg-[#2A1228] text-[#F9F8F6] shadow-xs'
            : 'text-[#473F47] hover:bg-white hover:text-[#171317]'
        }`}
      >
        <Compass className="h-3.5 w-3.5" />
        Explore Services
      </Link>

      {user?.role === 'CUSTOMER' && (
        <Link
          href="/my-bookings"
          aria-current={pathname === '/my-bookings' ? 'page' : undefined}
          onClick={() => setMobileMenuOpen(false)}
          className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ₹${
            pathname === '/my-bookings'
              ? 'bg-[#2A1228] text-[#F9F8F6] shadow-xs'
              : 'text-[#473F47] hover:bg-white hover:text-[#171317]'
          }`}
        >
          <CalendarCheck className="h-3.5 w-3.5" />
          My Bookings
        </Link>
      )}

      {user?.role === 'PROVIDER' && (
        <Link
          href="/provider"
          aria-current={pathname === '/provider' ? 'page' : undefined}
          onClick={() => setMobileMenuOpen(false)}
          className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ₹${
            pathname === '/provider'
              ? 'bg-[#2A1228] text-[#F9F8F6] shadow-xs'
              : 'text-[#473F47] hover:bg-white hover:text-[#171317]'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" />
          Provider Workbench
        </Link>
      )}

      {user?.role === 'ADMIN' && (
        <Link
          href="/admin"
          aria-current={pathname === '/admin' ? 'page' : undefined}
          onClick={() => setMobileMenuOpen(false)}
          className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ₹${
            pathname === '/admin'
              ? 'bg-[#2A1228] text-[#F9F8F6] shadow-xs'
              : 'text-[#1834D9] hover:bg-[#ECEFFF]'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin Console
        </Link>
      )}
    </>
  );

  return (
    <div className="relative flex min-h-screen flex-col">
      <AmbientBackground variant={backgroundVariant} showScrollProgress />

      {/* Structured 3-Zone Studio Topbar */}
      <header className="glass-panel sticky top-0 z-40 border-b border-[#DBD6D0]">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6">
          {/* Zone 1: Brand Identity + Segmented Nav Track */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-5">
            <Link href="/" className="shrink-0">
              <BrandLogo size="sm" showSubtitle subtitle="Marketplace" />
            </Link>

            <span className="hidden h-5 w-px shrink-0 bg-[#DBD6D0] md:block" aria-hidden="true" />

            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 rounded-xl border border-[#DBD6D0] bg-[#EFECE9]/80 p-1 md:flex"
            >
              {navLinks}
            </nav>
          </div>

          {/* Zone 3: Sound Toggle, Theme Switcher & Unified Account Cluster */}
          <div className="flex shrink-0 items-center gap-2">
            <SoundToggleButton />
            <ThemeSwitcher compact />
            {user ? (
              <div className="hidden items-center gap-1 rounded-xl border border-[#DBD6D0] bg-white p-1 md:flex">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-lg px-2 py-1 transition hover:bg-[#F4EDF3]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2A1228] text-[10px] font-bold text-[#F9F8F6]">
                    {initials}
                  </span>
                  <span className="max-w-[100px] truncate text-xs font-semibold text-[#171317] lg:max-w-[130px]">
                    {user.name}
                  </span>
                  <span className="hidden rounded bg-[#EFECE9] px-1.5 py-0.5 text-[10px] font-semibold text-[#473F47] xl:inline-block">
                    {user.role}
                  </span>
                </Link>
                <span className="h-4 w-px bg-[#DBD6D0]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[#473F47] hover:bg-[#FFF0F3] hover:text-[#C2183A] lg:px-2.5"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  href="/login"
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-[#CDB8CB] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="btn-sheen inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#2244FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1834D9] active:bg-[#1228B3]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Get Started
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="btn-press inline-flex items-center justify-center rounded-lg border border-[#DBD6D0] bg-white p-2 text-[#171317] hover:bg-[#E3DFDA] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Backdrop & Slide-Down Drawer (<768px) */}
        {mobileMenuOpen && (
          <>
            <div
              className="animate-fade-in fixed inset-0 top-16 z-30 bg-[#170816]/35 backdrop-blur-[2px] md:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="animate-slide-down relative z-40 border-t border-[#DBD6D0] bg-white px-4 py-4 shadow-lg md:hidden">
              <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                Navigation
              </p>
              <nav className="flex flex-col gap-1">{navLinks}</nav>

              <div className="mt-4 border-t border-[#DBD6D0] pt-3">
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                  Account
                </p>
                {user ? (
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href="/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F4EDF3]"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2A1228] text-[10px] font-bold text-[#F9F8F6]">
                        {initials}
                      </span>
                      <span className="truncate text-xs font-semibold text-[#171317]">
                        {user.name}
                      </span>
                      <span className="shrink-0 rounded bg-[#EFECE9] px-1.5 py-0.5 text-[10px] font-semibold text-[#473F47]">
                        {user.role}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#F5C2CD] bg-[#FFF0F3] px-3 py-1.5 text-xs font-semibold text-[#C2183A] hover:bg-[#C2183A] hover:text-white"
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
                      className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CDB8CB] bg-white px-3 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Sign in
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-sheen inline-flex items-center justify-center gap-1.5 rounded-lg border border-transparent bg-[#2244FF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </header>

      <main className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      {/* Structured 4-Column Editorial Studio Footer */}
      <footer className="relative z-10 border-t border-[#DBD6D0] bg-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-9 text-xs text-[#625A62] sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#2244FF]" />
              <span className="font-editorial text-sm font-bold text-[#2A1228]">
                Mender Home Services
              </span>
            </div>
            <p className="max-w-sm leading-relaxed text-[#625A62]">
              Verified local specialists, transparent upfront pricing, and 2-hour guarded arrival
              windows backed by 24h Standard, 6h Urgent, and 2h Emergency SLA tracking.
            </p>
            <div className="space-y-1 pt-1 text-[11px] text-[#473F47]">
              <p className="font-mono-num font-semibold">Dispatch: +1-800-555-0199</p>
              <p>Email: support@mender.local</p>
              <p>Hours: Mon–Sun · 07:00 – 21:00</p>
            </div>
          </div>

          <div className="space-y-2 lg:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#473F47]">
              Marketplace
            </p>
            <div className="flex flex-col gap-1.5 font-medium">
              <Link href="/" className="transition hover:text-[#1834D9]">
                Home
              </Link>
              <Link href="/explore" className="transition hover:text-[#1834D9]">
                Explore Services
              </Link>
              <Link href="/about" className="transition hover:text-[#1834D9]">
                About Mender
              </Link>
              <Link href="/faq" className="transition hover:text-[#1834D9]">
                Help &amp; FAQ
              </Link>
              <Link href="/contact" className="transition hover:text-[#1834D9]">
                Contact Support
              </Link>
            </div>
          </div>

          <div className="space-y-2 lg:col-span-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#473F47]">
              Service Areas &amp; SLA
            </p>
            <div className="space-y-1.5 text-[11px] leading-relaxed text-[#625A62]">
              <p>Willowbrook · Harborview · Cedarcrest · Northbridge · Meadowlark · Brookside</p>
              <p className="font-medium text-[#473F47]">
                Standard: 24h · Urgent: 6h · Emergency: 2h
              </p>
              <p>30–90 day workmanship warranty on completed jobs.</p>
            </div>
          </div>

          <div className="space-y-2 lg:col-span-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#473F47]">
              Account &amp; Governance
            </p>
            <div className="flex flex-col gap-1.5 font-medium">
              {!user && (
                <>
                  <Link href="/signup?role=PROVIDER" className="transition hover:text-[#1834D9]">
                    Join as Mender Pro
                  </Link>
                  <Link href="/login" className="transition hover:text-[#1834D9]">
                    Sign in
                  </Link>
                </>
              )}
              {user?.role === 'CUSTOMER' && (
                <Link href="/my-bookings" className="transition hover:text-[#1834D9]">
                  My Bookings
                </Link>
              )}
              {user?.role === 'PROVIDER' && (
                <Link href="/provider" className="transition hover:text-[#1834D9]">
                  Provider Workbench
                </Link>
              )}
              {user?.role === 'ADMIN' && (
                <Link href="/admin" className="transition hover:text-[#1834D9]">
                  Admin Console
                </Link>
              )}
              {user && (
                <Link href="/profile" className="transition hover:text-[#1834D9]">
                  My Profile
                </Link>
              )}
              <Link href="/terms" className="transition hover:text-[#1834D9]">
                Terms of Service
              </Link>
              <Link href="/privacy" className="transition hover:text-[#1834D9]">
                Privacy &amp; Encryption
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('mender-open-cookie-prefs'))}
                className="text-left transition hover:text-[#1834D9]"
              >
                Cookie Preferences
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
