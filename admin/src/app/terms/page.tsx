'use client';

import Link from 'next/link';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { TRADE_SPECS_BY_KEY, TRADE_SPECS_ORDER } from '@/lib/tradeSpecs';

const CLAUSE_LINKS = [
  { href: '#scope', label: '1. Scope' },
  { href: '#windows', label: '2. Windows & Cancel' },
  { href: '#vetting', label: '3. Pro Vetting' },
  { href: '#pricing', label: '4. Pricing & Reviews' },
  { href: '#warranty', label: '5. Warranty Matrix' },
  { href: '#security', label: '6. Security & Conduct' },
];

export default function TermsPage() {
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
            Effective Dec 2026
          </span>
        </div>

        <div className="material-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#DBD6D0] pb-5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#2A1228] text-[#F5BE3B]">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#171317]">
                Terms of Service &amp; Workmanship Standards
              </h1>
              <p className="text-xs text-[#625A62]">
                Mender On-Demand Home Services Marketplace Governance
              </p>
            </div>
          </div>

          {/* Jump-Anchor Bar */}
          <div className="mt-4 flex flex-wrap gap-1.5 border-b border-[#DBD6D0] pb-4">
            {CLAUSE_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg border border-[#CDB8CB] bg-[#F4EDF3] px-2.5 py-1 text-[11px] font-semibold text-[#2A1228] transition hover:bg-[#2A1228] hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="mt-6 space-y-6 text-xs leading-relaxed text-[#473F47]">
            <section id="scope">
              <h2 className="text-base font-bold text-[#171317]">
                1. Marketplace Scope &amp; Independent Specialists
              </h2>
              <p className="mt-1.5">
                Mender connects homeowners and renters (&ldquo;Customers&rdquo;) with vetted
                independent home service specialists (&ldquo;Providers&rdquo;) across Home
                Cleaning, Plumbing, Electrician, AC Repair, and Carpentry workflows.
              </p>
            </section>

            <section id="windows">
              <h2 className="text-base font-bold text-[#171317]">
                2. 2-Hour Guarded Arrival Windows &amp; Free Cancellation
              </h2>
              <p className="mt-1.5">
                Bookings lock into 2-hour windows between 09:00 and 20:00 with real-time server
                overlap checks for both customers and providers. Pending bookings can be cancelled
                free of charge from My Bookings before work begins.
              </p>
            </section>

            <section id="vetting">
              <h2 className="text-base font-bold text-[#171317]">
                3. Six-Tier Provider Verification &amp; Admin Registry Gating
              </h2>
              <p className="mt-1.5">
                Providers undergo KYC identity review, tooling audits, and explicit Admin approval
                prior to dispatch. Accounts in <code className="font-mono-num">PENDING</code> or{' '}
                <code className="font-mono-num">SUSPENDED</code> status are blocked at the API
                layer from viewing or accepting active jobs.
              </p>
            </section>

            <section id="pricing">
              <h2 className="text-base font-bold text-[#171317]">
                4. Upfront Base Pricing, Parts Consent &amp; Verified Reviews
              </h2>
              <p className="mt-1.5">
                Quoted base labor rates lock at booking confirmation. Additional consumable parts or
                non-standard hardware require explicit homeowner consent before installation. Only
                completed bookings qualify for 1–5 star ratings and public reviews.
              </p>
            </section>

            <section id="warranty">
              <h2 className="text-base font-bold text-[#171317]">
                5. Trade Workmanship Warranty (7–60 Days)
              </h2>
              <p className="mt-1.5">
                Workmanship guarantees vary by trade category as summarized below and exclude
                pre-existing concealed wall infrastructure failures or external utility surges:
              </p>
              <div className="mt-3 overflow-x-auto rounded-xl border border-[#DBD6D0]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[10px] font-semibold uppercase tracking-wider text-[#473F47]">
                    <tr>
                      <th className="px-4 py-2">Trade</th>
                      <th className="px-4 py-2">Window</th>
                      <th className="px-4 py-2">Guarantee</th>
                      <th className="px-4 py-2">Coverage Boundary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DBD6D0] bg-white">
                    {TRADE_SPECS_ORDER.map((tradeKey) => {
                      const spec = TRADE_SPECS_BY_KEY[tradeKey];
                      return (
                        <tr key={tradeKey}>
                          <td className="px-4 py-2.5 font-bold text-[#171317]">{spec.key}</td>
                          <td className="px-4 py-2.5 font-mono-num font-semibold text-[#0F5C48]">
                            {spec.warrantyDays} Days
                          </td>
                          <td className="px-4 py-2.5 text-[#2A1228]">{spec.warrantyLabel}</td>
                          <td className="px-4 py-2.5 text-[11px] text-[#473F47]">
                            {spec.warrantyCoverage}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="security">
              <h2 className="text-base font-bold text-[#171317]">
                6. Account Security, Session Hygiene &amp; Acceptable Use
              </h2>
              <p className="mt-1.5">
                Users must not scrape catalog listings, hoard overlapping time slots in bad faith,
                or bypass <code className="font-mono-num">mender_session</code> /{' '}
                <code className="font-mono-num">mender_csrf</code> protections. Inspect your live
                encrypted session status in <Link href="/profile#security" className="font-semibold text-[#1834D9] underline">Profile Security</Link> or read the{' '}
                <Link href="/privacy#cookies" className="font-semibold text-[#1834D9] underline">Cookie &amp; Encryption Policy</Link>.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#EFECE9] p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#473F47]">
              <ShieldCheck className="h-4 w-4 text-[#2A1228]" />
              Questions? Contact operations at support@mender.local
            </span>
            <Link href="/privacy#cookies" className="font-semibold text-[#1834D9] hover:text-[#2A1228]">
              Read Cookie &amp; Privacy Policy →
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
