'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

export default function PrivacyPage() {
  return (
    <PortalShell>
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E6BA8] hover:text-[#0B3B36]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <span className="rounded-full border border-[#A7D7CE] bg-[#E6F4F1] px-3 py-1 text-[11px] font-semibold text-[#0B3B36]">
            Effective Dec 2026
          </span>
        </div>

        <div className="material-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#DCE3EC] pb-5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3B36] text-[#F8FAFC]">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Privacy Policy
              </h1>
              <p className="text-xs text-[#526071]">
                How ServeFlow protects your account and booking data
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#334155]">
            <section>
              <h2 className="text-base font-bold text-[#0F172A]">1. Information We Collect</h2>
              <p className="mt-1.5">
                We collect your name, email address, optional phone number, service addresses, and
                booking history solely to coordinate scheduled home services and verify accounts.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#0F172A]">2. How Data Is Shared</h2>
              <p className="mt-1.5">
                Your service address and contact details are shared with your assigned Provider only
                after a booking is accepted so they can fulfill the scheduled visit.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#0F172A]">3. Security &amp; Retention</h2>
              <p className="mt-1.5">
                Passwords are stored using industry-standard cryptographic hashing, and API
                sessions are authenticated with signed tokens. You may update your profile details
                at any time from your Profile page.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-[#EEF2F6] p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#334155]">
              <ShieldCheck className="h-4 w-4 text-[#0B3B36]" />
              ServeFlow never sells personal customer or provider data.
            </span>
            <Link href="/terms" className="font-semibold text-[#0E6BA8] hover:text-[#0B3B36]">
              Read Terms of Service →
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
