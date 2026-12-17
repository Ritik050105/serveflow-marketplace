'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  Clock,
  Compass,
  LayoutGrid,
  LogIn,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { apiRequest, getStoredToken, getStoredUser } from '@/lib/api';
import { getServiceImage } from '@/lib/serviceImages';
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

export default function MenderLandingPage() {
  const [featured, setFeatured] = useState<ServiceItem[]>([]);
  const [totalServices, setTotalServices] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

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
    <PortalShell>
      <div className="space-y-12 pb-10">
        {/* Editorial Studio Hero: Warm Gesso Canvas, Balanced 7:5 Grid & Crisp Folio Frame */}
        <section className="animate-fade-up rounded-2xl border border-[#DDD6CA] bg-white p-6 sm:p-10 lg:p-12">
          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left 7 Cols: Editorial Eyebrow, Optical Serif Headline & Assurance Ledger */}
            <div className="flex flex-col justify-between gap-7 lg:col-span-7">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173328]">
                    <span className="h-px w-5 bg-[#C23B1D]" />
                    Verified Home Repair &amp; Upkeep
                  </span>

                  {currentUser?.role === 'CUSTOMER' && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#B8CCC1] bg-[#E9F0EC] px-3 py-0.5 text-[11px] font-semibold text-[#173328]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1E4D3B]" />
                      Welcome back, {currentUser.name}
                    </span>
                  )}

                  {currentUser?.role === 'PROVIDER' && (
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                        currentUser.providerStatus === 'APPROVED'
                          ? 'border-[#B8CCC1] bg-[#E9F0EC] text-[#173328]'
                          : currentUser.providerStatus === 'SUSPENDED'
                            ? 'border-[#F3C2C9] bg-[#FDECEF] text-[#A61C2B]'
                            : 'border-[#E8D3A1] bg-[#FBF3E0] text-[#8C5A08]'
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
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#F1EDE5] px-3 py-0.5 text-[11px] font-semibold text-[#1C1A17]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#173328]" />
                      {currentUser.name} · Operations
                    </span>
                  )}
                </div>

                <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-[#1C1A17] sm:text-5xl">
                  Booked &amp; mended,{' '}
                  <span className="text-[#C23B1D]">right on schedule.</span>
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-[#4A453E] sm:text-base">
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
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#C23B1D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A82F15] active:bg-[#8E2610]"
                      >
                        Explore Services
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/signup?role=PROVIDER"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#173328] px-5 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#10241C]"
                      >
                        <Briefcase className="h-4 w-4 text-[#E0A334]" />
                        Join as Mender
                      </Link>
                      <Link
                        href="/login"
                        className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#173328] bg-white px-5 py-3 text-sm font-semibold text-[#173328] hover:bg-[#E9F0EC]"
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
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#C23B1D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A82F15]"
                      >
                        Book a Service
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/my-bookings"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#173328] px-5 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#10241C]"
                      >
                        <CalendarCheck className="h-4 w-4 text-[#E0A334]" />
                        My Bookings
                      </Link>
                    </>
                  )}

                  {currentUser?.role === 'PROVIDER' && (
                    <>
                      <Link
                        href="/provider"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#C23B1D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A82F15]"
                      >
                        <Briefcase className="h-4 w-4" />
                        Open Mender Workbench
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/explore"
                        className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#173328] bg-white px-5 py-3 text-sm font-semibold text-[#173328] hover:bg-[#E9F0EC]"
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
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#C23B1D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A82F15]"
                      >
                        <LayoutGrid className="h-4 w-4" />
                        Open Admin Console
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/bookings"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#173328] px-5 py-3 text-sm font-semibold text-[#FAF8F4] hover:bg-[#10241C]"
                      >
                        Dispatch Queue
                      </Link>
                      <Link
                        href="/explore"
                        className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#173328] bg-white px-5 py-3 text-sm font-semibold text-[#173328] hover:bg-[#E9F0EC]"
                      >
                        Public Catalog
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Balanced Bottom Editorial Assurance Ledger */}
              <div className="grid grid-cols-3 border-t border-[#DDD6CA] pt-5">
                <div className="pr-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#665F56]">
                    Pricing
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#1C1A17] sm:text-sm">
                    Upfront Fixed Rates
                  </p>
                </div>
                <div className="border-x border-[#DDD6CA] px-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#665F56]">
                    Quality
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#1C1A17] sm:text-sm">
                    Admin-Vetted Pros
                  </p>
                </div>
                <div className="pl-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#665F56]">
                    Arrival
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#1C1A17] sm:text-sm">
                    2-Hr Guarded Slots
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Clean Gallery Photo Frame & Architectural Ledger Folio */}
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DDD6CA] bg-[#FAF8F4] p-2.5">
                <div className="overflow-hidden rounded-xl border border-[#DDD6CA] bg-[#F1EDE5]">
                  <img
                    src="/images/hero-home.jpg"
                    alt="Verified Mender specialist arriving at a bright modern home"
                    className="aspect-[4/3] w-full object-cover object-center"
                  />
                </div>

                <div className="px-2.5 pb-2 pt-4">
                  <div className="flex items-center justify-between border-b border-[#DDD6CA] pb-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C23B1D]">
                        Mender Standard
                      </p>
                      <p className="font-editorial text-lg font-semibold text-[#1C1A17]">
                        Built for the Modern Home
                      </p>
                    </div>
                    <span className="rounded-lg border border-[#B8CCC1] bg-[#E9F0EC] px-2.5 py-1 font-mono-num text-xs font-bold text-[#173328]">
                      {totalServices ?? 8} Live
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 text-center">
                    <div className="pr-2">
                      <p className="font-mono-num text-lg font-bold text-[#173328]">5</p>
                      <p className="text-[11px] text-[#665F56]">Daily Windows</p>
                    </div>
                    <div className="border-x border-[#DDD6CA] px-2">
                      <p className="font-mono-num text-lg font-bold text-[#173328]">100%</p>
                      <p className="text-[11px] text-[#665F56]">Vetted Pros</p>
                    </div>
                    <div className="pl-2">
                      <p className="font-mono-num text-lg font-bold text-[#8C5A08]">5.0★</p>
                      <p className="text-[11px] text-[#665F56]">Rated Work</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All 5 Core Trades Directory Strip */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDD6CA] pb-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#665F56]">
              Browse by Specialty
            </span>
            <Link
              href="/explore"
              className="text-xs font-semibold text-[#1E4D3B] hover:text-[#173328]"
            >
              All categories →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CORE_TRADES.map((cat) => (
              <Link
                key={cat.name}
                href={`/explore?category=${encodeURIComponent(cat.name)}`}
                className="editorial-card bento-card-interactive group flex items-center gap-3 rounded-xl p-3"
              >
                <img
                  src={cat.img}
                  alt={cat.name}
                  className="h-12 w-12 shrink-0 rounded-lg border border-[#DDD6CA] object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-num text-[10px] font-semibold text-[#C23B1D]">
                    {cat.num}
                  </p>
                  <p className="truncate text-sm font-bold text-[#1C1A17] group-hover:text-[#173328]">
                    {cat.name}
                  </p>
                  <p className="truncate text-[11px] text-[#665F56]">{cat.tag}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Live Featured Services Spotlight Grid */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C23B1D]">
                Curated Service Ledger
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#1C1A17] sm:text-3xl">
                Featured Home Services
              </h2>
            </div>
            <Link
              href={catalogHeaderCta.href}
              className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-xs font-semibold text-[#173328] hover:border-[#173328] hover:bg-[#F1EDE5] sm:self-auto"
            >
              {catalogHeaderCta.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`skeleton-shimmer h-72 rounded-2xl border border-[#DDD6CA] ${
                    i === 1 ? 'sm:col-span-2 lg:col-span-2' : ''
                  }`}
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-[#1C1A17]">
                Explore our complete catalog of home services
              </p>
              <p className="mt-1 text-xs text-[#665F56]">
                Cleaning, plumbing, electrical, AC maintenance, and carpentry ready to schedule.
              </p>
              <Link
                href={catalogHeaderCta.href}
                className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#C23B1D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A82F15]"
              >
                Open Catalog
                <ArrowRight className="h-3.5 w-3.5" />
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
                    style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                    className={`editorial-card bento-card-interactive animate-fade-up group overflow-hidden rounded-2xl ${
                      isSpotlight
                        ? 'sm:col-span-2 sm:grid sm:grid-cols-12 lg:col-span-2'
                        : 'flex flex-col justify-between'
                    }`}
                  >
                    <div
                      className={
                        isSpotlight
                          ? 'relative h-56 overflow-hidden bg-[#F1EDE5] sm:col-span-6 sm:h-full'
                          : 'relative h-44 w-full overflow-hidden bg-[#F1EDE5]'
                      }
                    >
                      <img
                        src={getServiceImage(svc.name, svc.category)}
                        alt={`${svc.name} — ${svc.category}`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div
                      className={
                        isSpotlight
                          ? 'flex flex-col justify-between p-6 sm:col-span-6'
                          : 'flex flex-1 flex-col justify-between p-5'
                      }
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#665F56]">
                          <span className="rounded-md border border-[#B8CCC1] bg-[#E9F0EC] px-2 py-0.5 text-[11px] font-semibold text-[#173328]">
                            {svc.category}
                          </span>
                          <div className="flex items-center gap-2">
                            {svc.avgRating != null && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#1C1A17] tabular-nums">
                                <Star className="h-3.5 w-3.5 fill-[#B5780C] text-[#B5780C]" />
                                {svc.avgRating}
                                {svc.reviewCount ? (
                                  <span className="font-normal text-[#665F56]">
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

                        <h3 className="mt-3 text-base font-bold text-[#1C1A17] transition group-hover:text-[#173328]">
                          {svc.name}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4A453E]">
                          {svc.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#DDD6CA] pt-3.5">
                        <div>
                          <p className="text-[11px] text-[#665F56]">Starting at</p>
                          <p className="font-mono-num text-lg font-bold text-[#1C1A17]">
                            ${svc.basePrice}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C23B1D] transition group-hover:translate-x-0.5 group-hover:text-[#A82F15]">
                          {cardActionMeta.label} <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* 3-Step Workflow Ledger */}
        <section className="space-y-5 border-t border-[#DDD6CA] pt-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E4D3B]">
              How It Works
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[#1C1A17] sm:text-3xl">
              Three steps from request to resolution
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="editorial-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-[#C23B1D]">
                      STEP {item.step}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD6CA] bg-[#F1EDE5] text-[#173328]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#1C1A17]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4A453E]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
