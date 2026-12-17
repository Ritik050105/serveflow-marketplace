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
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { PortalShell } from '@/components/PortalShell';
import { apiRequest } from '@/lib/api';
import type { ServiceItem } from '@/lib/types';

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

  return (
    <PortalShell>
      <div className="space-y-12 pb-6">
        {/* Hero Section with dot-grid + ambient teal/navy glow */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md sm:p-10 lg:p-12">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-75" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-500/12 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-slate-900/8 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <BrandLogo size="md" showSubtitle subtitle="On-Demand Home Services" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  Conflict-Guarded Scheduling
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Verified home services,{' '}
                <span className="text-teal-600">scheduled on your time.</span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Book vetted home cleaning, plumbing, electrical, AC repair, and carpentry specialists
                with transparent upfront pricing and real-time progress tracking.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/explore"
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                >
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup"
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
                >
                  <Briefcase className="h-4 w-4 text-teal-300" />
                  Join as Provider
                </Link>
                <Link
                  href="/login"
                  className="btn-press inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign In
                </Link>
              </div>
            </div>

            {/* Right Editorial Navy Highlight Card (20% Slate Navy Anchor) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-xl ring-1 ring-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                      Platform Standard
                    </p>
                    <p className="mt-0.5 text-base font-bold">Built for Reliability</p>
                  </div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                    <Wrench className="h-4 w-4" />
                  </span>
                </div>

                <ul className="mt-5 space-y-3.5 text-xs text-slate-300 sm:text-sm">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>Upfront base rates with zero surprise dispatch markups</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>Admin-vetted providers with verified ratings &amp; job history</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>2-hour arrival windows with automatic overlap prevention</span>
                  </li>
                </ul>

                <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl bg-slate-800/80 p-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-white tabular-nums">5</p>
                    <p className="text-[11px] text-slate-400">Daily Slots</p>
                  </div>
                  <div className="border-x border-slate-700">
                    <p className="text-lg font-bold text-teal-300 tabular-nums">100%</p>
                    <p className="text-[11px] text-slate-400">Vetted Pros</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-amber-300 tabular-nums">5.0★</p>
                    <p className="text-[11px] text-slate-400">Review System</p>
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
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Live Marketplace Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Featured Home Services
              </h2>
            </div>
            <Link
              href="/explore"
              className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 sm:self-auto"
            >
              Browse full catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-44 rounded-2xl border border-slate-200" />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="material-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Explore our full catalog of home services
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Cleaning, plumbing, electrical, AC maintenance, and carpentry ready to book.
              </p>
              <Link
                href="/explore"
                className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Open Service Catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((svc, idx) => (
                <Link
                  key={svc.id}
                  href="/explore"
                  style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                  className="material-card material-card-hover animate-fade-up group flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700">
                        {svc.category}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        {svc.avgRating != null && (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {svc.avgRating}
                            {svc.reviewCount ? (
                              <span className="font-normal text-slate-400">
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
                    <h3 className="mt-3 text-base font-bold text-slate-900 transition group-hover:text-teal-700">
                      {svc.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {svc.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <div>
                      <p className="text-[11px] text-slate-400">Starting at</p>
                      <p className="text-lg font-bold text-slate-900 tabular-nums">
                        ${svc.basePrice}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition group-hover:translate-x-0.5">
                      Book now <ArrowRight className="h-3.5 w-3.5" />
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
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Simple Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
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
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-teal-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold tracking-widest text-slate-300 tabular-nums">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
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
