'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeDollarSign,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  FileCheck2,
  LayoutGrid,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { CountUpNumber } from '@/components/CountUpNumber';
import { LazyHomeEcosystem3D } from '@/components/LazyHomeEcosystem3D';
import { PortalShell } from '@/components/PortalShell';
import { ScrollReveal } from '@/components/ScrollReveal';
import { ServiceFlowMotion } from '@/components/ServiceFlowMotion';
import { ServiceImageMotionReel } from '@/components/ServiceImageMotionReel';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { apiRequest, getStoredToken, getStoredUser } from '@/lib/api';
import { getServiceImage } from '@/lib/serviceImages';
import { TRADE_SPECS_BY_KEY, TRADE_SPECS_ORDER } from '@/lib/tradeSpecs';
import type { ServiceItem, User } from '@/lib/types';

const CORE_TRADES = [
  {
    num: '01',
    name: 'Home Cleaning',
    tag: 'Deep & Upholstery Care',
    img: '/images/cat-cleaning.jpg',
  },
  {
    num: '02',
    name: 'Plumbing',
    tag: 'Leaks, Drains & Fixtures',
    img: '/images/cat-plumbing.jpg',
  },
  {
    num: '03',
    name: 'Electrician',
    tag: 'Wiring, Fans & Panels',
    img: '/images/cat-electrical.jpg',
  },
  {
    num: '04',
    name: 'AC Repair',
    tag: 'Foam-Jet & Gas Service',
    img: '/images/cat-ac.jpg',
  },
  {
    num: '05',
    name: 'Carpentry',
    tag: 'Doors, Cabinets & Joinery',
    img: '/images/cat-carpentry.jpg',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose a Verified Service',
    description:
      'Compare upfront base rates, job duration, and verified customer ratings before you schedule.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Lock Your Arrival Window',
    description:
      'Select a convenient date and 2-hour arrival window protected by automated overlap prevention.',
    icon: CalendarCheck,
  },
  {
    step: '03',
    title: 'Track & Rate Completion',
    description:
      'Follow your vetted mender from dispatch through completion, then leave a 1–5 star review.',
    icon: ShieldCheck,
  },
];

const PROTECTION_TIERS = [
  {
    tier: 'TIER 01',
    title: 'Government KYC & Identity Check',
    description:
      'Every applicant submits government ID and verifiable residential credentials before profile activation.',
    tag: 'Verified at Onboarding',
    icon: FileCheck2,
  },
  {
    tier: 'TIER 02',
    title: 'Trade Skill & Tooling Audit',
    description:
      'Category-specific diagnostic and tooling check covering HEPA extractors, pressure gauges, and meters.',
    tag: 'Trade Certified',
    icon: Award,
  },
  {
    tier: 'TIER 03',
    title: 'Explicit Admin Registry Gating',
    description:
      'Only APPROVED specialists receive dispatch queues; PENDING and SUSPENDED accounts stay locked at the API.',
    tag: 'Enforced Server-Side',
    icon: ShieldCheck,
  },
  {
    tier: 'TIER 04',
    title: '2-Hour Conflict-Guarded Slots',
    description:
      'Automated overlap prevention across five daily windows (09:00–20:00) blocks colliding reservations.',
    tag: 'Zero Double-Booking',
    icon: CalendarCheck,
  },
  {
    tier: 'TIER 05',
    title: 'Locked Upfront Base Pricing',
    description:
      'Quoted base labor locks at checkout; optional hardware replacements require explicit customer sign-off.',
    tag: 'Price Protected',
    icon: BadgeDollarSign,
  },
  {
    tier: 'TIER 06',
    title: '7–60 Day Workmanship Warranty',
    description:
      'Trade-specific service warranties paired with verified 1–5 star reviews tied strictly to completed bookings.',
    tag: 'Backed by SLA',
    icon: Lock,
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are displayed base prices final, and how are spare parts handled?',
    a: 'All listed prices cover inspection, standard labor, and arrival within your 2-hour slot. If a job needs a replacement valve, capacitor, hinge, or refrigerant top-up, your specialist provides an itemized estimate before proceeding.',
  },
  {
    q: 'How do 2-hour arrival windows and overlap conflict guards work?',
    a: 'When you pick a window (between 09:00 and 20:00), Mender locks that slot on the backend so neither you nor your assigned specialist can accept an overlapping booking in the same 2-hour block.',
  },
  {
    q: 'What checks do Mender professionals pass before entering my home?',
    a: 'Every specialist passes 6 verification layers including government ID check, trade tool readiness, and explicit Admin approval. Unapproved or suspended accounts are blocked from accessing dispatch feeds.',
  },
  {
    q: 'What does the 7-to-60 day trade workmanship warranty cover?',
    a: 'Home Cleaning carries a 7-day re-clean guarantee, Plumbing and Carpentry carry 30-day seal and alignment warranties, Electrical carries 45 days on terminations, and AC Repair carries a 60-day cooling and flare-seal warranty.',
  },
  {
    q: 'Can I cancel or reschedule a booking without hidden fees?',
    a: 'Yes. Pending or accepted bookings can be cancelled free of charge from My Bookings before work starts. Once a specialist starts on site, active completion tracking applies.',
  },
  {
    q: 'How are my address, phone number, and browser session protected?',
    a: 'Web sessions are sealed inside HttpOnly AES-256-GCM encrypted cookies protected by timing-safe CSRF verification. Customer email and phone details on unassigned requests remain hidden until an Approved specialist accepts the job.',
  },
];

export default function MenderLandingPage() {
  const [featured, setFeatured] = useState<ServiceItem[]>([]);
  const [totalServices, setTotalServices] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [expandAllFaqs, setExpandAllFaqs] = useState(false);

  useEffect(() => {
    function syncUser() {
      const token = getStoredToken();
      const storedUser = getStoredUser<User>();
      setCurrentUser(token && storedUser ? storedUser : null);
    }

    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('focus', syncUser);
    window.addEventListener('serveflow-auth-changed', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('focus', syncUser);
      window.removeEventListener('serveflow-auth-changed', syncUser);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const res = await apiRequest<{ services: ServiceItem[] }>('/services?sort=featured');
        if (active) {
          setTotalServices(res.services.length);
          setFeatured(res.services.slice(0, 5));
        }
      } catch {
        if (active) {
          setFeatured([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const cardActionMeta =
    currentUser?.role === 'ADMIN'
      ? { href: '/services', label: 'Manage Service' }
      : currentUser?.role === 'PROVIDER'
        ? { href: '/provider', label: 'Open Workbench' }
        : currentUser?.role === 'CUSTOMER'
          ? { href: '/explore', label: 'Book now' }
          : { href: '/explore', label: 'Explore & Book' };

  const catalogHeaderCta =
    currentUser?.role === 'ADMIN'
      ? { href: '/services', label: 'Manage service catalog' }
      : currentUser?.role === 'PROVIDER'
        ? { href: '/provider', label: 'Go to Provider Workbench' }
        : { href: '/explore', label: 'Browse full catalog' };

  return (
    <PortalShell backgroundVariant="hero">
      <div className="space-y-12 pb-10">
        {/* Editorial Studio Hero: Warm Gesso Canvas, Balanced 7:5 Grid & Crisp Folio Frame */}
        <section className="animate-fade-up rounded-2xl border border-[#DBD6D0] bg-white p-6 sm:p-10 lg:p-12">
          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left 7 Cols: Editorial Eyebrow, Optical Serif Headline & Assurance Ledger */}
            <div className="flex flex-col justify-between gap-7 lg:col-span-7">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2A1228]">
                    <span className="h-px w-5 bg-[#2244FF]" />
                    Verified Home Repair &amp; Upkeep
                  </span>

                  {currentUser?.role === 'CUSTOMER' && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-0.5 text-[11px] font-semibold text-[#2A1228]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1834D9]" />
                      Welcome back, {currentUser.name}
                    </span>
                  )}

                  {currentUser?.role === 'PROVIDER' && (
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-[11px] font-semibold ₹${
                        currentUser.providerStatus === 'APPROVED'
                          ? 'border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228]'
                          : currentUser.providerStatus === 'SUSPENDED'
                            ? 'border-[#F5C2CD] bg-[#FFF0F3] text-[#C2183A]'
                            : 'border-[#EAD09C] bg-[#FEF6E6] text-[#854D0E]'
                      }`}
                    >
                      {currentUser.name} ·{' '}
                      {currentUser.providerStatus === 'APPROVED'
                        ? 'Verified Mender'
                        : currentUser.providerStatus === 'SUSPENDED'
                          ? 'Account Suspended'
                          : 'Pending Approval'}
                    </span>
                  )}

                  {currentUser?.role === 'ADMIN' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DBD6D0] bg-[#EFECE9] px-3 py-0.5 text-[11px] font-semibold text-[#171317]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2A1228]" />
                      {currentUser.name} · Operations
                    </span>
                  )}
                </div>

                <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-[#171317] sm:text-5xl">
                  Booked &amp; mended,{' '}
                  <span className="text-[#2244FF]">right on schedule.</span>
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-[#473F47] sm:text-base">
                  Hire vetted specialists for home cleaning, plumbing, electrical, AC servicing, and
                  carpentry—with upfront fixed rates, conflict-guarded arrival windows, and live
                  progress tracking.
                </p>

                {/* Role-Responsive Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {!currentUser && (
                    <>
                      <Link
                        href="/explore"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1834D9] active:bg-[#1228B3]"
                      >
                        Explore Services
                        <ArrowRight className="arrow-slide h-4 w-4" />
                      </Link>
                      <Link
                        href="/signup?role=PROVIDER"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2A1228] px-5 py-3 text-sm font-semibold text-[#F9F8F6] hover:bg-[#170816]"
                      >
                        <Briefcase className="h-4 w-4 text-[#F5BE3B]" />
                        Join as Mender
                        <ArrowRight className="arrow-slide h-4 w-4 text-[#D8C7D6]" />
                      </Link>
                      <Link
                        href="/login"
                        className="btn-press group inline-flex items-center gap-2 rounded-xl border border-[#2A1228] bg-white px-5 py-3 text-sm font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
                      >
                        <LogIn className="h-4 w-4" />
                        Sign In
                      </Link>
                    </>
                  )}

                  {currentUser?.role === 'CUSTOMER' && (
                    <>
                      <Link
                        href="/explore"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1834D9]"
                      >
                        Book a Service
                        <ArrowRight className="arrow-slide h-4 w-4" />
                      </Link>
                      <Link
                        href="/my-bookings"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2A1228] px-5 py-3 text-sm font-semibold text-[#F9F8F6] hover:bg-[#170816]"
                      >
                        <CalendarCheck className="h-4 w-4 text-[#F5BE3B]" />
                        My Bookings
                      </Link>
                    </>
                  )}

                  {currentUser?.role === 'PROVIDER' && (
                    <>
                      <Link
                        href="/provider"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1834D9]"
                      >
                        <Briefcase className="h-4 w-4" />
                        Open Mender Workbench
                        <ArrowRight className="arrow-slide h-4 w-4" />
                      </Link>
                      <Link
                        href="/explore"
                        className="btn-press group inline-flex items-center gap-2 rounded-xl border border-[#2A1228] bg-white px-5 py-3 text-sm font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
                      >
                        <Compass className="h-4 w-4" />
                        Browse Catalog
                      </Link>
                    </>
                  )}

                  {currentUser?.role === 'ADMIN' && (
                    <>
                      <Link
                        href="/admin"
                        className="btn-press btn-sheen group inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1834D9]"
                      >
                        <LayoutGrid className="h-4 w-4" />
                        Open Admin Console
                        <ArrowRight className="arrow-slide h-4 w-4" />
                      </Link>
                      <Link
                        href="/bookings"
                        className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2A1228] px-5 py-3 text-sm font-semibold text-[#F9F8F6] hover:bg-[#170816]"
                      >
                        Dispatch Queue
                      </Link>
                      <Link
                        href="/explore"
                        className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#2A1228] bg-white px-5 py-3 text-sm font-semibold text-[#2A1228] hover:bg-[#F4EDF3]"
                      >
                        Public Catalog
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Balanced Bottom Editorial Assurance Cards */}
              <div className="grid grid-cols-1 gap-2.5 border-t border-[#DBD6D0] pt-5 sm:grid-cols-3">
                <div className="flex items-start gap-2.5 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#BFCBFF] bg-[#ECEFFF] text-[#2244FF]">
                    <BadgeDollarSign className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                      Pricing
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#171317]">Upfront Fixed Rates</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228]">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                      Quality
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#171317]">Admin-Vetted Pros</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#EAD09C] bg-[#FEF6E6] text-[#854D0E]">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#625A62]">
                      Arrival
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#171317]">2-Hr Guarded Slots</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Clean Gallery Photo Frame & Architectural Ledger Folio */}
            <div className="lg:col-span-5">
              <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#DBD6D0] bg-[#F9F8F6] p-2.5">
                <div className="relative overflow-hidden rounded-xl border border-[#DBD6D0] bg-[#EFECE9]">
                  <img
                    src="/images/hero-home.jpg"
                    alt="Verified Mender specialist arriving at a bright modern home"
                    decoding="async"
                    fetchPriority="high"
                    className="aspect-[4/3] w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#170816]/75 via-[#170816]/15 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />
                  <div className="img-caption-reveal pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 text-white">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2A1228]/92 px-2.5 py-1 text-[11px] font-semibold text-[#F9F8F6]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F5BE3B]" />
                      Same-Week Slots Open
                    </span>
                    <span className="rounded-md bg-[#2244FF] px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                      {totalServices ?? 8} Verified Services
                    </span>
                  </div>
                </div>

                <div className="px-2.5 pb-2 pt-4">
                  <div className="flex items-center justify-between border-b border-[#DBD6D0] pb-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2244FF]">
                        Mender Standard
                      </p>
                      <p className="font-editorial text-lg font-semibold text-[#171317]">
                        Built for the Modern Home
                      </p>
                    </div>
                    <span className="rounded-lg border border-[#CDB8CB] bg-[#F4EDF3] px-2.5 py-1 font-mono-num text-xs font-bold text-[#2A1228]">
                      {totalServices ?? 8} Live
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 text-center">
                    <div className="pr-2">
                      <p className="font-mono-num text-lg font-bold text-[#2A1228]">
                        <CountUpNumber value={5} />
                      </p>
                      <p className="text-[11px] text-[#625A62]">Daily Windows</p>
                    </div>
                    <div className="border-x border-[#DBD6D0] px-2">
                      <p className="font-mono-num text-lg font-bold text-[#2A1228]">
                        <CountUpNumber value={100} suffix="%" />
                      </p>
                      <p className="text-[11px] text-[#625A62]">Vetted Pros</p>
                    </div>
                    <div className="pl-2">
                      <p className="font-mono-num text-lg font-bold text-[#854D0E]">5.0★</p>
                      <p className="text-[11px] text-[#625A62]">Rated Work</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All 5 Core Trades Directory Strip */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#DBD6D0] pb-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#625A62]">
              Browse by Specialty
            </span>
            <Link
              href="/explore"
              className="text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
            >
              All categories →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {CORE_TRADES.map((cat) => (
              <Link
                key={cat.name}
                href={`/explore?category=${encodeURIComponent(cat.name)}`}
                className="editorial-card bento-card-interactive group flex items-center gap-3 rounded-xl p-3"
              >
                <img
                  src={cat.img}
                  alt={cat.name}
                  className="h-12 w-12 shrink-0 rounded-lg border border-[#DBD6D0] object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-num text-[10px] font-semibold text-[#2244FF]">
                    {cat.num}
                  </p>
                  <p className="truncate text-sm font-bold text-[#171317] group-hover:text-[#2A1228]">
                    {cat.name}
                  </p>
                  <p className="truncate text-[11px] text-[#625A62]">{cat.tag}</p>
                </div>
                <ArrowRight className="arrow-slide h-3.5 w-3.5 shrink-0 text-[#625A62] opacity-70 group-hover:text-[#2244FF] group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </section>

        {/* Interactive Real-Time Courtyard Residence & Active Home Twin (Lazy Code-Split) */}
        <ScrollReveal>
          <LazyHomeEcosystem3D />
        </ScrollReveal>

        {/* Dual-Direction Image Motion Graphics Gallery */}
        <ScrollReveal delayMs={60}>
          <ServiceImageMotionReel />
        </ScrollReveal>

        {/* Live Featured Services Spotlight Grid */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2244FF]">
                Curated Service Ledger
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
                Featured Home Services
              </h2>
            </div>
            <Link
              href={catalogHeaderCta.href}
              className="btn-press group inline-flex items-center gap-1.5 self-start rounded-xl border border-[#DBD6D0] bg-white px-4 py-2 text-xs font-semibold text-[#2A1228] hover:border-[#2A1228] hover:bg-[#EFECE9] sm:self-auto"
            >
              {catalogHeaderCta.label}
              <ArrowRight className="arrow-slide h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={`skeleton-shimmer h-72 rounded-2xl border border-[#DBD6D0] ₹${
                    i === 1 ? 'sm:col-span-2 lg:col-span-2' : ''
                  }`}
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-[#171317]">
                Explore our complete catalog of home services
              </p>
              <p className="mt-1 text-xs text-[#625A62]">
                Cleaning, plumbing, electrical, AC maintenance, and carpentry ready to schedule.
              </p>
              <Link
                href={catalogHeaderCta.href}
                className="btn-press btn-sheen group mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
              >
                Open Catalog
                <ArrowRight className="arrow-slide h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((svc, idx) => {
                const isSpotlight = featured.length >= 4 && idx === 0;
                return (
                  <Link
                    key={svc.id}
                    href={cardActionMeta.href}
                    data-cursor="OPEN"
                    style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                    className={`editorial-card bento-card-interactive card-spotlight animate-fade-up group overflow-hidden rounded-2xl ₹${
                      isSpotlight
                        ? 'sm:col-span-2 sm:grid sm:grid-cols-12 lg:col-span-2'
                        : 'flex flex-col justify-between'
                    }`}
                  >
                    <div
                      className={
                        isSpotlight
                          ? 'relative h-56 overflow-hidden bg-[#EFECE9] sm:col-span-6 sm:h-full'
                          : 'relative h-44 w-full overflow-hidden bg-[#EFECE9]'
                      }
                    >
                      <img
                        src={getServiceImage(svc.name, svc.category)}
                        alt={`${svc.name} — ₹${svc.category}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#170816]/75 via-[#170816]/10 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-90" />
                      <div className="img-caption-reveal pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 text-xs font-semibold text-white">
                        <span className="rounded-md bg-[#2A1228]/92 px-2 py-0.5 text-[11px] font-semibold text-[#F9F8F6]">
                          {isSpotlight ? 'Spotlight Service' : svc.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#2244FF] px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                          ₹${svc.basePrice} · {svc.durationMinutes}m
                        </span>
                      </div>
                    </div>

                    <div
                      className={
                        isSpotlight
                          ? 'flex flex-col justify-between p-6 sm:col-span-6'
                          : 'flex flex-1 flex-col justify-between p-5'
                      }
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#625A62]">
                          <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2 py-0.5 text-[11px] font-semibold text-[#2A1228]">
                            {svc.category}
                          </span>
                          <div className="flex items-center gap-2">
                            {svc.avgRating != null && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#171317] tabular-nums">
                                <Star className="h-3.5 w-3.5 fill-[#A86207] text-[#A86207]" />
                                {svc.avgRating}
                                {svc.reviewCount ? (
                                  <span className="font-normal text-[#625A62]">
                                    ({svc.reviewCount})
                                  </span>
                                ) : null}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3.5 w-3.5" />
                              {svc.durationMinutes} min
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-3 text-base font-bold text-[#171317] transition group-hover:text-[#2A1228]">
                          {svc.name}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#473F47]">
                          {svc.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#DBD6D0] pt-3.5">
                        <div>
                          <p className="text-[11px] text-[#625A62]">Starting at</p>
                          <p className="font-mono-num text-lg font-bold text-[#171317]">
                            ₹${svc.basePrice}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2244FF] transition group-hover:text-[#1834D9]">
                          {cardActionMeta.label} <ArrowRight className="arrow-slide h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Trade Coverage & SLA Matrix */}
        <section id="trade-sla-matrix" className="space-y-5 border-t border-[#DBD6D0] pt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2244FF]">
                Service Standards &amp; SLAs
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
                Transparent coverage across all five trades
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-1 font-mono-num text-[11px] font-semibold text-[#2A1228] sm:self-auto">
              5 Trades · 7–60 Day Warranties
            </span>
          </div>

          {/* Desktop 5-Row × 6-Column Comparative Table */}
          <div className="editorial-card hidden overflow-hidden rounded-2xl md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#DBD6D0] bg-[#EFECE9] text-[11px] font-semibold uppercase tracking-wider text-[#473F47]">
                  <tr>
                    <th className="px-5 py-3">Trade &amp; Scope</th>
                    <th className="px-5 py-3">Typical Arrival SLA</th>
                    <th className="px-5 py-3">Warranty</th>
                    <th className="px-5 py-3">Verified Checklist Highlights</th>
                    <th className="px-5 py-3">Price Range</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DBD6D0]">
                  {TRADE_SPECS_ORDER.map((tradeKey) => {
                    const spec = TRADE_SPECS_BY_KEY[tradeKey];
                    const catAsset = CORE_TRADES.find((t) => t.name === tradeKey);
                    return (
                      <tr
                        key={tradeKey}
                        className="row-hover-rail transition-colors hover:bg-[#F4EDF3]/50"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {catAsset && (
                              <img
                                src={catAsset.img}
                                alt={spec.key}
                                className="h-9 w-9 shrink-0 rounded-lg border border-[#DBD6D0] object-cover"
                              />
                            )}
                            <div>
                              <p className="font-mono-num text-[10px] font-semibold text-[#2244FF]">
                                {spec.num} · {spec.roomZone}
                              </p>
                              <p className="text-sm font-bold text-[#171317]">{spec.key}</p>
                              <p className="text-[11px] text-[#625A62]">{spec.tagline}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#171317]">{spec.arrivalSla}</p>
                          <p className="mt-0.5 text-[11px] text-[#625A62]">{spec.dispatchTarget}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-full border border-[#B5DBD0] bg-[#E9F5F1] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#0F5C48]">
                            {spec.warrantyDays} Days
                          </span>
                          <p className="mt-1 max-w-[160px] text-[11px] text-[#625A62]">
                            {spec.warrantyLabel}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <ul className="space-y-1 text-[11px] text-[#473F47]">
                            {spec.whatsIncluded.slice(0, 2).map((item) => (
                              <li key={item} className="flex items-start gap-1.5">
                                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#0F5C48]" />
                                <span className="line-clamp-1">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-mono-num text-sm font-bold text-[#171317]">
                            {spec.priceRange}
                          </p>
                          <p className="mt-0.5 font-mono-num text-[11px] text-[#625A62]">
                            {spec.typicalDuration}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/explore?category=${encodeURIComponent(spec.key)}`}
                            className="group inline-flex items-center gap-1 rounded-lg border border-[#DBD6D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1834D9] hover:border-[#2A1228] hover:bg-[#F4EDF3] hover:text-[#2A1228]"
                          >
                            Explore <ArrowRight className="arrow-slide h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {TRADE_SPECS_ORDER.map((tradeKey) => {
              const spec = TRADE_SPECS_BY_KEY[tradeKey];
              return (
                <div key={tradeKey} className="editorial-card rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-num text-[10px] font-semibold text-[#2244FF]">
                        {spec.num} · {spec.roomZone}
                      </p>
                      <h3 className="text-base font-bold text-[#171317]">{spec.key}</h3>
                    </div>
                    <span className="rounded-full border border-[#B5DBD0] bg-[#E9F5F1] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#0F5C48]">
                      {spec.warrantyDays}d Warranty
                    </span>
                  </div>
                  <div className="spec-grid mt-3 grid-cols-2">
                    <div className="bg-[#F9F8F6] px-2.5 py-2">
                      <p className="spec-label">Arrival SLA</p>
                      <p className="spec-value">{spec.arrivalSla}</p>
                    </div>
                    <div className="bg-[#F9F8F6] px-2.5 py-2">
                      <p className="spec-label">Price &amp; Time</p>
                      <p className="spec-value font-mono-num">
                        {spec.priceRange} · {spec.typicalDuration}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-[#473F47]">
                    {spec.whatsIncluded.slice(0, 3).map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F5C48]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/explore?category=${encodeURIComponent(spec.key)}`}
                    className="btn-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2244FF] py-2 text-xs font-semibold text-white"
                  >
                    Book {spec.key} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6-Tier Homeowner Protection & Pro Vetting Standards */}
        <section className="space-y-5 border-t border-[#DBD6D0] pt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1834D9]">
                Vetting &amp; Safeguards
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
                Six-tier Homeowner Protection Standard
              </h2>
            </div>
            <Link
              href="/privacy#cookies"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
            >
              <Lock className="h-3.5 w-3.5" />
              View Security &amp; Encryption Spec
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PROTECTION_TIERS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.tier}
                  className="editorial-card bento-card-interactive group flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-md border border-[#CDB8CB] bg-[#F4EDF3] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#2A1228]">
                        {item.tier}
                      </span>
                      <span className="icon-tilt inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] text-[#2244FF]">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <h3 className="mt-3.5 text-base font-bold text-[#171317]">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#473F47]">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1.5 border-t border-[#DBD6D0] pt-3 text-[11px] font-semibold text-[#0F5C48]">
                    <Sparkles className="h-3 w-3" />
                    {item.tag}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3-Step Workflow Ledger + Kinetic Motion Diagram */}
        <section className="space-y-5 border-t border-[#DBD6D0] pt-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1834D9]">
              How It Works
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
              Three steps from request to resolution
            </h2>
          </div>

          <ServiceFlowMotion />

          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="editorial-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-[#2244FF]">
                      STEP {item.step}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DBD6D0] bg-[#EFECE9] text-[#2A1228]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#171317]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#473F47]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Transparent FAQ Accordion */}
        <section className="grid gap-8 border-t border-[#DBD6D0] pt-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2244FF]">
              Common Questions
            </p>
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
              Clarity before you book
            </h2>
            <p className="text-xs leading-relaxed text-[#473F47]">
              Straight answers on pricing lock, 2-hour guarded windows, specialist verification, and
              encrypted browser security.
            </p>
            <div className="editorial-card rounded-2xl p-4 text-xs">
              <ToggleSwitch
                id="toggle-expand-faqs"
                checked={expandAllFaqs}
                onChange={(next) => {
                  setExpandAllFaqs(next);
                  if (!next && openFaqIndex === null) setOpenFaqIndex(0);
                }}
                label="Expand All FAQ Answers"
                description="View all six guarantees, slot checks, and privacy protections at once."
              />
            </div>

            <div className="editorial-card rounded-2xl p-4 text-xs">
              <p className="font-bold text-[#2A1228]">Security &amp; Governance Docs</p>
              <p className="mt-1 text-[#625A62]">
                Inspect our AES-256-GCM cookie inventory and trade warranty clauses anytime.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 font-semibold text-[#1834D9]">
                <Link href="/privacy#cookies" className="hover:text-[#2A1228]">
                  Cookie &amp; Crypto Spec &rarr;
                </Link>
                <Link href="/terms" className="hover:text-[#2A1228]">
                  Terms &amp; Warranties &rarr;
                </Link>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 lg:col-span-8">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = expandAllFaqs || openFaqIndex === idx;
              return (
                <div key={faq.q} className="editorial-card overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      if (expandAllFaqs) {
                        setExpandAllFaqs(false);
                        setOpenFaqIndex(idx);
                      } else {
                        setOpenFaqIndex(isOpen ? null : idx);
                      }
                    }}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#F9F8F6]"
                  >
                    <span className="text-sm font-bold text-[#171317]">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#2A1228] transition-transform duration-200 ₹${
                        isOpen ? 'rotate-180 text-[#2244FF]' : ''
                      }`}
                    />
                  </button>
                  <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p className="border-t border-[#DBD6D0] bg-[#F9F8F6] px-5 py-4 text-xs leading-relaxed text-[#473F47]">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
