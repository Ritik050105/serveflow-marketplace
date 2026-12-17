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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#123752] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-12">
      {/* 20% Harbor Navy Editorial Anchor Panel */}
      <div className="hidden flex-col justify-between border-r border-[#275170] bg-[#123752] p-12 text-[#FAF7F2] lg:col-span-5 lg:flex">
        <Link href="/">
          <BrandLogo size="lg" inverted showSubtitle subtitle="On-Demand Home Services" />
        </Link>

        <div className="max-w-sm space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#275170] bg-[#0E2A3F] px-3 py-1 text-xs font-medium text-[#EDE8E0]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E06D4B]" />
            End-to-End Platform
          </span>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#FAF7F2]">
            One platform for customers, vetted pros, and operations.
          </h2>
          <ul className="space-y-3 text-sm text-[#EDE8E0]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E06D4B]" />
              Book home services with real-time slot conflict guards
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E06D4B]" />
              Accept, track, complete jobs &amp; submit 1–5 star feedback
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E06D4B]" />
              Manage catalog, provider approvals &amp; dispatch from Admin
            </li>
          </ul>
        </div>

        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#EDE8E0] transition hover:text-[#FFFFFF]"
        >
          <Compass className="h-4 w-4 text-[#E06D4B]" />
          Browse public service catalog →
        </Link>
      </div>

      {/* 70% Warm Hearth Form Area with subtle dot-grid depth */}
      <div className="bg-dot-grid flex min-h-screen items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="material-card animate-fade-up w-full max-w-md rounded-2xl p-8">
          <div className="mb-6 lg:hidden">
            <Link href="/">
              <BrandLogo size="md" showSubtitle subtitle="Home Services Platform" />
            </Link>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1E1B18]">Sign in</h1>
          <p className="mt-1 text-sm text-[#524B43]">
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
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1B18]">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#685F55]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#8C8275] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1E1B18] outline-hidden transition placeholder:text-[#685F55] focus:border-[#123752] focus:ring-2 focus:ring-[#123752]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1E1B18]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#685F55]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#8C8275] bg-white py-2.5 pl-9 pr-10 text-sm text-[#1E1B18] outline-hidden transition placeholder:text-[#685F55] focus:border-[#123752] focus:ring-2 focus:ring-[#123752]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2 rounded-md p-1 text-[#685F55] transition hover:bg-[#EAE2D6] hover:text-[#1E1B18]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#C2481B] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#A43912] active:bg-[#8A2E0C] disabled:cursor-not-allowed disabled:border-[#D6CFC5] disabled:bg-[#EAE5DD] disabled:text-[#6E655C] disabled:shadow-none"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-[#E2DAD0] bg-[#FAF7F2] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#685F55]">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('CUSTOMER')}
                className="btn-press rounded-lg border border-[#E2DAD0] bg-white px-2 py-1.5 text-xs font-semibold text-[#1E1B18] hover:border-[#B8D4E6] hover:bg-[#EAF3F8] hover:text-[#123752]"
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('PROVIDER')}
                className="btn-press rounded-lg border border-[#E2DAD0] bg-white px-2 py-1.5 text-xs font-semibold text-[#1E1B18] hover:border-[#B8D4E6] hover:bg-[#EAF3F8] hover:text-[#123752]"
              >
                Provider
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ADMIN')}
                className="btn-press rounded-lg border border-[#E2DAD0] bg-white px-2 py-1.5 text-xs font-semibold text-[#1E1B18] hover:border-[#B8D4E6] hover:bg-[#EAF3F8] hover:text-[#123752]"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#E2DAD0] pt-4 text-xs">
            <span className="text-[#524B43]">New to ServeFlow?</span>
            <Link href="/signup" className="font-semibold text-[#155480] hover:text-[#123752]">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
