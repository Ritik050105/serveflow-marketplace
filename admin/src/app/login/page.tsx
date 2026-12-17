'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import {
  apiRequest,
  ApiError,
  getStoredToken,
  getStoredUser,
  setAuthSession,
} from '@/lib/api';
import type { User } from '@/lib/types';

function routeForRole(role: User['role']) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'PROVIDER') return '/provider';
  return '/explore';
}

function getSafeNextParam(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('next');
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const validNext = getSafeNextParam();
    setNextPath(validNext);

    const token = getStoredToken();
    const user = getStoredUser<User>();
    if (token && user) {
      router.replace(validNext ?? routeForRole(user.role));
      return;
    }
    setCheckingSession(false);
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      setAuthSession(data.token, data.user);
      window.dispatchEvent(new Event('serveflow-auth-changed'));
      router.replace(nextPath ?? routeForRole(data.user.role));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the API server. Ensure the backend is running.',
      );
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN') {
    setError('');
    setEmail(
      role === 'ADMIN'
        ? 'admin@demo.com'
        : role === 'PROVIDER'
          ? 'provider@demo.com'
          : 'customer@demo.com',
    );
    setPassword('Password123!');
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#1B1F4B] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-12">
      {/* 20% Architectural Indigo Editorial Anchor Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[#2E346E] bg-[#1B1F4B] p-10 text-[#F5F7FA] lg:col-span-5 lg:flex lg:p-12">
        <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-15" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#087F72]/25 blur-3xl" />
        <div className="relative">
          <Link href="/">
            <BrandLogo size="md" inverted showSubtitle subtitle="On-Demand Home Services" />
          </Link>
        </div>

        <div className="relative max-w-sm space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2E346E] bg-[#0E102B] px-3 py-1 text-xs font-medium text-[#CBD5E1]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
            End-to-End Platform
          </span>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#F5F7FA]">
            One platform for customers, vetted pros, and operations.
          </h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
              Book home services with real-time slot conflict guards
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
              Accept, track, complete jobs &amp; submit 1–5 star feedback
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
              Manage catalog, provider approvals &amp; dispatch from Admin
            </li>
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-[#2E346E] pt-4 text-xs text-[#CBD5E1]">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 font-semibold transition hover:text-[#FFFFFF]"
          >
            <Compass className="h-4 w-4 text-[#2DD4BF]" />
            Explore catalog →
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
          </div>
        </div>
      </div>

      {/* 70% Warm Hearth Form Area with subtle dot-grid depth */}
      <div className="bg-dot-grid flex min-h-screen items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="material-card animate-fade-up w-full max-w-md rounded-2xl p-8">
          <div className="mb-6 lg:hidden">
            <Link href="/">
              <BrandLogo size="md" showSubtitle subtitle="Home Services Platform" />
            </Link>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Sign in</h1>
          <p className="mt-1 text-sm text-[#344054]">
            Sign in as a Customer, Service Provider, or Administrator.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#101828]">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475467]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#7A869A] bg-white py-2.5 pl-9 pr-3 text-sm text-[#101828] outline-hidden transition placeholder:text-[#475467] focus:border-[#1B1F4B] focus:ring-2 focus:ring-[#1B1F4B]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#101828]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475467]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#7A869A] bg-white py-2.5 pl-9 pr-10 text-sm text-[#101828] outline-hidden transition placeholder:text-[#475467] focus:border-[#1B1F4B] focus:ring-2 focus:ring-[#1B1F4B]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#475467] transition hover:bg-[#DFE7F0] hover:text-[#101828]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#087F72] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#06675D] active:bg-[#05524A] disabled:cursor-not-allowed disabled:border-[#DCE3EC] disabled:bg-[#EAEFF5] disabled:text-[#475467] disabled:shadow-none"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#475467]">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('CUSTOMER')}
                className="btn-press rounded-lg border border-[#DCE3EC] bg-white px-2 py-1.5 text-xs font-semibold text-[#101828] hover:border-[#C7CDF0] hover:bg-[#EEF0FB] hover:text-[#1B1F4B]"
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('PROVIDER')}
                className="btn-press rounded-lg border border-[#DCE3EC] bg-white px-2 py-1.5 text-xs font-semibold text-[#101828] hover:border-[#C7CDF0] hover:bg-[#EEF0FB] hover:text-[#1B1F4B]"
              >
                Provider
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ADMIN')}
                className="btn-press rounded-lg border border-[#DCE3EC] bg-white px-2 py-1.5 text-xs font-semibold text-[#101828] hover:border-[#C7CDF0] hover:bg-[#EEF0FB] hover:text-[#1B1F4B]"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#DCE3EC] pt-4 text-xs">
            <span className="text-[#344054]">New to HomeCraft?</span>
            <Link href="/signup" className="font-semibold text-[#2563EB] hover:text-[#1B1F4B]">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
