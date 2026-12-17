'use client';

import Link from 'next/link';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

export default function TermsPage() {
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
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Terms of Service
              </h1>
              <p className="text-xs text-[#526071]">
                ServeFlow On-Demand Home Services Marketplace
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#334155]">
            <section>
              <h2 className="text-base font-bold text-[#0F172A]">1. Marketplace Scope</h2>
              <p className="mt-1.5">
                ServeFlow connects homeowners and renters (&ldquo;Customers&rdquo;) with vetted
                independent home service professionals (&ldquo;Providers&rdquo;) for scheduled
                cleaning, plumbing, electrical, AC maintenance, and carpentry services.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#0F172A]">
                2. Bookings, Arrival Windows &amp; Cancellations
              </h2>
              <p className="mt-1.5">
                All bookings are scheduled within 2-hour arrival windows protected by real-time slot
                conflict guards. Customers may cancel pending or accepted bookings prior to job
                commencement directly from My Bookings.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#0F172A]">
                3. Provider Verification &amp; Conduct
              </h2>
              <p className="mt-1.5">
                Providers must undergo Admin review and maintain an active Approved status before
                accepting jobs. Providers agree to honor quoted base rates and complete jobs
                safely and professionally.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#0F172A]">4. Pricing &amp; Reviews</h2>
              <p className="mt-1.5">
                Base rates are displayed upfront prior to booking confirmation. Following job
                completion, Customers may submit a verified 1–5 star rating and written review.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-[#EEF2F6] p-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#334155]">
              <ShieldCheck className="h-4 w-4 text-[#0B3B36]" />
              Questions? Contact operations at support@serveflow.local
            </span>
            <Link href="/privacy" className="font-semibold text-[#0E6BA8] hover:text-[#0B3B36]">
              Read Privacy Policy →
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
