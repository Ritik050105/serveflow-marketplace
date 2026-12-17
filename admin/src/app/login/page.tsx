'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, Compass, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { apiRequest, ApiError, setAuthSession } from '@/lib/api';
import type { User } from '@/lib/types';

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

      if (data.user.role === 'ADMIN') {
        router.replace('/');
      } else if (data.user.role === 'PROVIDER') {
        router.replace('/provider');
      } else {
        router.replace('/explore');
      }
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

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-12">
      {/* 20% Secondary Navy Editorial Anchor Panel */}
      <div className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:col-span-5 lg:flex">
        <BrandLogo size="lg" inverted showSubtitle subtitle="On-Demand Home Services" />

        <div className="max-w-sm space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
            End-to-End Platform
          </span>
          <h2 className="text-3xl font-bold tracking-tight leading-tight">
            One platform for customers, vetted pros, and operations.
          </h2>
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
              Book home services with real-time slot conflict guards
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
              Accept, track, complete jobs & submit 1–5 star feedback
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
              Manage catalog, provider approvals & dispatch from Admin
            </li>
          </ul>
        </div>

        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300 hover:text-teal-200"
        >
          <Compass className="h-4 w-4" />
          Browse public service catalog →
        </Link>
      </div>

      {/* 70% Porcelain Glassmorphic Form Area */}
      <div className="flex min-h-screen items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="material-card animate-fade-up w-full max-w-md rounded-2xl p-8">
          <div className="mb-6 lg:hidden">
            <BrandLogo size="md" showSubtitle subtitle="Home Services Platform" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in as a Customer, Service Provider, or Administrator.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-hidden transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-hidden transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('CUSTOMER')}
                className="btn-press rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700"
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('PROVIDER')}
                className="btn-press rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700"
              >
                Provider
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ADMIN')}
                className="btn-press rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <span className="text-slate-500">New to ServeFlow?</span>
            <Link href="/signup" className="font-semibold text-teal-700 hover:text-teal-800">
              Create an account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
