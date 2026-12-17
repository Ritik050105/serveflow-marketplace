'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User as UserIcon,
  Wrench,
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

export default function SignupPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [role, setRole] = useState<'CUSTOMER' | 'PROVIDER'>('CUSTOMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const requestedRole =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('role')
        : null;
    if (requestedRole === 'PROVIDER') {
      setRole('PROVIDER');
    }

    const token = getStoredToken();
    const user = getStoredUser<User>();
    if (token && user) {
      router.replace(routeForRole(user.role));
      return;
    }
    setCheckingSession(false);
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
          role,
          specialty: role === 'PROVIDER' && specialty.trim() ? specialty.trim() : undefined,
        }),
      });

      setAuthSession(data.token, data.user);
      window.dispatchEvent(new Event('Mender-auth-changed'));
      router.replace(routeForRole(data.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#173328] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left 20% Deep Forest Emerald Editorial Panel */}
      <div className="hidden flex-col justify-between bg-[#173328] p-10 text-[#F8FAFC] lg:col-span-5 lg:flex">
        <div>
          <Link href="/">
            <BrandLogo size="md" tone="dark" showSubtitle subtitle="On-Demand Home Services" />
          </Link>
        </div>

        <div className="my-8 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-[#2A5242] bg-[#10241C] shadow-lg">
            <img
              src="/images/hero-home.jpg"
              alt="Mender verified home service specialist"
              className="h-48 w-full object-cover"
            />
            <div className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5780C]">
                Trusted Local Marketplace
              </p>
              <h2 className="mt-1 text-xl font-bold leading-snug text-[#F8FAFC]">
                Join thousands of homeowners &amp; vetted service pros.
              </h2>
            </div>
          </div>

          <ul className="space-y-3 text-sm text-[#C8D6CE]">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C23B1D]" />
              <span>Book vetted pros in seconds with 2-hour arrival windows</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C23B1D]" />
              <span>Transparent upfront pricing &amp; live job status tracking</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C23B1D]" />
              <span>Providers keep full schedule control with conflict-free slots</span>
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between border-t border-[#2A5242] pt-4 text-xs text-[#C8D6CE]">
          <span>© {new Date().getFullYear()} Mender</span>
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

      {/* Right Signup Form Panel */}
      <div className="bg-dot-grid flex items-center justify-center px-4 py-10 lg:col-span-7">
        <div className="material-card animate-fade-up w-full max-w-md rounded-2xl p-8">
          <div className="mb-5 lg:hidden">
            <Link href="/">
              <BrandLogo size="md" showSubtitle subtitle="Create your account" />
            </Link>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-[#1C1A17]">Join Mender</h1>
          <p className="mt-1 text-xs text-[#665F56]">
            Book trusted home services or register as a verified service pro.
          </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3C2C9] bg-[#FDECEF] px-3.5 py-2.5 text-xs font-medium text-[#A61C2B]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1C1A17]">
              I want to join as
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('CUSTOMER')}
                className={`btn-press flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold ${
                  role === 'CUSTOMER'
                    ? 'border-[#173328] bg-[#173328] text-[#FAF8F4]'
                    : 'border-[#DDD6CA] bg-[#FAF8F4] text-[#4A453E] hover:bg-[#E6E0D5] hover:text-[#1C1A17]'
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                Customer
              </button>
              <button
                type="button"
                onClick={() => setRole('PROVIDER')}
                className={`btn-press flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold ${
                  role === 'PROVIDER'
                    ? 'border-[#173328] bg-[#173328] text-[#FAF8F4]'
                    : 'border-[#DDD6CA] bg-[#FAF8F4] text-[#4A453E] hover:bg-[#E6E0D5] hover:text-[#1C1A17]'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Service Provider
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1A17]">Full name</label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1A17]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1A17]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-10 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1.5 rounded-md p-1 text-[#665F56] transition hover:bg-[#E6E0D5] hover:text-[#1C1A17]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1A17]">
              Phone (optional)
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1-555-0199"
                className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
              />
            </div>
          </div>

          {role === 'PROVIDER' && (
            <div className="animate-fade-up">
              <label className="mb-1 block text-xs font-semibold text-[#1C1A17]">
                Primary Trade / Specialty
              </label>
              <div className="relative">
                <Wrench className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#665F56]" />
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g., Plumbing & AC Repair"
                  className="w-full rounded-xl border border-[#857D71] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1A17] outline-hidden placeholder:text-[#665F56] focus:border-[#173328]"
                />
              </div>
              <p className="mt-1.5 rounded-lg border border-[#E8D3A1] bg-[#FBF3E0] px-2.5 py-1 text-[11px] font-medium text-[#8C5A08]">
                New provider accounts require Admin approval before accepting jobs.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#C23B1D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610] disabled:cursor-not-allowed disabled:border-[#DDD6CA] disabled:bg-[#F1EDE5] disabled:text-[#665F56]"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Creating account...' : 'Create Account'}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
          <p className="text-center text-[11px] text-[#665F56]">
            By creating an account, you agree to our{' '}
            <Link href="/terms" className="font-semibold text-[#1E4D3B] underline hover:text-[#173328]">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="font-semibold text-[#1E4D3B] underline hover:text-[#173328]">
              Privacy Policy
            </Link>
            .
          </p>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[#DDD6CA] pt-4 text-xs">
          <span className="text-[#665F56]">Already have an account?</span>
          <Link href="/login" className="font-semibold text-[#1E4D3B] hover:text-[#173328]">
            Sign in →
          </Link>
        </div>
      </div>
    </div>
    </div>
  );
}
