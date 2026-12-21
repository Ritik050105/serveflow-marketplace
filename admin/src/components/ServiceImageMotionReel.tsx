'use client';

import Link from 'next/link';
import { ArrowUpRight, Camera, Sparkles } from 'lucide-react';

interface MotionGalleryItem {
  src: string;
  title: string;
  category: string;
  metric: string;
}

const ROW_TOP: MotionGalleryItem[] = [
  {
    src: '/images/hero-home.jpg',
    title: 'Whole-Home Diagnostics',
    category: 'Home Cleaning',
    metric: 'Verified pros',
  },
  {
    src: '/images/svc-ac-foam.jpg',
    title: 'AC Foam-Jet Deep Clean',
    category: 'AC Repair',
    metric: '90-day warranty',
  },
  {
    src: '/images/cat-plumbing.jpg',
    title: 'Leak & Valve Precision',
    category: 'Plumbing',
    metric: '2-hr window',
  },
  {
    src: '/images/cat-electrical.jpg',
    title: 'Breaker & Wiring Audits',
    category: 'Electrician',
    metric: 'Licensed techs',
  },
  {
    src: '/images/cat-carpentry.jpg',
    title: 'Custom Joinery & Doors',
    category: 'Carpentry',
    metric: 'Measured fit',
  },
];

const ROW_BOTTOM: MotionGalleryItem[] = [
  {
    src: '/images/svc-sofa-cleaning.jpg',
    title: 'Upholstery Steam Extraction',
    category: 'Home Cleaning',
    metric: 'Safe solvents',
  },
  {
    src: '/images/svc-ceiling-fan.jpg',
    title: 'Ceiling Fan & Luminaire',
    category: 'Electrician',
    metric: 'Balanced mount',
  },
  {
    src: '/images/svc-drain-unclog.jpg',
    title: 'Hydro Drain Unclogging',
    category: 'Plumbing',
    metric: 'Zero mess',
  },
  {
    src: '/images/cat-ac.jpg',
    title: 'Condenser Gas Calibration',
    category: 'AC Repair',
    metric: 'Pressure tested',
  },
  {
    src: '/images/cat-cleaning.jpg',
    title: 'Move-In Deep Turnover',
    category: 'Home Cleaning',
    metric: 'Checklist backed',
  },
];

function ReelCard({ item }: { item: MotionGalleryItem }) {
  return (
    <Link
      href={`/explore?category=${encodeURIComponent(item.category)}`}
      data-cursor="EXPLORE"
      className="card-spotlight group relative flex h-44 w-72 shrink-0 overflow-hidden rounded-2xl border border-[#DBD6D0] bg-[#170816] sm:h-48 sm:w-80"
    >
      <img
        src={item.src}
        alt={`${item.title} — ₹${item.category}`}
        loading="lazy"
        decoding="async"
        className="ken-burns-hover h-full w-full object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-110 group-hover:opacity-100"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120813]/90 via-[#120813]/25 to-transparent" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
        <span className="rounded-md bg-[#120813]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F9F8F6]">
          {item.category}
        </span>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#120813]/70 text-white transition-transform duration-300 group-hover:rotate-12 group-hover:bg-[#2244FF]">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 p-3.5">
        <p className="text-sm font-bold text-white transition-transform duration-300 group-hover:-translate-y-0.5">
          {item.title}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-[#D8C7D6]">{item.metric}</p>
      </div>
    </Link>
  );
}

export function ServiceImageMotionReel() {
  return (
    <section
      className="overflow-hidden rounded-3xl border border-[#DBD6D0] bg-white py-7 sm:py-9"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '460px' }}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 px-6 sm:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CDB8CB] bg-[#F4EDF3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2A1228]">
            <Camera className="h-3.5 w-3.5 text-[#2244FF]" />
            Fieldwork Motion Gallery
          </span>
          <h2 className="font-editorial mt-2 text-2xl font-semibold tracking-tight text-[#171317] sm:text-3xl">
            Craftsmanship in motion, every visit.
          </h2>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#625A62]">
          <Sparkles className="h-3.5 w-3.5 text-[#2244FF]" />
          Hover any reel to pause &amp; inspect
        </p>
      </div>

      {/* Dual-direction smooth GPU-composited image marquee */}
      <div className="marquee-mask space-y-4">
        <div className="marquee-track flex w-max gap-4 px-2">
          {[...ROW_TOP, ...ROW_TOP].map((item, idx) => (
            <ReelCard key={`top-${idx}-${item.src}`} item={item} />
          ))}
        </div>

        <div className="marquee-track-reverse flex w-max gap-4 px-2">
          {[...ROW_BOTTOM, ...ROW_BOTTOM].map((item, idx) => (
            <ReelCard key={`bot-${idx}-${item.src}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
