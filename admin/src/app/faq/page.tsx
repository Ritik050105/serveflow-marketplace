'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle, MessageSquare, Search } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

interface FaqItem {
  category: string;
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Booking & Slots',
    q: 'How do 2-hour arrival windows and conflict guards work?',
    a: 'Every service uses standardized 2-hour windows (09:00–11:00 through 18:00–20:00). Both the backend and Provider Workbench automatically prevent overlapping active bookings and duplicate slot requests.',
  },
  {
    category: 'SLA & Ticket Time',
    q: 'What do the 24h Standard, 6h Urgent, and 2h Emergency SLA windows mean?',
    a: 'When submitting a booking ticket, you pick the resolution priority you need. Mender stamps an exact SLA deadline on your booking and displays a live countdown badge for you, your assigned pro, and Admin operations.',
  },
  {
    category: 'Reaching You',
    q: 'Why does Mender ask for a direct phone, alternate phone, and landmark?',
    a: 'Providing your direct mobile number, optional backup contact, flat/floor/gate code, and preferred channel (Call, WhatsApp, or SMS) helps verified technicians reach you quickly without missed arrivals or delayed gate access.',
  },
  {
    category: 'Pricing & Warranty',
    q: 'Are base prices transparent and is workmanship covered?',
    a: 'Yes. Base rates are shown upfront before confirming a slot. Completed services carry category-specific workmanship coverage (30–90 days depending on the trade) detailed in the Service Quick View and Terms page.',
  },
  {
    category: 'Cancellations',
    q: 'Can I cancel a booking if my plans change?',
    a: 'Customers can cancel directly from My Bookings at zero fee while a request is still in PENDING status. Once a specialist accepts or starts work, contact support via the Contact page for dispatch assistance.',
  },
  {
    category: 'Providers & Safety',
    q: 'How are service providers vetted before entering my home?',
    a: 'Every provider registers with their trade specialty and remains in PENDING status until reviewed and approved by Operations. You can view ratings and completed job history directly on assigned bookings.',
  },
  {
    category: 'Security & Privacy',
    q: 'How does Mender protect my account and personal contact info?',
    a: 'Authentication uses HttpOnly AES-256-GCM encrypted cookies with double-submit CSRF protection, scrypt password hashing, strict rate limiting, and role-based access control. Review full details on our Privacy & Encryption page.',
  },
  {
    category: 'Reviews',
    q: 'When can I submit a rating and feedback?',
    a: 'Once a provider marks your job COMPLETED, a Rate & Review button appears on My Bookings allowing a 1–5 star rating and comment tied to that verified booking.',
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl space-y-6 pb-10">
        <section className="bento-card rounded-3xl p-7 sm:p-9">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFCBFF] bg-[#ECEFFF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1834D9]">
            <HelpCircle className="h-3.5 w-3.5" />
            Help Center &amp; FAQ
          </span>
          <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-[#171317] sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-[#473F47]">
            Quick answers on booking slots, SLA resolution windows, contact details, warranties,
            cancellations, and account security.
          </p>

          <div className="relative mt-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#625A62]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions (e.g., SLA, phone, cancel, warranty, cookies)..."
              className="w-full rounded-xl border border-[#797279] bg-white py-2.5 pl-10 pr-4 text-sm text-[#171317] outline-hidden placeholder:text-[#625A62] focus:border-[#2244FF]"
            />
          </div>
        </section>

        <section className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bento-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-[#171317]">No matching questions found.</p>
              <p className="mt-1 text-xs text-[#625A62]">
                Try a different keyword or message our support desk directly.
              </p>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="bento-card overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#EFECE9]/60"
                  >
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2244FF]">
                        {item.category}
                      </span>
                      <p className="mt-0.5 text-sm font-bold text-[#171317]">{item.q}</p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#625A62] transition-transform duration-200 ₹${
                        isOpen ? 'rotate-180 text-[#2244FF]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#DBD6D0] bg-[#F9F8F6] px-5 py-4 text-xs leading-relaxed text-[#473F47]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        <section className="bento-card flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#171317]">Still have a question?</p>
            <p className="text-xs text-[#625A62]">
              Our support team responds daily from 07:00 to 21:00 with priority triage for active
              bookings.
            </p>
          </div>
          <Link
            href="/contact"
            className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Contact Support
          </Link>
        </section>
      </div>
    </PortalShell>
  );
}
