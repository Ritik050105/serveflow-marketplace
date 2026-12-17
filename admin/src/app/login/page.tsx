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
      window.dispatchEvent(new Event('Mender-auth-changed'));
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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#173328] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-12">
      {/* 20% Architectural Indigo Editorial Anchor Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[#2A5242] bg-[#173328] p-10 text-[#FAF8F4] lg:col-span-5 lg:flex lg:p-12">
        <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-15" />
        <div className="relative">
          <Link href="/">
            <BrandLogo size="md" inverted showSubtitle subtitle="On-Demand Home Services" />
          </Link>
        </div>

        <div className="relative max-w-sm space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2A5242] bg-[#10241C] px-3 py-1 text-xs font-medium text-[#C8D6CE]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E0A334]" />
            End-to-End Platform
          </span>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#FAF8F4]">
            One platform for customers, vetted pros, and operations.
          </h2>
          <ul className="space-y-3 text-sm text-[#C8D6CE]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E0A334]" />
              Book home services with real-time slot conflict guards
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E0A334]" />
              Accept, track, complete jobs &amp; submit 1–5 star feedback
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E0A334]" />
              Manage catalog, provider approvals &amp; dispatch from Admin
            </li>
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-[#2A5242] pt-4 text-xs text-[#C8D6CE]">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 font-semibold transition hover:text-[#FFFFFF]"
          >
            <Compass className="h-4 w-4 text-[#E0A334]" />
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

          <h1 className="text-2xl font-bold tracking-tight text-[#1C1A17]">Sign in</h1>
          <p className="mt-1 text-sm text-[#4A453E]">
            Sign in as a Customer, Service Provider, or Administrator.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] px-3.5 py-2.5 text-xs font-medium text-[#A61C2B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1A17]">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#665F56]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#857D71] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1C1A17] outline-hidden transition placeholder:text-[#665F56] focus:border-[#173328] focus:ring-2 focus:ring-[#173328]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1C1A17]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#665F56]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#857D71] bg-white py-2.5 pl-9 pr-10 text-sm text-[#1C1A17] outline-hidden transition placeholder:text-[#665F56] focus:border-[#173328] focus:ring-2 focus:ring-[#173328]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#665F56] transition hover:bg-[#E6E0D5] hover:text-[#1C1A17]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#A82F15] active:bg-[#8E2610] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56] disabled:shadow-none"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F4] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#665F56]">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('CUSTOMER')}
                className="btn-press rounded-lg border border-[#DDD6CA] bg-white px-2 py-1.5 text-xs font-semibold text-[#1C1A17] hover:border-[#B8CCC1] hover:bg-[#E9F0EC] hover:text-[#173328]"
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('PROVIDER')}
                className="btn-press rounded-lg border border-[#DDD6CA] bg-white px-2 py-1.5 text-xs font-semibold text-[#1C1A17] hover:border-[#B8CCC1] hover:bg-[#E9F0EC] hover:text-[#173328]"
              >
                Provider
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ADMIN')}
                className="btn-press rounded-lg border border-[#DDD6CA] bg-white px-2 py-1.5 text-xs font-semibold text-[#1C1A17] hover:border-[#B8CCC1] hover:bg-[#E9F0EC] hover:text-[#173328]"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#DDD6CA] pt-4 text-xs">
            <span className="text-[#4A453E]">New to Mender?</span>
            <Link href="/signup" className="font-semibold text-[#1E4D3B] hover:text-[#173328]">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
