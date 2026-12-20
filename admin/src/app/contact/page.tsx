'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

const COVERAGE_ZONES = [
  'Willowbrook District',
  'Harborview Quarter',
  'Cedarcrest Park',
  'Northbridge Commons',
  'Meadowlark Row',
  'Brookside Heights',
  'Alderwood East',
  'Pinecrest West',
];

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Booking & Scheduling');
  const [message, setMessage] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const ticketId = `MND-${Date.now().toString().slice(-6)}`;
    setSubmittedRef(ticketId);
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
  }

  return (
    <PortalShell>
      <div className="space-y-6 pb-10">
        <section className="bento-card rounded-3xl p-7 sm:p-9">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2A1228]">
            <MessageSquare className="h-3.5 w-3.5 text-[#2244FF]" />
            Support &amp; Dispatch Desk
          </span>
          <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-[#171317] sm:text-4xl">
            Contact Mender
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#473F47]">
            Need help reaching an assigned technician, escalating an urgent SLA ticket, or joining
            Mender as a verified provider? Reach us below.
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 5 Cols: Contact Details, Hours & Coverage */}
          <div className="space-y-4 lg:col-span-5">
            <div className="bento-card space-y-4 rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#171317]">Direct Channels</h2>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFF] text-[#2244FF]">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#171317]">Dispatch &amp; Support Line</p>
                  <p className="font-mono-num text-xs text-[#473F47]">+1-800-555-0199</p>
                  <p className="text-[11px] text-[#625A62]">Priority routing for 2h Emergency tickets</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4EDF3] text-[#2A1228]">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#171317]">Support Email</p>
                  <p className="font-mono-num text-xs text-[#473F47]">support@mender.local</p>
                  <p className="text-[11px] text-[#625A62]">Typical response under 2 business hours</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF6E6] text-[#854D0E]">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#171317]">Operating Hours</p>
                  <p className="text-xs text-[#473F47]">Mon – Sun · 07:00 – 21:00</p>
                  <p className="text-[11px] text-[#625A62]">Same-day windows available across active zones</p>
                </div>
              </div>
            </div>

            <div className="bento-card rounded-2xl p-6">
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#171317]">
                <MapPin className="h-4 w-4 text-[#2244FF]" />
                Active Service Zones
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {COVERAGE_ZONES.map((z) => (
                  <span
                    key={z}
                    className="rounded-lg border border-[#DBD6D0] bg-[#F9F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#473F47]"
                  >
                    {z}
                  </span>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#625A62]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F5C48]" />
                All inquiries are handled confidentially under our{' '}
                <Link href="/privacy" className="font-semibold text-[#1834D9] hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>

          {/* Right 7 Cols: Support Ticket Form */}
          <div className="bento-card rounded-2xl p-6 sm:p-7 lg:col-span-7">
            <h2 className="text-base font-bold text-[#171317]">Send a Support Inquiry</h2>
            <p className="mt-1 text-xs text-[#625A62]">
              Share your booking details or question and receive an instant reference ticket ID.
            </p>

            {submittedRef ? (
              <div className="animate-fade-up mt-6 rounded-2xl border border-[#B5DBD0] bg-[#E9F5F1] p-6 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#0F5C48]" />
                <p className="mt-2 text-sm font-bold text-[#0F5C48]">Inquiry Received</p>
                <p className="mt-1 text-xs text-[#473F47]">
                  Reference Ticket:{' '}
                  <span className="font-mono-num font-bold text-[#171317]">{submittedRef}</span>
                </p>
                <p className="mt-1 text-[11px] text-[#625A62]">
                  Our dispatch team will follow up via your preferred contact channel.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="btn-press mt-4 rounded-xl border border-[#B5DBD0] bg-white px-4 py-2 text-xs font-semibold text-[#0F5C48] hover:bg-[#EFECE9]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#171317]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden focus:border-[#2244FF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#171317]">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1-555-0199"
                      className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden focus:border-[#2244FF]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#171317]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden focus:border-[#2244FF]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#171317]">
                      Topic
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden focus:border-[#2244FF]"
                    >
                      <option>Booking &amp; Scheduling</option>
                      <option>Urgent SLA Escalation</option>
                      <option>Billing &amp; Warranty</option>
                      <option>Provider Onboarding</option>
                      <option>Privacy &amp; Account Security</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#171317]">
                    How can we help?
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your booking ID, address landmark, or issue details..."
                    className="w-full rounded-xl border border-[#797279] bg-white px-3.5 py-2 text-sm text-[#171317] outline-hidden focus:border-[#2244FF]"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-press btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#2244FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Support Inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
