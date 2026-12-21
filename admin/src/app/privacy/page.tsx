'use client';

import Link from 'next/link';
import { ArrowLeft, Cookie, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

const COOKIE_INVENTORY = [
  {
    name: 'mender_session',
    category: 'Strictly Necessary',
    flags: 'HttpOnly; SameSite=Lax; Path=/; Secure (prod)',
    retention: '7 days (or sign out)',
    purpose:
      'Stores an AES-256-GCM encrypted & HKDF-derived authenticated envelope holding the signed session token—inaccessible to JavaScript.',
  },
  {
    name: 'mender_csrf',
    category: 'Strictly Necessary',
    flags: 'SameSite=Lax; Path=/; Secure (prod)',
    retention: '7 days (or sign out)',
    purpose:
      'Double-submit CSPRNG token matched via constant-time timingSafeEqual against X-CSRF-Token on all cookie-authenticated mutations.',
  },
  {
    name: 'mender_cookie_consent',
    category: 'Strictly Necessary',
    flags: 'SameSite=Lax; Path=/',
    retention: '180 days',
    purpose: 'Records your essential, functional, and diagnostic cookie consent choices.',
  },
  {
    name: 'mender_ui_prefs',
    category: 'Functional',
    flags: 'SameSite=Lax; Path=/',
    retention: '90 days',
    purpose: 'Stores reduced-motion preference and lightweight 3D rendering mode across visits.',
  },
];

export default function PrivacyPage() {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <span className="rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-1 text-[11px] font-semibold text-[#2A1228]">
            Effective Dec 2026 · Security Hardened
          </span>
        </div>

        <div className="material-card rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DBD6D0] pb-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#2A1228] text-[#F5BE3B]">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#171317]">
                  Privacy, Cookies &amp; Encryption Policy
                </h1>
                <p className="text-xs text-[#625A62]">
                  How Mender protects session credentials, homeowner addresses, and browser storage
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('mender-open-cookie-prefs'))}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#2A1228] bg-[#F9F8F6] px-3.5 py-2 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
            >
              <Cookie className="h-3.5 w-3.5 text-[#2244FF]" />
              Manage Cookie Settings
            </button>
          </div>

          <div className="spec-grid mt-6 grid-cols-1 sm:grid-cols-3">
            <div className="bg-white px-3.5 py-2.5">
              <p className="spec-label">Payload &amp; Session Cipher</p>
              <p className="spec-value font-mono-num text-[#2A1228]">AES-256-GCM (HKDF-SHA256)</p>
            </div>
            <div className="bg-white px-3.5 py-2.5">
              <p className="spec-label">Cookie Transport</p>
              <p className="spec-value font-mono-num">HttpOnly · SameSite=Lax</p>
            </div>
            <div className="bg-white px-3.5 py-2.5">
              <p className="spec-label">CSRF &amp; Brute-Force Guard</p>
              <p className="spec-value font-mono-num">timingSafeEqual + 429 Limiter</p>
            </div>
          </div>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-[#473F47]">
            <section>
              <h2 className="text-base font-bold text-[#171317]">1. Information We Collect</h2>
              <p className="mt-1.5 text-xs leading-relaxed">
                We collect your name, email address, optional phone number, service addresses, and
                booking history solely to coordinate scheduled home services, enforce 2-hour slot
                conflict prevention, and verify accounts.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#171317]">
                2. Address &amp; Contact Minimization
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed">
                Unassigned booking requests visible in the provider pool mask customer email
                addresses and phone numbers (`Hidden until accepted`). Direct contact details are
                shared only after an <strong className="text-[#171317]">Approved</strong> specialist
                accepts your visit.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#171317]">
                3. Cryptographic Protection &amp; Password Hardening
              </h2>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#2A1228]">
                    <KeyRound className="h-3.5 w-3.5 text-[#2244FF]" />
                    AES-256-GCM Sealing
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#473F47]">
                    Session cookies and sensitive envelopes use HKDF-SHA256 derived 256-bit keys,
                    unique 96-bit random IVs, and authenticated GCM tags with strict AAD checks.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#2A1228]">
                    <Lock className="h-3.5 w-3.5 text-[#2244FF]" />
                    HttpOnly Isolation
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#473F47]">
                    Web authentication avoids persisting raw bearer tokens in browser localStorage.
                    <code className="font-mono-num"> mender_session</code> cannot be read by scripts.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#2A1228]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#2244FF]" />
                    scrypt &amp; Attack Defense
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#473F47]">
                    Passwords hash via <code className="font-mono-num">scrypt</code> (N=16384),
                    endpoints enforce 100 KB payload limits, strict CSP headers, and 429 rate
                    limiting.
                  </p>
                </div>
              </div>
            </section>

            <section id="cookies">
              <h2 className="text-base font-bold text-[#171317]">
                4. Required Cookie Inventory
              </h2>
              <p className="mt-1 text-xs text-[#625A62]">
                Mender deploys strictly necessary security cookies and optional UI preference
                cookies—never third-party advertising trackers.
              </p>
              <div className="mt-3 overflow-x-auto rounded-xl border border-[#DBD6D0]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[10px] font-semibold uppercase tracking-wider text-[#473F47]">
                    <tr>
                      <th className="px-4 py-2.5">Cookie Name</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Security Flags</th>
                      <th className="px-4 py-2.5">Retention</th>
                      <th className="px-4 py-2.5">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DBD6D0] bg-white">
                    {COOKIE_INVENTORY.map((c) => (
                      <tr key={c.name} className="align-top">
                        <td className="px-4 py-3 font-mono-num font-bold text-[#2A1228]">
                          {c.name}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ₹${
                              c.category === 'Strictly Necessary'
                                ? 'bg-[#E9F5F1] text-[#0F5C48]'
                                : 'bg-[#ECEFFF] text-[#1834D9]'
                            }`}
                          >
                            {c.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-[11px] text-[#473F47]">
                          {c.flags}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono-num text-[11px] text-[#625A62]">
                          {c.retention}
                        </td>
                        <td className="px-4 py-3 text-[11px] leading-relaxed text-[#473F47]">
                          {c.purpose}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#EFECE9] p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#473F47]">
              <ShieldCheck className="h-4 w-4 text-[#2A1228]" />
              Mender never sells personal customer or specialist data.
            </span>
            <Link href="/terms" className="font-semibold text-[#1834D9] hover:text-[#2A1228]">
              Read Terms &amp; Warranties →
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
