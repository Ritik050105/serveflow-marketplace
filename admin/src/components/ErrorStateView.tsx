'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, Compass, Home, RefreshCw, ShieldAlert } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

export interface ErrorStateViewProps {
  code: string;
  badge: string;
  title: string;
  description: string;
  accent?: 'cobalt' | 'amber' | 'danger' | 'plum';
  icon?: ReactNode;
  primaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    href: string;
  };
  referenceId?: string;
  extra?: ReactNode;
}

const ACCENT_MAP = {
  cobalt: {
    pill: 'border-[#BFCBFF] bg-[#ECEFFF] text-[#1834D9]',
    ring: 'border-[#2244FF]/30 bg-[#ECEFFF] text-[#2244FF]',
    num: 'text-[#2244FF]',
  },
  amber: {
    pill: 'border-[#EAD09C] bg-[#FEF6E6] text-[#854D0E]',
    ring: 'border-[#A86207]/30 bg-[#FEF6E6] text-[#854D0E]',
    num: 'text-[#A86207]',
  },
  danger: {
    pill: 'border-[#F5C2CD] bg-[#FFF0F3] text-[#C2183A]',
    ring: 'border-[#C2183A]/30 bg-[#FFF0F3] text-[#C2183A]',
    num: 'text-[#C2183A]',
  },
  plum: {
    pill: 'border-[#CDB8CB] bg-[#F4EDF3] text-[#2A1228]',
    ring: 'border-[#2A1228]/25 bg-[#F4EDF3] text-[#2A1228]',
    num: 'text-[#2A1228]',
  },
};

export function ErrorStateView({
  code,
  badge,
  title,
  description,
  accent = 'cobalt',
  icon,
  primaryAction,
  secondaryAction = { label: 'Explore Services', href: '/explore' },
  referenceId,
  extra,
}: ErrorStateViewProps) {
  const styles = ACCENT_MAP[accent];

  return (
    <PortalShell>
      <div className="mx-auto flex min-h-[68vh] max-w-2xl flex-col items-center justify-center py-10">
        <div className="bento-card card-spotlight animate-fade-up w-full rounded-3xl p-8 text-center sm:p-12">
          <div
            className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border shadow-xs ₹${styles.ring}`}
          >
            {icon ?? <ShieldAlert className="h-7 w-7" />}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ₹${styles.pill}`}
          >
            {badge}
          </span>

          <p className={`font-editorial mt-4 text-6xl font-bold tracking-tight tabular-nums sm:text-7xl ₹${styles.num}`}>
            {code}
          </p>

          <h1 className="font-editorial mt-3 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
            {title}
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#473F47]">
            {description}
          </p>

          {extra ? <div className="mt-6">{extra}</div> : null}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {primaryAction ? (
              primaryAction.href ? (
                <Link
                  href={primaryAction.href}
                  data-cursor="OPEN"
                  className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  <Home className="h-3.5 w-3.5" />
                  {primaryAction.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {primaryAction.label}
                </button>
              )
            ) : (
              <Link
                href="/"
                className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
              >
                <Home className="h-3.5 w-3.5" />
                Back to Home
              </Link>
            )}

            <Link
              href={secondaryAction.href}
              className="btn-press inline-flex items-center gap-2 rounded-xl border border-[#DBD6D0] bg-white px-5 py-2.5 text-xs font-semibold text-[#171317] hover:bg-[#EFECE9]"
            >
              <Compass className="h-3.5 w-3.5 text-[#2244FF]" />
              {secondaryAction.label}
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4 border-t border-[#DBD6D0] pt-5 text-[11px] text-[#625A62]">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-[#171317]">
              <ArrowLeft className="h-3 w-3" />
              Return to Mender Home
            </Link>
            {referenceId ? (
              <span className="font-mono-num rounded-md border border-[#DBD6D0] bg-[#EFECE9] px-2 py-0.5 text-[10px]">
                Ref: {referenceId}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
