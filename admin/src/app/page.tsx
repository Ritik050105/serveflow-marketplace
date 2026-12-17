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
import { BrandLogo } from '@/components/BrandLogo';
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

export default function ServeFlowLandingPage() {
  const [featured, setFeatured] = useState<ServiceItem[]>([]);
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
          setFeatured(res.services.slice(0, 6));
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
      <div className="space-y-12 pb-6">
        {/* Hero Section with Warm Hearth surface & Harbor Navy anchor */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white/95 p-6 shadow-md sm:p-10 lg:p-12">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-75" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#E85D04]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#1D3557]/10 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <BrandLogo size="md" showSubtitle subtitle="On-Demand Home Services" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBD0EA] bg-[#EDF2F9] px-3 py-1 text-xs font-semibold text-[#1D3557]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E85D04]" />
                  Conflict-Guarded Scheduling
                </span>
              </div>

              {/* Role-Aware Personalized Status Chip */}
              {currentUser?.role === 'CUSTOMER' && (
                <div className="inline-flex items-center gap-2 rounded-full border border-[#BBD0EA] bg-[#EDF2F9] px-3.5 py-1.5 text-xs font-semibold text-[#1D3557]">
                  <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                  Welcome back, {currentUser.name} · Customer
                </div>
              )}

              {currentUser?.role === 'PROVIDER' && (
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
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
                        ? 'bg-[#0D9488]'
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
                <div className="inline-flex items-center gap-2 rounded-full border border-[#BBD0EA] bg-[#EDF2F9] px-3.5 py-1.5 text-xs font-semibold text-[#1D3557]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#E85D04]" />
                  {currentUser.name} · Administrator
                </div>
              )}

              <h1 className="text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Verified home services,{' '}
                <span className="text-[#E85D04]">scheduled on your time.</span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#44403C] sm:text-base">
                Book vetted home cleaning, plumbing, electrical, AC repair, and carpentry specialists
                with transparent upfront pricing and real-time progress tracking.
              </p>

              {/* Dynamic Role-Responsive Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!currentUser && (
                  <>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#E85D04] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#C84B00] active:bg-[#A63D00]"
                    >
                      Explore Services
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/signup?role=PROVIDER"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1D3557] px-5 py-3 text-sm font-semibold text-[#FBF9F5] shadow-sm hover:bg-[#162A47] active:bg-[#112138]"
                    >
                      <Briefcase className="h-4 w-4 text-[#E06D4B]" />
                      Join as Provider
                    </Link>
                    <Link
                      href="/login"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1D3557] bg-white px-5 py-3 text-sm font-semibold text-[#1D3557] hover:bg-[#EDF2F9]"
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
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#E85D04] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#C84B00] active:bg-[#A63D00]"
                    >
                      Book a Service
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/my-bookings"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1D3557] px-5 py-3 text-sm font-semibold text-[#FBF9F5] shadow-sm hover:bg-[#162A47] active:bg-[#112138]"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#E06D4B]" />
                      My Bookings
                    </Link>
                  </>
                )}

                {currentUser?.role === 'PROVIDER' && (
                  <>
                    <Link
                      href="/provider"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#E85D04] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#C84B00] active:bg-[#A63D00]"
                    >
                      <Briefcase className="h-4 w-4" />
                      Open Provider Workbench
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1D3557] bg-white px-5 py-3 text-sm font-semibold text-[#1D3557] hover:bg-[#EDF2F9]"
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
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#E85D04] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#C84B00] active:bg-[#A63D00]"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      Open Admin Console
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/bookings"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-transparent bg-[#1D3557] px-5 py-3 text-sm font-semibold text-[#FBF9F5] shadow-sm hover:bg-[#162A47] active:bg-[#112138]"
                    >
                      Dispatch Queue
                    </Link>
                    <Link
                      href="/explore"
                      className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#1D3557] bg-white px-5 py-3 text-sm font-semibold text-[#1D3557] hover:bg-[#EDF2F9]"
                    >
                      Public Catalog
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Right Editorial Hero Photo & Harbor Navy Trust Anchor (20% Navy Anchor) */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#2C4B75] bg-[#1D3557] text-[#FBF9F5] shadow-xl">
                <div className="relative h-52 w-full overflow-hidden sm:h-60">
                  <img
                    src="/images/hero-home.jpg"
                    alt="Verified ServeFlow home service specialist arriving at a sunlit modern home"
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D3557] via-[#1D3557]/30 to-transparent" />
                  <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FDE68A]">
                        Platform Standard
                      </p>
                      <p className="text-base font-bold text-[#FBF9F5]">
                        Built for Reliability
                      </p>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#2C4B75] bg-[#112138]/90 text-[#E06D4B] backdrop-blur-xs">
                      <Wrench className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <ul className="space-y-3 text-xs text-[#EDE8E0] sm:text-sm">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E06D4B]" />
                      <span>Upfront base rates with zero surprise dispatch markups</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E06D4B]" />
                      <span>Admin-vetted providers with verified ratings &amp; job history</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E06D4B]" />
                      <span>2-hour arrival windows with automatic overlap prevention</span>
                    </li>
                  </ul>

                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-[#2C4B75] bg-[#112138] p-3 text-center">
                    <div>
                      <p className="text-lg font-bold text-[#FBF9F5] tabular-nums">5</p>
                      <p className="text-[11px] text-[#EDE8E0]/80">Daily Slots</p>
                    </div>
                    <div className="border-x border-[#2C4B75]">
                      <p className="text-lg font-bold text-[#5EEAD4] tabular-nums">100%</p>
                      <p className="text-[11px] text-[#EDE8E0]/80">Vetted Pros</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-[#FDE68A] tabular-nums">5.0★</p>
                      <p className="text-[11px] text-[#EDE8E0]/80">Review System</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Featured Services Preview */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1E4E8C]">
                Live Marketplace Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1917]">
                Featured Home Services
              </h2>
            </div>
            <Link
              href={catalogHeaderCta.href}
              className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-[#E4DDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1D3557] hover:border-[#BBD0EA] hover:bg-[#EDF2F9] sm:self-auto"
            >
              {catalogHeaderCta.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-44 rounded-2xl border border-[#E4DDD0]" />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="material-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-[#1C1917]">
                Explore our full catalog of home services
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                Cleaning, plumbing, electrical, AC maintenance, and carpentry ready to book.
              </p>
              <Link
                href={catalogHeaderCta.href}
                className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl border border-transparent bg-[#E85D04] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C84B00]"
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
              {featured.map((svc, idx) => (
                <Link
                  key={svc.id}
                  href={cardActionMeta.href}
                  style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                  className="material-card material-card-hover animate-fade-up group flex flex-col justify-between overflow-hidden rounded-2xl"
                >
                  <div>
                    <div className="relative h-40 w-full overflow-hidden bg-[#F3EFE6]">
                      <img
                        src={getServiceImage(svc.name, svc.category)}
                        alt={`${svc.name} — ${svc.category}`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D3557]/55 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 left-3 rounded-lg border border-white/25 bg-[#1D3557]/85 px-2.5 py-1 text-[11px] font-semibold text-[#FBF9F5] backdrop-blur-xs">
                        {svc.category}
                      </span>
                    </div>

                    <div className="p-5 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
                        {svc.avgRating != null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#1C1917] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#B45309] text-[#B45309]" />
                            {svc.avgRating}
                            {svc.reviewCount ? (
                              <span className="font-normal text-[#78716C]">
                                ({svc.reviewCount})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#78716C]">Featured</span>
                        )}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {svc.durationMinutes} min
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-[#1C1917] transition group-hover:text-[#1D3557]">
                        {svc.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#44403C]">
                        {svc.description}
                      </p>
                    </div>
                  </div>

                  <div className="m-5 mb-5 mt-4 flex items-center justify-between border-t border-[#E4DDD0] pt-3.5">
                    <div>
                      <p className="text-[11px] text-[#78716C]">Starting at</p>
                      <p className="text-lg font-bold text-[#1C1917] tabular-nums">
                        ${svc.basePrice}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E85D04] transition group-hover:translate-x-0.5 group-hover:text-[#C84B00]">
                      {cardActionMeta.label} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 3-Step How ServeFlow Works */}
        <section className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E4E8C]">
              Simple Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1917]">
              How ServeFlow Works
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
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D3557] text-[#E06D4B]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold tracking-widest text-[#78716C] tabular-nums">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#1C1917]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#44403C]">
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
