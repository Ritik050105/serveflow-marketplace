'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { apiRequest, ApiError } from '@/lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; resetCode?: string }>(
        '/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        },
      );
      if (res.resetCode) {
        setIssuedCode(res.resetCode);
        setCode(res.resetCode);
      }
      setSuccess(res.message);
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to request reset code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      setSuccess(res.message);
      window.setTimeout(() => router.push('/login'), 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-dot-grid flex min-h-screen items-center justify-center px-4 py-10">
      <div className="material-card animate-fade-up w-full max-w-md rounded-2xl p-7 sm:p-8">
        <div className="mb-5">
          <Link href="/">
            <BrandLogo size="md" showSubtitle subtitle="Account Recovery" />
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#171317]">
          {step === 'request' ? 'Forgot password?' : 'Set a new password'}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#473F47]">
          {step === 'request'
            ? 'Enter your registered email to receive a 6-digit verification code.'
            : 'Enter the 6-digit verification code and choose a strong new password.'}
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F5C2CD] bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-medium text-[#C2183A]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B5DBD0] bg-[#E9F5F1] px-3.5 py-2.5 text-xs font-medium text-[#0F5C48]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {issuedCode && step === 'reset' && (
          <div className="mt-3 rounded-xl border border-[#BFCBFF] bg-[#ECEFFF] px-3.5 py-2.5 text-xs text-[#1834D9]">
            Verification Code:{' '}
            <span className="font-mono-num font-bold tracking-widest">{issuedCode}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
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
                  className="w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-9 pr-3 text-sm text-[#171317] outline-hidden focus:border-[#2A1228]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1834D9] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Sending code...' : 'Send Reset Code'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171317]">
                6-Digit Verification Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#625A62]" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                  className="font-mono-num w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-9 pr-3 text-sm tracking-widest text-[#171317] outline-hidden focus:border-[#2A1228]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171317]">
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#625A62]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-9 pr-3 text-sm text-[#171317] outline-hidden focus:border-[#2A1228]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1834D9] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[#DBD6D0] pt-4 text-xs">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-semibold text-[#1834D9] hover:text-[#2A1228]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign in
          </Link>
          {step === 'reset' && (
            <button
              type="button"
              onClick={() => setStep('request')}
              className="font-semibold text-[#473F47] hover:text-[#171317]"
            >
              Change email
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
