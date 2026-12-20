'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Cookie,
  DollarSign,
  Edit3,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Palette,
  Phone,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { CountUpNumber } from '@/components/CountUpNumber';
import { PortalShell } from '@/components/PortalShell';
import { RadialGaugeSvg } from '@/components/RadialGaugeSvg';
import { BookingStatusBadge, ProviderStatusBadge } from '@/components/StatusBadge';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { SparklineSvg } from '@/components/charts/SparklineSvg';
import { apiRequest, ApiError, getStoredUser, logoutSession, setAuthSession } from '@/lib/api';
import {
  getCookieConsent,
  getUiPrefs,
  saveCookieConsent,
  saveUiPrefs,
  THEME_OPTIONS,
  type CookieConsentState,
  type MenderTheme,
  type UiPrefsState,
} from '@/lib/consent';
import type { AdminMetrics, BookingItem, User } from '@/lib/types';

function readCsrfPreview(): string | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith('mender_csrf='));
  if (!hit) return null;
  const raw = decodeURIComponent(hit.slice('mender_csrf='.length));
  return raw.length > 6 ? `••••${raw.slice(-6)}` : 'Active';
}

function getBrowserSummary(): string {
  if (typeof navigator === 'undefined') return 'Web Browser Session';
  const ua = navigator.userAgent;
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac')
      ? 'macOS'
      : ua.includes('Linux')
        ? 'Linux'
        : 'Web';
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
      ? 'Chrome'
      : ua.includes('Firefox')
        ? 'Firefox'
        : 'Browser';
  return `${browser} on ${os}`;
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [sessionSecurity, setSessionSecurity] = useState<{
    transport: string;
    csrfProtected: boolean;
  } | null>(null);
  const [uiPrefs, setUiPrefs] = useState<UiPrefsState>({
    reducedMotion: false,
    quality3d: 'standard',
    theme: 'alabaster',
  });
  const [consent, setConsent] = useState<CookieConsentState>({
    v: 1,
    essential: true,
    functional: true,
    analytics: false,
    updatedAt: '',
  });
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [adminMetrics, setAdminMetrics] = useState<AdminMetrics | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const [csrfPreview, setCsrfPreview] = useState<string | null>(null);
  const [rotatedAt, setRotatedAt] = useState<string | null>(null);
  const [rotatingCsrf, setRotatingCsrf] = useState(false);
  const [browserLabel, setBrowserLabel] = useState('Active Browser');
  const [toast, setToast] = useState('');

  // Quick Edit Drawer state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    setUiPrefs(getUiPrefs());
    const storedConsent = getCookieConsent();
    if (storedConsent) setConsent(storedConsent);
    setCsrfPreview(readCsrfPreview());
    setBrowserLabel(getBrowserSummary());

    const stored = getStoredUser<User>();
    if (stored) setUser(stored);

    apiRequest<{
      user: User;
      sessionSecurity?: { transport: string; csrfProtected: boolean };
    }>('/auth/me')
      .then(async (res) => {
        setUser(res.user);
        setAuthSession(res.user);
        if (res.sessionSecurity) setSessionSecurity(res.sessionSecurity);

        if (res.user.role === 'ADMIN') {
          const [mRes, bRes] = await Promise.all([
            apiRequest<{ metrics: AdminMetrics }>('/admin/metrics'),
            apiRequest<{ bookings: BookingItem[] }>('/admin/bookings'),
          ]);
          setAdminMetrics(mRes.metrics);
          setBookings(bRes.bookings);
        } else {
          const bRes = await apiRequest<{ bookings?: BookingItem[]; assigned?: BookingItem[] }>(
            '/bookings/my',
          );
          setBookings(bRes.bookings ?? bRes.assigned ?? []);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingActivity(false));
  }, []);

  useEffect(() => {
    if (!editOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setEditOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editOpen]);

  function openEditDrawer() {
    setEditName(user?.name ?? '');
    setEditPhone(user?.phone ?? '');
    setEditSpecialty(user?.specialty ?? '');
    setEditError('');
    setEditOpen(true);
  }

  async function saveProfileChanges(e: React.FormEvent) {
    e.preventDefault();
    setEditError('');
    if (editName.trim().length < 2) {
      setEditError('Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const payload: { name: string; phone: string | null; specialty?: string | null } = {
        name: editName.trim(),
        phone: editPhone.trim() || null,
      };
      if (user?.role === 'PROVIDER') {
        payload.specialty = editSpecialty.trim() || null;
      }
      const res = await apiRequest<{ user: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setUser(res.user);
      setAuthSession(res.user);
      window.dispatchEvent(new Event('serveflow-auth-changed'));
      setEditOpen(false);
      setToast('Account profile updated cleanly.');
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Unable to save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  }

  function updateReducedMotion(nextVal: boolean) {
    const next: UiPrefsState = { ...uiPrefs, reducedMotion: nextVal };
    setUiPrefs(next);
    saveUiPrefs(next);
    setToast(nextVal ? 'Reduced motion enabled.' : 'Standard motion & 3D orbit restored.');
  }

  function update3dQuality(standardPbr: boolean) {
    const next: UiPrefsState = { ...uiPrefs, quality3d: standardPbr ? 'standard' : 'lightweight' };
    setUiPrefs(next);
    saveUiPrefs(next);
    setToast(
      standardPbr ? '3D Residence set to Standard PBR Reflections.' : '3D Residence set to Lightweight Mode.',
    );
  }

  function updateFunctionalConsent(nextVal: boolean) {
    const updated = saveCookieConsent({ functional: nextVal, analytics: consent.analytics });
    setConsent(updated);
    setToast(`Functional preferences ${nextVal ? 'enabled' : 'disabled'}.`);
  }

  function updateAnalyticsConsent(nextVal: boolean) {
    const updated = saveCookieConsent({ functional: consent.functional, analytics: nextVal });
    setConsent(updated);
    setToast(`Diagnostic telemetry ${nextVal ? 'enabled' : 'disabled'}.`);
  }

  function updateTheme(nextTheme: MenderTheme) {
    const next: UiPrefsState = { ...uiPrefs, theme: nextTheme };
    setUiPrefs(next);
    saveUiPrefs(next);
    const label = THEME_OPTIONS.find((t) => t.id === nextTheme)?.label ?? nextTheme;
    setToast(`Theme switched to ${label}.`);
  }

  async function handleRotateCsrf() {
    setRotatingCsrf(true);
    try {
      const res = await apiRequest<{ csrfToken: string; rotatedAt: string }>('/auth/csrf/rotate', {
        method: 'POST',
      });
      setCsrfPreview(`••••${res.csrfToken.slice(-6)}`);
      setRotatedAt(new Date(res.rotatedAt).toLocaleTimeString());
      setToast('CSRF synchronizer token rotated inside mender_csrf cookie.');
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : 'Unable to rotate CSRF token.');
    } finally {
      setRotatingCsrf(false);
    }
  }

  async function handleSignOutAll() {
    await logoutSession();
    window.location.href = '/login';
  }

  const initials = (user?.name ?? 'MN')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const profileCompleteness = useMemo(() => {
    if (!user) return 50;
    const checks = [Boolean(user.name), Boolean(user.email), Boolean(user.phone)];
    if (user.role === 'PROVIDER') checks.push(Boolean(user.specialty));
    const passed = checks.filter(Boolean).length;
    return Math.round((passed / checks.length) * 100);
  }, [user]);

  const activeBookingsCount = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === 'PENDING' || b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS',
      ).length,
    [bookings],
  );
  const completedBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'COMPLETED').length,
    [bookings],
  );
  const completedValue = useMemo(
    () => bookings.filter((b) => b.status === 'COMPLETED').reduce((sum, b) => sum + b.totalPrice, 0),
    [bookings],
  );
  const recentBookings = useMemo(() => bookings.slice(0, 5), [bookings]);

  const primaryCta =
    user?.role === 'ADMIN'
      ? { href: '/admin', label: 'Admin Console', Icon: ShieldCheck }
      : user?.role === 'PROVIDER'
        ? { href: '/provider', label: 'Mender Workbench', Icon: Briefcase }
        : { href: '/my-bookings', label: 'My Bookings', Icon: CalendarCheck };

  const PrimaryIcon = primaryCta.Icon;

  return (
    <PortalShell requireAuth>
      <div className="mx-auto max-w-6xl space-y-6 pb-8">
        {toast && (
          <div className="animate-fade-up flex items-center justify-between rounded-xl border border-[#B5DBD0] bg-[#E9F5F1] px-4 py-3 text-xs font-semibold text-[#0F5C48]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast('')}
              aria-label="Dismiss notification"
              className="rounded p-0.5 hover:bg-white/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Top Deep Aubergine Identity Hero */}
        <section className="glass-dark animate-fade-up relative overflow-hidden rounded-2xl p-6 text-[#F9F8F6] sm:p-8">
          <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-20" />
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(34,68,255,0.28) 0%, transparent 70%)' }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(245,190,59,0.14) 0%, transparent 70%)' }}
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#4B2748] bg-[#170816] text-xl font-bold text-[#F5BE3B] shadow-md">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#4B2748] bg-[#170816] px-2.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#F5BE3B]">
                    {user?.role ?? 'MEMBER'} ACCOUNT
                  </span>
                  {user?.role === 'PROVIDER' && (
                    <ProviderStatusBadge status={user.providerStatus} />
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#4B2748] bg-[#170816]/80 px-2.5 py-0.5 text-[10px] font-medium text-[#D8C7D6]">
                    <Lock className="h-3 w-3 text-[#F5BE3B]" />
                    AES-256-GCM Sealed
                  </span>
                </div>

                <h1 className="font-editorial mt-2 truncate text-2xl font-bold text-[#F9F8F6] sm:text-3xl">
                  {user?.name ?? 'Member Workspace'}
                </h1>
                <p className="mt-0.5 truncate text-xs text-[#D8C7D6]">
                  {user?.email}
                  {user?.phone ? ` · ${user.phone}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <RadialGaugeSvg
                percentage={profileCompleteness}
                valueText={`${profileCompleteness}%`}
                label="Profile"
                strokeColor={profileCompleteness === 100 ? '#F5BE3B' : '#2244FF'}
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openEditDrawer}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#4B2748] bg-[#170816] px-4 py-2.5 text-xs font-semibold text-[#F9F8F6] hover:bg-[#3A1B38]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#F5BE3B]" />
                  Edit Profile
                </button>
                <Link
                  href={primaryCta.href}
                  className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  <PrimaryIcon className="h-4 w-4" />
                  {primaryCta.label}
                  <ArrowRight className="arrow-slide h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 12-Col Asymmetric Bento Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 4 Cols: Account Identity & Quick Shortcuts */}
          <div className="space-y-6 lg:col-span-4">
            <div className="bento-card animate-fade-up stagger-1 rounded-2xl p-5">
              <div className="flex items-center justify-between border-b border-[#DBD6D0] pb-3.5">
                <h2 className="text-sm font-bold text-[#171317]">Account Identity</h2>
                <button
                  type="button"
                  onClick={openEditDrawer}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
                >
                  <Edit3 className="h-3 w-3" />
                  Update
                </button>
              </div>

              <div className="mt-3 divide-y divide-[#DBD6D0] text-xs">
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2 text-[#473F47]">
                    <UserIcon className="h-3.5 w-3.5 text-[#625A62]" />
                    Full Name
                  </span>
                  <span className="truncate font-semibold text-[#171317]">{user?.name}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2 text-[#473F47]">
                    <Mail className="h-3.5 w-3.5 text-[#625A62]" />
                    Email
                  </span>
                  <span className="truncate font-semibold text-[#171317]">{user?.email}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2 text-[#473F47]">
                    <Phone className="h-3.5 w-3.5 text-[#625A62]" />
                    Phone
                  </span>
                  <span className="truncate font-mono-num font-semibold text-[#171317]">
                    {user?.phone ?? 'Not added'}
                  </span>
                </div>
                {user?.role === 'PROVIDER' && (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <span className="flex items-center gap-2 text-[#473F47]">
                      <Briefcase className="h-3.5 w-3.5 text-[#625A62]" />
                      Specialty
                    </span>
                    <span className="truncate font-semibold text-[#171317]">
                      {user.specialty ?? 'General Services'}
                    </span>
                  </div>
                )}
              </div>

              {profileCompleteness < 100 && (
                <div className="mt-4 rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] p-3.5 text-xs">
                  <p className="font-bold text-[#2A1228]">Complete your verification contact</p>
                  <p className="mt-0.5 text-[11px] text-[#473F47]">
                    Add your phone number so assigned Mender pros can coordinate 2-hour arrival.
                  </p>
                  <button
                    type="button"
                    onClick={openEditDrawer}
                    className="btn-press mt-2.5 inline-flex items-center gap-1 rounded-lg bg-[#2A1228] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#170816]"
                  >
                    Complete Profile <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Workspace Shortcuts & Trust SLA Card */}
            <div className="bento-card animate-fade-up stagger-2 rounded-2xl p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                Quick Workspace Links
              </p>
              <div className="mt-3 space-y-2">
                <Link
                  href="/explore"
                  className="bento-card bento-card-interactive group flex items-center justify-between rounded-xl px-3.5 py-3 text-xs font-semibold text-[#171317]"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#2244FF]" />
                    Browse Verified Services
                  </span>
                  <ArrowRight className="arrow-slide h-3.5 w-3.5 text-[#625A62]" />
                </Link>

                <Link
                  href={primaryCta.href}
                  className="bento-card bento-card-interactive group flex items-center justify-between rounded-xl px-3.5 py-3 text-xs font-semibold text-[#171317]"
                >
                  <span className="flex items-center gap-2">
                    <PrimaryIcon className="h-4 w-4 text-[#2A1228]" />
                    {primaryCta.label}
                  </span>
                  <ArrowRight className="arrow-slide h-3.5 w-3.5 text-[#625A62]" />
                </Link>

                <Link
                  href="/privacy#cookies"
                  className="bento-card bento-card-interactive group flex items-center justify-between rounded-xl px-3.5 py-3 text-xs font-semibold text-[#171317]"
                >
                  <span className="flex items-center gap-2">
                    <Cookie className="h-4 w-4 text-[#854D0E]" />
                    Cookie &amp; Encryption Table
                  </span>
                  <ArrowRight className="arrow-slide h-3.5 w-3.5 text-[#625A62]" />
                </Link>
              </div>

              <div className="tactile-well mt-4 rounded-xl p-3.5 text-[11px] text-[#473F47]">
                <p className="flex items-center gap-1.5 font-bold text-[#2A1228]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2244FF]" />
                  2-Hr Guarded Window SLA
                </p>
                <p className="mt-1 leading-relaxed">
                  Backed by Mender&apos;s 7–60 day trade workmanship guarantee and overlap guard.
                </p>
              </div>
            </div>
          </div>

          {/* Right 8 Cols: KPI Telemetry, Recent Feed, Toggle Controls & Crypto Vault */}
          <div className="space-y-6 lg:col-span-8">
            {/* 4-Card Kinetic KPI Strip */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {user?.role === 'ADMIN' ? (
                <>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Users</span>
                      <UserIcon className="icon-tilt h-4 w-4 text-[#2A1228]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#171317]">
                      <CountUpNumber value={adminMetrics?.totalUsers ?? 0} />
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[2, 4, 5, adminMetrics?.totalUsers ?? 6]} color="#2A1228" label="Users" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Verified Pros</span>
                      <Briefcase className="icon-tilt h-4 w-4 text-[#2244FF]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#2244FF]">
                      <CountUpNumber value={adminMetrics?.activeProviders ?? 0} />
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[1, 2, 2, adminMetrics?.activeProviders ?? 3]} color="#2244FF" label="Pros" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Total Bookings</span>
                      <Calendar className="icon-tilt h-4 w-4 text-[#1834D9]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#171317]">
                      <CountUpNumber value={adminMetrics?.totalBookings ?? bookings.length} />
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[1, 3, 5, adminMetrics?.totalBookings ?? 6]} color="#1834D9" label="Bookings" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Volume</span>
                      <DollarSign className="icon-tilt h-4 w-4 text-[#854D0E]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#171317]">
                      <CountUpNumber prefix="$" value={Math.round(adminMetrics?.completedRevenue ?? 0)} />
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[20, 60, 95, Math.round(adminMetrics?.completedRevenue ?? 120)]} color="#854D0E" label="Revenue" />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>{user?.role === 'PROVIDER' ? 'Assigned' : 'Bookings'}</span>
                      <Calendar className="icon-tilt h-4 w-4 text-[#2A1228]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#171317]">
                      {loadingActivity ? '—' : <CountUpNumber value={bookings.length} />}
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[1, 2, Math.max(1, bookings.length - 1), Math.max(1, bookings.length)]} color="#2A1228" label="Total" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Active</span>
                      <Activity className="icon-tilt h-4 w-4 text-[#2244FF]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#2244FF]">
                      {loadingActivity ? '—' : <CountUpNumber value={activeBookingsCount} />}
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[1, 1, Math.max(1, activeBookingsCount)]} color="#2244FF" label="Active" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>Completed</span>
                      <CheckCircle2 className="icon-tilt h-4 w-4 text-[#0F5C48]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#0F5C48]">
                      {loadingActivity ? '—' : <CountUpNumber value={completedBookingsCount} />}
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[0, 1, Math.max(1, completedBookingsCount)]} color="#0F5C48" label="Done" />
                    </div>
                  </div>
                  <div className="bento-card bento-card-interactive group rounded-2xl p-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#625A62]">
                      <span>{user?.role === 'PROVIDER' ? 'Earned' : 'Spent'}</span>
                      <DollarSign className="icon-tilt h-4 w-4 text-[#854D0E]" />
                    </div>
                    <p className="font-display mt-2 text-2xl font-extrabold text-[#171317]">
                      {loadingActivity ? '—' : <CountUpNumber prefix="$" value={Math.round(completedValue)} />}
                    </p>
                    <div className="mt-2">
                      <SparklineSvg values={[0, Math.round(completedValue * 0.45), Math.max(10, Math.round(completedValue))]} color="#854D0E" label="Value" />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Recent Bookings & Live Activity Feed */}
            <div className="bento-card animate-fade-up stagger-2 overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-[#DBD6D0] px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-bold text-[#171317]">Recent Account Activity</h2>
                  <p className="text-[11px] text-[#625A62]">
                    Live scheduled services and completion records
                  </p>
                </div>
                <Link
                  href={primaryCta.href}
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
                >
                  Open full view <ArrowRight className="arrow-slide h-3.5 w-3.5" />
                </Link>
              </div>

              {loadingActivity ? (
                <div className="space-y-2.5 p-5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-shimmer h-14 rounded-xl border border-[#DBD6D0]" />
                  ))}
                </div>
              ) : recentBookings.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-xs font-semibold text-[#171317]">No bookings recorded yet</p>
                  <p className="mt-1 text-[11px] text-[#625A62]">
                    Book your first vetted home specialist to see live tracking here.
                  </p>
                  <Link
                    href="/explore"
                    className="btn-press btn-sheen mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
                  >
                    Explore Services <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#DBD6D0]">
                  {recentBookings.map((item) => (
                    <Link
                      key={item.id}
                      href={
                        user?.role === 'ADMIN'
                          ? `/bookings?inspect=${item.id}`
                          : user?.role === 'PROVIDER'
                            ? '/provider'
                            : '/my-bookings'
                      }
                      className="row-hover-rail flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs transition-colors hover:bg-[#F4EDF3]/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#171317]">{item.service.name}</span>
                          <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-1.5 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                            {item.service.category}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono-num text-[11px] text-[#625A62]">
                          {item.scheduledDate} · {item.timeSlot}
                          {item.provider ? ` · Pro: ${item.provider.name}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <BookingStatusBadge status={item.status} />
                        <span className="font-mono-num text-sm font-bold text-[#171317]">
                          ${item.totalPrice}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Interactive Appearance Themes, 3D Quality & Cookie Toggles */}
            <div className="bento-card animate-fade-up stagger-3 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DBD6D0] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECEFFF] text-[#2244FF]">
                    <Palette className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#171317]">
                      Themes, 3D Viewport &amp; Cookie Toggles
                    </h2>
                    <p className="text-[11px] text-[#625A62]">
                      Switch visual theme or toggle persisted <code className="font-mono-num">mender_ui_prefs</code> &amp; <code className="font-mono-num">mender_cookie_consent</code> settings
                    </p>
                  </div>
                </div>
                <span className="rounded-md border border-[#DBD6D0] bg-[#EFECE9] px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#473F47]">
                  3 Themes · 4 Switches
                </span>
              </div>

              {/* 3 Interactive Visual Theme Cards */}
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {THEME_OPTIONS.map((opt) => {
                  const selected = uiPrefs.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateTheme(opt.id)}
                      aria-pressed={selected}
                      className={`btn-press flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-[#2244FF] bg-[#ECEFFF] ring-1 ring-[#2244FF]'
                          : 'border-[#DBD6D0] bg-[#F9F8F6] hover:border-[#2A1228]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#171317]">{opt.label}</span>
                        {selected && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2244FF]" />}
                      </div>
                      <p className="mt-1 text-[10px] leading-snug text-[#625A62]">{opt.tagline}</p>
                      <div className="mt-3 flex items-center gap-1.5">
                        {opt.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 flex-1 rounded-md border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 divide-y divide-[#DBD6D0] border-t border-[#DBD6D0] pt-3">
                <ToggleSwitch
                  id="toggle-pbr-3d"
                  checked={uiPrefs.quality3d === 'standard'}
                  onChange={update3dQuality}
                  label="Blender 3D PBR Studio Reflections"
                  description="Enable RoomEnvironment metallic IBL reflections & PCF soft shadows on the interactive 3D home scene (disable for low-memory devices)."
                />
                <ToggleSwitch
                  id="toggle-reduced-motion"
                  checked={uiPrefs.reducedMotion}
                  onChange={updateReducedMotion}
                  accentColor="aubergine"
                  label="Reduced Motion & Pause Auto-Orbit"
                  description="Freezes ambient washes, SVG pulse loops, count-up transitions, and 3D continuous rotation across the portal."
                />
                <ToggleSwitch
                  id="toggle-functional-cookies"
                  checked={consent.functional}
                  onChange={updateFunctionalConsent}
                  label="Functional UI Preferences Cookie"
                  description="Saves your sort order, reduced-motion accessibility, and 3D viewport preferences across sessions."
                />
                <ToggleSwitch
                  id="toggle-analytics-cookies"
                  checked={consent.analytics}
                  onChange={updateAnalyticsConsent}
                  label="Anonymous Performance Diagnostics"
                  description="Permits local route timing checks without cross-site advertising trackers."
                />
              </div>
            </div>

            {/* Cryptographic Session Vault & CSRF Controls */}
            <div id="security" className="bento-card animate-fade-up stagger-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DBD6D0] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#2A1228] text-[#F5BE3B]">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#171317]">
                      Cryptographic Session Vault &amp; CSRF Shield
                    </h2>
                    <p className="text-[11px] text-[#625A62]">
                      {browserLabel} · Zero raw JWT tokens exposed in localStorage
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-[#B5DBD0] bg-[#E9F5F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F5C48]">
                  AES-256-GCM &amp; CSRF Active
                </span>
              </div>

              <div className="spec-grid mt-4 grid-cols-2 sm:grid-cols-4">
                <div className="bg-white px-3 py-2">
                  <p className="spec-label">Session Cipher</p>
                  <p className="spec-value font-mono-num">AES-256-GCM</p>
                </div>
                <div className="bg-white px-3 py-2">
                  <p className="spec-label">Cookie Transport</p>
                  <p className="spec-value truncate font-mono-num">
                    {sessionSecurity?.transport ?? 'HttpOnly Cookie'}
                  </p>
                </div>
                <div className="bg-white px-3 py-2">
                  <p className="spec-label">CSRF Token</p>
                  <p className="spec-value font-mono-num text-[#0F5C48]">
                    {csrfPreview ?? (sessionSecurity?.csrfProtected ? 'Active' : 'Matched')}
                  </p>
                </div>
                <div className="bg-white px-3 py-2">
                  <p className="spec-label">Password KDF</p>
                  <p className="spec-value font-mono-num">scrypt (N=16384)</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] px-4 py-3 text-xs">
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-[#171317]">
                    <KeyRound className="h-3.5 w-3.5 text-[#2244FF]" />
                    Double-Submit CSRF Rotation
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#625A62]">
                    {rotatedAt
                      ? `Rotated at ${rotatedAt} inside mender_csrf cookie.`
                      : 'Issue a fresh 256-bit anti-CSRF synchronizer token anytime.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={rotatingCsrf}
                  onClick={handleRotateCsrf}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3] disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${rotatingCsrf ? 'animate-spin' : ''}`} />
                  {rotatingCsrf ? 'Rotating...' : 'Rotate CSRF Token'}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DBD6D0] pt-4 text-xs">
                <div className="flex flex-wrap gap-3 font-semibold text-[#1834D9]">
                  <Link href="/privacy#cookies" className="hover:text-[#2A1228]">
                    Inspect Cookie Inventory &rarr;
                  </Link>
                  <Link href="/terms" className="hover:text-[#2A1228]">
                    Warranty &amp; Terms &rarr;
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={handleSignOutAll}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3.5 py-2 text-xs font-semibold text-[#C2183A] hover:bg-[#C2183A] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out &amp; Clear Cookies
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Edit Profile Drawer */}
      {editOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-[#170816]/45 backdrop-blur-[2px]">
          <div className="fixed inset-0" onClick={() => setEditOpen(false)} />
          <form
            onSubmit={saveProfileChanges}
            className="animate-slide-right relative z-10 flex h-dvh max-h-dvh w-full max-w-md flex-col justify-between overflow-hidden border-l border-[#DBD6D0] bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[#DBD6D0] pb-4">
                <div>
                  <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[10px] font-semibold text-[#2A1228]">
                    {user?.role} PROFILE
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold text-[#171317]">Edit Account Details</h2>
                  <p className="text-xs text-[#625A62]">
                    Changes save securely via CSRF-verified <code className="font-mono-num">PATCH /api/auth/me</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  aria-label="Close edit drawer"
                  className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {editError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] p-3 text-xs font-medium text-[#C2183A]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2.5 text-sm text-[#171317] outline-hidden focus:border-[#2A1228]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#171317]">
                  Phone Number
                </label>
                <input
                  type="text"
                  maxLength={25}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+1-555-0199"
                  className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2.5 text-sm text-[#171317] outline-hidden focus:border-[#2A1228]"
                />
              </div>

              {user?.role === 'PROVIDER' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
                    Primary Trade Specialty
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editSpecialty}
                    onChange={(e) => setEditSpecialty(e.target.value)}
                    placeholder="e.g., Home Cleaning & AC Repair"
                    className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2.5 text-sm text-[#171317] outline-hidden focus:border-[#2A1228]"
                  />
                </div>
              )}

              <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3.5 text-xs">
                <p className="spec-label">Verified Email (Read-Only)</p>
                <p className="mt-1 font-semibold text-[#473F47]">{user?.email}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#DBD6D0] pt-4">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-4 py-2.5 text-xs font-semibold text-[#171317] hover:bg-[#EFECE9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-press btn-sheen inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9] disabled:opacity-60"
              >
                {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
