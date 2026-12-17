'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail } from 'lucide-react';
import { BrandMark } from '@/components/AdminShell';
import { apiRequest, ApiError, setAuthSession } from '@/lib/api';
import type { User } from '@/lib/types';

export default function AdminLoginPage() {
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

      if (data.user.role !== 'ADMIN') {
        setError('Only administrator accounts can access the operations console.');
        setLoading(false);
        return;
      }

      setAuthSession(data.token, data.user);
      router.replace('/');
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

  function fillDemoAdmin() {
    setEmail('admin@demo.com');
    setPassword('Password123!');
    setError('');
  }

  return (
    <div className="min-h-screen bg-[#f7f7f5] lg:grid lg:grid-cols-12">
      {/* Left editorial panel */}
      <div className="hidden flex-col justify-between border-r border-stone-200 bg-white p-12 lg:col-span-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="text-base font-semibold tracking-tight text-zinc-900">
            ServeFlow
          </span>
        </div>

        <div className="max-w-sm space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-zinc-600">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            Operations Console
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-zinc-900 leading-tight">
            Manage services, dispatch pros, and resolve slot conflicts.
          </h2>
          <ul className="space-y-3 text-sm text-zinc-600">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
              Approve or suspend field service providers
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
              Adjust catalog pricing and active availability
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
              Reassign overlapping bookings with conflict guard
            </li>
          </ul>
        </div>

        <p className="text-xs text-zinc-400">
          ServeFlow Home Services · Internal Admin Portal
        </p>
      </div>

      {/* Right login form */}
      <div className="flex min-h-screen items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              ServeFlow Operations
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Sign in to console
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Enter your administrator credentials to continue.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@demo.com"
                  className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-hidden transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-hidden transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Continue'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-xs">
            <span className="text-zinc-500">Demo account</span>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="font-medium text-teal-700 hover:text-teal-800 hover:underline"
            >
              Fill admin@demo.com
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
