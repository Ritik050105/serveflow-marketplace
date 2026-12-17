'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  LayoutGrid,
  LogIn,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { apiRequest, getStoredToken, getStoredUser } from '@/lib/api';
import { getServiceImage } from '@/lib/serviceImages';
import type { ServiceItem, User } from '@/lib/types';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose a Verified Service',
    description:
      'Browse transparent upfront rates, estimated job duration, and real customer ratings before you book.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Lock Your Arrival Slot',
    description:
      'Pick a convenient date and 2-hour arrival window protected by real-time slot conflict guards.',
    icon: CalendarCheck,
  },
  {
    step: '03',
    title: 'Track & Rate Completion',
    description:
      'Follow your vetted pro from acceptance through completion, then leave a 1–5 star verified review.',
    icon: ShieldCheck,
  },
];

export default function HomeCraftLandingPage() {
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
      <div className="space-y-10 pb-8">
        {/* Asymmetric Editorial Bento Hero with Architectural Grid & Glassmorphism */}
        <section className="bento-card animate-fade-up relative overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="bg-blueprint-grid pointer-events-none absolute inset-0 opacity-85" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#087F72]/12 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-[#1B1F4B]/10 blur-3xl" />

          <div className="relative grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between gap-6 lg:col-span-7">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7CDF0] bg-[#EEF0FB] px-3 py-1 text-xs font-semibold text-[#1B1F4B]">
                    <Sparkles className="h-3.5 w-3.5 text-[#087F72]" />
                    Conflict-Guarded Scheduling
                  </span>

                  {/* Role-Aware Personalized Status Chip */}
                  {currentUser?.role === 'CUSTOMER' && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#5EEAD4] bg-[#CCFBF1]/70 px-3 py-1 text-xs font-semibold text-[#115E59]">
                      <span className="h-2 w-2 rounded-full bg-[#087F72]" />
                      Welcome back, {currentUser.name} · Customer
                    </div>
                  )}

                  {currentUser?.role === 'PROVIDER' && (
                    <div
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                        currentUser.providerStatus === 'APPROVED'
                          ? 'border-[#5EEAD4] bg-[#CCFBF1] text-[#115E59]'
                          : currentUser.providerStatus === 'SUSPENDED'
                            ? 'border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]'
                            : 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          currentUser.providerStatus === 'APPROVED'
                            ? 'bg-[#087F72]'
                            : currentUser.providerStatus === 'SUSPENDED'
                              ? 'bg-[#E11D48]'
                              : 'bg-[#D97706]'
                        }`}
                      />
                      {currentUser.name} ·{' '}
                      {currentUser.providerStatus === 'APPROVED'
                        ? 'Verified Pro'
                        : currentUser.providerStatus === 'SUSPENDED'
                          ? 'Account Suspended'
                          : 'Pending Approval'}
                    </div>
                  )}

                  {currentUser?.role === 'ADMIN' && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#C7CDF0] bg-white px-3 py-1 text-xs font-semibold text-[#1B1F4B]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#087F72]" />
                      {currentUser.name} · Administrator
                    </div>
                  )}
                </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#101828] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Verified home services,{' '}
                <span className="text-[#087F72]">scheduled on your time.</span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#344054] sm:text-base">
                Book vetted home cleaning, plumbing, electrical, AC repair, and carpentry specialists
                with transparent upfront pricing and real-time progress tracking.
              </p>

              {/* Dynamic Role-Responsive Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!currentUser && (
                  <>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#087F72] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06675D] active:bg-[#05524A]"
                    >
                      Explore Services
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/signup?role=PROVIDER"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1B1F4B] px-5 py-3 text-sm font-semibold text-[#F5F7FA] shadow-sm hover:bg-[#14173A] active:bg-[#0E102B]"
                    >
                      <Briefcase className="h-4 w-4 text-[#2DD4BF]" />
                      Join as Provider
                    </Link>
                    <Link
                      href="/login"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1B1F4B] bg-white px-5 py-3 text-sm font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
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
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#087F72] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06675D] active:bg-[#05524A]"
                    >
                      Book a Service
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/my-bookings"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1B1F4B] px-5 py-3 text-sm font-semibold text-[#F5F7FA] shadow-sm hover:bg-[#14173A] active:bg-[#0E102B]"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" />
                      My Bookings
                    </Link>
                  </>
                )}

                {currentUser?.role === 'PROVIDER' && (
                  <>
                    <Link
                      href="/provider"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#087F72] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06675D] active:bg-[#05524A]"
                    >
                      <Briefcase className="h-4 w-4" />
                      Open Provider Workbench
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1B1F4B] bg-white px-5 py-3 text-sm font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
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
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#087F72] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06675D] active:bg-[#05524A]"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      Open Admin Console
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/bookings"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1B1F4B] px-5 py-3 text-sm font-semibold text-[#F5F7FA] shadow-sm hover:bg-[#14173A] active:bg-[#0E102B]"
                    >
                      Dispatch Queue
                    </Link>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1B1F4B] bg-white px-5 py-3 text-sm font-semibold text-[#1B1F4B] hover:bg-[#EEF0FB]"
                    >
                      Public Catalog
                    </Link>
                  </>
                )}
              </div>
              </div>

              {/* Balanced Bottom Assurance Strip to Align Column Baselines */}
              <div className="grid grid-cols-3 gap-3 border-t border-[#DCE3EC] pt-5">
                <div className="tactile-well rounded-xl px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475467]">
                    Pricing
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#101828]">Upfront Fixed Rates</p>
                </div>
                <div className="tactile-well rounded-xl px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475467]">
                    Quality
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#101828]">Admin-Vetted Pros</p>
                </div>
                <div className="tactile-well rounded-xl px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475467]">
                    Scheduling
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#101828]">Zero Double-Booking</p>
                </div>
              </div>
            </div>

            {/* Right Editorial Hero Photo & Glassmorphic Architectural Indigo Trust Anchor */}
            <div className="relative lg:col-span-5">
              <div className="glass-dark flex h-full flex-col justify-between overflow-hidden rounded-2xl text-[#F5F7FA]">
                <div className="relative h-48 w-full overflow-hidden sm:h-52">
                  <img
                    src="/images/hero-home.jpg"
                    alt="Verified HomeCraft home service specialist arriving at a sunlit modern home"
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E102B] via-[#1B1F4B]/35 to-transparent" />
                  <div className="glass-pill animate-float-slow absolute left-4 top-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold text-[#1B1F4B]">
                    <span className="h-2 w-2 rounded-full bg-[#087F72]" />
                    {totalServices !== null
                      ? `${totalServices} Verified Services Live`
                      : 'Verified Services Live'}
                  </div>
                  <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                        HomeCraft Standard
                      </p>
                      <p className="font-display text-base font-bold text-white">
                        Engineered for Reliability
                      </p>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#C7CDF0]/25 bg-[#0E102B]/90 text-[#2DD4BF] backdrop-blur-xs">
                      <Wrench className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <ul className="space-y-3 text-xs text-[#CBD5E1] sm:text-sm">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                      <span>Upfront base rates with zero surprise dispatch markups</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                      <span>Admin-vetted specialists with verified ratings &amp; job history</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                      <span>2-hour arrival windows with automatic overlap prevention</span>
                    </li>
                  </ul>

                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-[#2E346E] bg-[#0E102B]/90 p-3 text-center">
                    <div>
                      <p className="font-mono-num text-lg font-bold text-white">5</p>
                      <p className="text-[11px] text-[#CBD5E1]">Daily Slots</p>
                    </div>
                    <div className="border-x border-[#2E346E]">
                      <p className="font-mono-num text-lg font-bold text-[#2DD4BF]">100%</p>
                      <p className="text-[11px] text-[#CBD5E1]">Vetted Pros</p>
                    </div>
                    <div>
                      <p className="font-mono-num text-lg font-bold text-[#F59E0B]">5.0★</p>
                      <p className="text-[11px] text-[#CBD5E1]">Review System</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Trade Category Bento Strip */}
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: 'Home Cleaning', tag: 'Deep Clean & Sofa Care', img: '/images/cat-cleaning.jpg' },
            { name: 'Plumbing', tag: 'Leaks, Drains & Fixtures', img: '/images/cat-plumbing.jpg' },
            { name: 'Electrician', tag: 'Wiring, Fans & Panels', img: '/images/cat-electrical.jpg' },
            { name: 'AC Repair', tag: 'Foam-Jet & Gas Service', img: '/images/cat-ac.jpg' },
          ].map((cat) => (
            <Link
              key={cat.name}
              href={`/explore?category=${encodeURIComponent(cat.name)}`}
              className="bento-card bento-card-interactive group flex items-center gap-3.5 rounded-2xl p-3.5"
            >
              <img
                src={cat.img}
                alt={cat.name}
                className="h-14 w-14 shrink-0 rounded-xl border border-[#DCE3EC] object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display truncate text-sm font-bold text-[#101828] group-hover:text-[#087F72]">
                  {cat.name}
                </p>
                <p className="truncate text-xs text-[#475467]">{cat.tag}</p>
              </div>
              <ArrowRight className="arrow-slide h-4 w-4 shrink-0 text-[#475467] group-hover:text-[#087F72]" />
            </Link>
          ))}
        </section>

        {/* Live Featured Services Preview */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Live Marketplace Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#101828]">
                Featured Home Services
              </h2>
            </div>
            <Link
              href={catalogHeaderCta.href}
              className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-[#DCE3EC] bg-white px-4 py-2 text-xs font-semibold text-[#1B1F4B] hover:border-[#C7CDF0] hover:bg-[#EEF0FB] sm:self-auto"
            >
              {catalogHeaderCta.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`skeleton-shimmer h-80 rounded-2xl border border-[#DCE3EC] ${
                    i === 1 ? 'sm:col-span-2 lg:col-span-2' : ''
                  }`}
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="material-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-[#101828]">
                Explore our full catalog of home services
              </p>
              <p className="mt-1 text-xs text-[#475467]">
                Cleaning, plumbing, electrical, AC maintenance, and carpentry ready to book.
              </p>
              <Link
                href={catalogHeaderCta.href}
                className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#087F72] px-4 py-2 text-xs font-semibold text-white hover:bg-[#06675D]"
              >
                {currentUser?.role === 'PROVIDER'
                  ? 'Open Provider Workbench'
                  : currentUser?.role === 'ADMIN'
                    ? 'Manage Services'
                    : 'Open Service Catalog'}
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
                  className={`bento-card bento-card-interactive animate-fade-up group flex flex-col justify-between overflow-hidden rounded-2xl ${
                    isSpotlight ? 'sm:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    <div className="relative h-40 w-full overflow-hidden bg-[#EAEFF5]">
                      <img
                        src={getServiceImage(svc.name, svc.category)}
                        alt={`${svc.name} — ${svc.category}`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B1F4B]/55 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 left-3 rounded-lg border border-white/25 bg-[#1B1F4B]/85 px-2.5 py-1 text-[11px] font-semibold text-[#F5F7FA] backdrop-blur-xs">
                        {svc.category}
                      </span>
                    </div>

                    <div className="p-5 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#475467]">
                        {svc.avgRating != null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#101828] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#B45309] text-[#B45309]" />
                            {svc.avgRating}
                            {svc.reviewCount ? (
                              <span className="font-normal text-[#475467]">
                                ({svc.reviewCount})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#475467]">Featured</span>
                        )}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {svc.durationMinutes} min
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-[#101828] transition group-hover:text-[#1B1F4B]">
                        {svc.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#344054]">
                        {svc.description}
                      </p>
                    </div>
                  </div>

                  <div className="m-5 mb-5 mt-4 flex items-center justify-between border-t border-[#DCE3EC] pt-3.5">
                    <div>
                      <p className="text-[11px] text-[#475467]">Starting at</p>
                      <p className="text-lg font-bold text-[#101828] tabular-nums">
                        ${svc.basePrice}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#087F72] transition group-hover:translate-x-0.5 group-hover:text-[#06675D]">
                      {cardActionMeta.label} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* 3-Step How HomeCraft Works */}
        <section className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Simple Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#101828]">
              How HomeCraft Works
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="material-card animate-fade-up rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B1F4B] text-[#2DD4BF]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold tracking-widest text-[#475467] tabular-nums">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#101828]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#344054]">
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
