import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Multi-Step Pro Vetting',
    desc: 'Every specialist clears government ID verification, trade skill checks, and Admin approval before accepting their first job.',
  },
  {
    icon: Clock,
    title: 'Guaranteed SLA Windows',
    desc: 'Choose Standard (24h), Urgent (6h), or Emergency (2h) resolution targets—tracked live with real-time countdown timers.',
  },
  {
    icon: Award,
    title: 'Upfront Rates & Warranty',
    desc: 'Base rates are published before you book, with 30–90 day workmanship coverage on completed jobs and zero hidden dispatch fees.',
  },
  {
    icon: Lock,
    title: 'Encrypted & Private',
    desc: 'Sessions use HttpOnly AES-256-GCM encrypted cookies, CSRF rotation, and strict role-based contact visibility.',
  },
];

const VETTING_STEPS = [
  { step: '01', title: 'Identity & Background Check', detail: 'Verified ID, contact phone, and residential proof before onboarding.' },
  { step: '02', title: 'Trade Qualification Audit', detail: 'Specialty verification across Cleaning, Plumbing, Electrical, AC, and Carpentry.' },
  { step: '03', title: 'Admin Approval Gate', detail: 'New provider accounts stay PENDING until reviewed and approved by Operations.' },
  { step: '04', title: 'Live Rating Accountability', detail: 'Every completed booking supports verified 1–5 star feedback tied directly to real jobs.' },
];

export default function AboutPage() {
  return (
    <PortalShell>
      <div className="space-y-8 pb-10">
        <section className="bento-card rounded-3xl p-7 sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2A1228]">
            <Sparkles className="h-3.5 w-3.5 text-[#2244FF]" />
            About Mender
          </span>
          <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-[#171317] sm:text-4xl">
            Home maintenance, engineered for trust &amp; reliability.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#473F47] sm:text-base">
            Mender connects homeowners with vetted local professionals through transparent upfront
            pricing, conflict-guarded 2-hour arrival windows, direct contact coordination, and
            live SLA ticket tracking from request to verified feedback.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="tactile-well rounded-2xl p-4">
              <p className="font-editorial text-2xl font-bold text-[#171317]">5 Trades</p>
              <p className="mt-1 text-xs text-[#625A62]">Cleaning, Plumbing, Electrical, AC &amp; Carpentry</p>
            </div>
            <div className="tactile-well rounded-2xl p-4">
              <p className="font-editorial text-2xl font-bold text-[#2244FF]">2h / 6h / 24h</p>
              <p className="mt-1 text-xs text-[#625A62]">Selectable ticket SLA resolution windows</p>
            </div>
            <div className="tactile-well rounded-2xl p-4">
              <p className="font-editorial text-2xl font-bold text-[#171317]">100%</p>
              <p className="mt-1 text-xs text-[#625A62]">Admin-reviewed specialists before dispatch</p>
            </div>
            <div className="tactile-well rounded-2xl p-4">
              <p className="font-editorial text-2xl font-bold text-[#0F5C48]">AES-256</p>
              <p className="mt-1 text-xs text-[#625A62]">Encrypted session cookies &amp; CSRF guard</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {PILLARS.map((item) => (
            <div key={item.title} className="bento-card card-spotlight rounded-2xl p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228]">
                <item.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-base font-bold text-[#171317]">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#473F47]">{item.desc}</p>
            </div>
          ))}
        </section>

        <section className="bento-card rounded-3xl p-7 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2244FF]">
                Quality Standards
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#171317]">
                How we verify every Mender specialist
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B5DBD0] bg-[#E9F5F1] px-3 py-1 text-xs font-semibold text-[#0F5C48]">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified Standard
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VETTING_STEPS.map((st) => (
              <div key={st.step} className="rounded-2xl border border-[#DBD6D0] bg-[#F9F8F6] p-4">
                <p className="font-mono-num text-xs font-bold text-[#2244FF]">{st.step}</p>
                <p className="mt-1.5 text-sm font-bold text-[#171317]">{st.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#625A62]">{st.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bento-card flex flex-col items-start justify-between gap-4 rounded-3xl p-7 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2A1228]">
              <MapPin className="h-3.5 w-3.5 text-[#2244FF]" />
              Serving Willowbrook District, Harborview Quarter, Cedarcrest Park, Northbridge Commons &amp; Meadowlark Row
            </p>
            <p className="text-sm font-bold text-[#171317]">
              Ready to book a vetted specialist or join our pro network?
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/explore"
              className="btn-press btn-sheen inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
            >
              Explore Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/signup"
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#CDB8CB] bg-white px-4 py-2.5 text-xs font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
            >
              <Users className="h-3.5 w-3.5" />
              Join as Provider
            </Link>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
