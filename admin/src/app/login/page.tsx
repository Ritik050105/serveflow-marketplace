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
import { sanitizeNextPath } from '@/lib/auth-redirect';
import {
  apiRequest,
  ApiError,
  getStoredToken,
  getStoredUser,
  setAuthSession,
  verifyServerSession,
} from '@/lib/api';
import type { User } from '@/lib/types';

function routeForRole(role: User['role']) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'PROVIDER') return '/provider';
  return '/explore';
}

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('mender_remembered_email');
      if (savedEmail) setEmail(savedEmail);
    }
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const validNext =
      typeof window !== 'undefined'
        ? sanitizeNextPath(new URLSearchParams(window.location.search).get('next'))
        : null;
    setNextPath(validNext);

    let active = true;
    async function checkExisting() {
      getStoredToken();
      let user = getStoredUser<User>();
      if (!user) {
        const verified = await verifyServerSession<User>();
        user = verified?.user ?? null;
      }
      if (!active) return;
      if (user) {
        router.replace(validNext ?? routeForRole(user.role));
        return;
      }
      setCheckingSession(false);
    }
    checkExisting();
    return () => {
      active = false;
    };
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

      setAuthSession(data.user);
      if (rememberDevice) {
        localStorage.setItem('mender_remembered_email', email.trim());
      } else {
        localStorage.removeItem('mender_remembered_email');
      }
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
      <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2A1228] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-12">
      {/* 20% Architectural Indigo Editorial Anchor Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[#4B2748] bg-[#2A1228] p-10 text-[#F9F8F6] lg:col-span-5 lg:flex lg:p-12">
        <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-15" />
        <div className="relative">
          <Link href="/">
            <BrandLogo size="md" inverted showSubtitle subtitle="On-Demand Home Services" />
          </Link>
        </div>

        <div className="relative max-w-sm space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#4B2748] bg-[#170816] px-3 py-1 text-xs font-medium text-[#D8C7D6]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F5BE3B]" />
            End-to-End Platform
          </span>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#F9F8F6]">
            One platform for customers, vetted pros, and operations.
          </h2>
          <ul className="space-y-3 text-sm text-[#D8C7D6]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F5BE3B]" />
              Book home services with real-time slot conflict guards
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F5BE3B]" />
              Accept, track, complete jobs &amp; submit 1–5 star feedback
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F5BE3B]" />
              Manage catalog, provider approvals &amp; dispatch from Admin
            </li>
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-[#4B2748] pt-4 text-xs text-[#D8C7D6]">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 font-semibold transition hover:text-[#FFFFFF]"
          >
            <Compass className="h-4 w-4 text-[#F5BE3B]" />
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

          <h1 className="text-2xl font-bold tracking-tight text-[#171317]">Sign in</h1>
          <p className="mt-1 text-sm text-[#473F47]">
            Sign in as a Customer, Service Provider, or Administrator.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-medium text-[#C2183A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171317]">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#625A62]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-9 pr-3 text-sm text-[#171317] outline-hidden transition placeholder:text-[#625A62] focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171317]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#625A62]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-9 pr-10 text-sm text-[#171317] outline-hidden transition placeholder:text-[#625A62] focus:border-[#2A1228] focus:ring-2 focus:ring-[#2A1228]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#625A62] transition hover:bg-[#E3DFDA] hover:text-[#171317]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#473F47]">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#797279] accent-[#2244FF]"
                />
                Remember this device (30 days)
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#2244FF] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1834D9] active:bg-[#1228B3] disabled:cursor-not-allowed disabled:border-[#DBD6D0] disabled:bg-[#EFECE9] disabled:text-[#625A62] disabled:shadow-none"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {process.env.NODE_ENV !== 'production' && (
            <div className="mt-5 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#625A62]">
                Quick Demo Credentials
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('CUSTOMER')}
                  className="btn-press rounded-lg border border-[#DBD6D0] bg-white px-2 py-1.5 text-xs font-semibold text-[#171317] hover:border-[#CDB8CB] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('PROVIDER')}
                  className="btn-press rounded-lg border border-[#DBD6D0] bg-white px-2 py-1.5 text-xs font-semibold text-[#171317] hover:border-[#CDB8CB] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
                >
                  Provider
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('ADMIN')}
                  className="btn-press rounded-lg border border-[#DBD6D0] bg-white px-2 py-1.5 text-xs font-semibold text-[#171317] hover:border-[#CDB8CB] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-[#DBD6D0] pt-4 text-xs">
            <span className="text-[#473F47]">New to Mender?</span>
            <Link href="/signup" className="font-semibold text-[#1834D9] hover:text-[#2A1228]">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
