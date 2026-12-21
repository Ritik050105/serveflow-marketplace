'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Clock,
  Compass,
  Droplets,
  Eye,
  Hammer,
  Home,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  HomeEcosystem3DCanvas,
  type CameraPresetId,
  type TimeOfDayMode,
  type TradeZoneId,
} from '@/components/HomeEcosystem3DCanvas';
import { getUiPrefs, PREFS_CHANGED_EVENT } from '@/lib/consent';

interface ZoneMeta {
  id: TradeZoneId;
  label: string;
  category: string;
  liveMetric: string;
  serviceTitle: string;
  startingPrice: string;
  summary: string;
  icon: typeof Wind;
}

const TRADE_ZONES: ZoneMeta[] = [
  {
    id: 'ac',
    label: 'AC & Climate',
    category: 'AC Repair',
    liveMetric: '21.5°C · Cool Airflow On',
    serviceTitle: 'AC Gas Refill & Condenser Tune-Up',
    startingPrice: '₹99',
    summary:
      'Dual indoor split evaporator + spinning exterior condenser fan with real-time cool airflow simulation.',
    icon: Wind,
  },
  {
    id: 'plumbing',
    label: 'Bath & Shower',
    category: 'Plumbing',
    liveMetric: '42 PSI · Rain Shower Active',
    serviceTitle: 'Tap, Sink & Rain Shower Calibration',
    startingPrice: '₹35',
    summary:
      'Walk-in glass shower enclosure with live falling droplets, copper supply risers, and vessel sink.',
    icon: Droplets,
  },
  {
    id: 'electrical',
    label: 'Power & Fan',
    category: 'Electrician',
    liveMetric: '238W · Fan + Breaker Normal',
    serviceTitle: 'Ceiling Fan, Smart Panel & Conduit',
    startingPrice: '₹39',
    summary:
      'Spinning 3-blade walnut ceiling fan, smart thermostat telemetry, and recessed copper electrical panel.',
    icon: Zap,
  },
  {
    id: 'cleaning',
    label: 'Living & Floor',
    category: 'Home Cleaning',
    liveMetric: 'Robovac Patrol · HEPA Active',
    serviceTitle: 'Deep Home & Upholstery Cleaning',
    startingPrice: '₹45',
    summary:
      'Watch the autonomous lidar robotic vacuum patrol the sunlit oak parquet alongside the linen lounge.',
    icon: Sparkles,
  },
  {
    id: 'carpentry',
    label: 'Wood & Deck',
    category: 'Carpentry',
    liveMetric: 'Custom Millwork & Cedar Deck',
    serviceTitle: 'Custom Shelving, Deck & Doors',
    startingPrice: '₹55',
    summary:
      'Bespoke walnut wall bookcase, living sideboard, and exterior cedar lounge deck built to measure.',
    icon: Hammer,
  },
];

function formatHourClock(hourDecimal: number): string {
  const h = Math.floor(((hourDecimal % 24) + 24) % 24);
  const m = Math.floor((hourDecimal - Math.floor(hourDecimal)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function HomeEcosystem3DSection() {
  const [activeZone, setActiveZone] = useState<TradeZoneId | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>('live');
  const [liveSystemsActive, setLiveSystemsActive] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const syncPrefs = () => {
      const prefs = getUiPrefs();
      setReducedMotion(prefs.reducedMotion);
      if (prefs.reducedMotion) {
        setAutoRotate(false);
      }
    };
    syncPrefs();
    window.addEventListener(PREFS_CHANGED_EVENT, syncPrefs);
    return () => window.removeEventListener(PREFS_CHANGED_EVENT, syncPrefs);
  }, []);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomStep, setZoomStep] = useState(0);
  const [clockReadout, setClockReadout] = useState('Live');
  const [nightLightsOn, setNightLightsOn] = useState(false);

  const selectedMeta = TRADE_ZONES.find((z) => z.id === activeZone) ?? null;

  const selectPreset = (preset: CameraPresetId) => {
    setActiveZone(null);
    setCameraPreset(preset);
    if (preset !== 'overview') {
      setAutoRotate(false);
    }
  };

  return (
    <section className="glass-dark relative overflow-hidden rounded-3xl border border-[#4B2748] p-5 text-[#F9F8F6] shadow-[0_24px_60px_-28px_rgba(20,8,20,0.68)] sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#4B2748] bg-[#170816]/85 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#F5BE3B] uppercase">
            <span className="flow-live-dot h-2 w-2 rounded-full bg-[#34D399]" />
            Real-Time Residence &amp; Courtyard Simulation
          </div>
          <h2 className="mt-2 font-editorial text-2xl font-normal tracking-tight text-white sm:text-3xl">
            Live Inside-Out Property Twin
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-[#D8C7D6] sm:text-sm">
            Explore an authentic landscaped home reacting in real time to sun elevation, interior climate,
            running water, and autonomous maintenance. Click any trade beacon or switch perspectives below.
          </p>
        </div>

        {/* Viewport & Camera Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[#4B2748] bg-[#170816] text-xs">
            <button
              type="button"
              onClick={() => setZoomStep((s) => (s > 0 ? s + 1 : 1))}
              title="Zoom in"
              aria-label="Zoom in"
              className="px-2 py-1.5 text-[#D8C7D6] transition hover:bg-[#3A1B38] hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomStep((s) => (s < 0 ? s - 1 : -1))}
              title="Zoom out"
              aria-label="Zoom out"
              className="border-x border-[#4B2748] px-2 py-1.5 text-[#D8C7D6] transition hover:bg-[#3A1B38] hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveZone(null);
                setCameraPreset('overview');
                setResetSignal((n) => n + 1);
              }}
              title="Reset view"
              aria-label="Reset property view"
              className="px-2 py-1.5 text-[#D8C7D6] transition hover:bg-[#3A1B38] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLiveSystemsActive((v) => !v)}
            className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ₹${
              liveSystemsActive
                ? 'border-[#34D399]/50 bg-[#0F5C48]/40 text-[#8EE5CB]'
                : 'border-[#4B2748] bg-[#170816] text-[#D8C7D6] hover:bg-[#3A1B38]'
            }`}
          >
            {liveSystemsActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {liveSystemsActive ? 'Systems Live' : 'Paused'}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ₹${
              autoRotate
                ? 'border-[#2244FF] bg-[#2244FF] text-white'
                : 'border-[#4B2748] bg-[#170816] text-[#D8C7D6] hover:bg-[#3A1B38]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            {autoRotate ? 'Orbit On' : 'Orbit Off'}
          </button>
        </div>
      </div>

      {/* Real-Time Sun / Perspective / Zone Selector Bar */}
      <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Trade Beacons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {TRADE_ZONES.map((z) => {
            const Icon = z.icon;
            const active = activeZone === z.id;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setActiveZone(active ? null : z.id)}
                className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ₹${
                  active
                    ? 'border border-[#F5BE3B] bg-[#F5BE3B] text-[#171317] shadow-sm'
                    : 'border border-[#4B2748] bg-[#170816]/85 text-[#D8C7D6] hover:bg-[#3A1B38] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {z.label}
              </button>
            );
          })}
        </div>

        {/* Camera Perspectives + Real-Time Sun Modes */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[#4B2748] bg-[#170816]/90 p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'overview', label: 'Property', icon: Home },
                { id: 'curb', label: 'Street Curb', icon: Eye },
                { id: 'interior', label: 'Living Eye', icon: Compass },
              ] as const
            ).map((p) => {
              const PIcon = p.icon;
              const isSelected = !activeZone && cameraPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ₹${
                    isSelected
                      ? 'bg-[#2244FF] text-white'
                      : 'text-[#D8C7D6] hover:text-white'
                  }`}
                >
                  <PIcon className="h-3 w-3" />
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-xl border border-[#4B2748] bg-[#170816]/90 p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'live', label: `Live ₹${clockReadout}`, icon: Clock },
                { id: 'morning', label: 'AM', icon: Sunrise },
                { id: 'afternoon', label: 'Noon', icon: Sun },
                { id: 'dusk', label: 'Dusk', icon: Sunset },
                { id: 'night', label: 'Night', icon: Moon },
              ] as const
            ).map((tm) => {
              const TIcon = tm.icon;
              const active = timeMode === tm.id;
              return (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => setTimeMode(tm.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ₹${
                    active
                      ? 'bg-[#F5BE3B] text-[#171317]'
                      : 'text-[#D8C7D6] hover:text-white'
                  }`}
                >
                  <TIcon className="h-3 w-3" />
                  {tm.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 12-Col Responsive Split: 8-Col Live World Canvas + 4-Col Real-Time Telemetry & Trade Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="h-[420px] sm:h-[470px] lg:col-span-8">
          <HomeEcosystem3DCanvas
            activeZone={activeZone}
            cameraPreset={cameraPreset}
            timeMode={timeMode}
            liveSystemsActive={liveSystemsActive}
            onSelectZone={setActiveZone}
            autoRotate={autoRotate}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            zoomStep={zoomStep}
            onTelemetryTick={(hr, isNight) => {
              setClockReadout(formatHourClock(hr));
              setNightLightsOn(isNight);
            }}
          />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#4B2748] bg-[#170816]/92 p-5 lg:col-span-4">
          {selectedMeta ? (
            <div className="animate-fade-up space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B2748] bg-[#2A1228] px-2.5 py-1 text-xs font-semibold text-[#F5BE3B]">
                  <selectedMeta.icon className="h-3.5 w-3.5" />
                  {selectedMeta.category}
                </span>
                <span className="font-mono-num text-sm font-bold text-white">
                  From {selectedMeta.startingPrice}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">{selectedMeta.serviceTitle}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D8C7D6]">{selectedMeta.summary}</p>
              </div>

              <div className="rounded-xl border border-[#4B2748] bg-[#2A1228]/70 p-3 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-[#8EE5CB]">
                  <Activity className="h-3.5 w-3.5" />
                  Live Telemetry
                </p>
                <p className="mt-1 font-mono-num text-sm font-bold text-white">{selectedMeta.liveMetric}</p>
                <p className="mt-1 text-[11px] text-[#D8C7D6]">
                  2-hour guarded slot · Verified specialist · Instant booking
                </p>
              </div>

              <div className="flex gap-2">
                <Link
                  href={`/explore?category=${encodeURIComponent(selectedMeta.category)}`}
                  className="btn-press btn-sheen group inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2244FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  Book {selectedMeta.category}
                  <ArrowRight className="arrow-slide h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveZone(null)}
                  className="btn-press inline-flex items-center justify-center rounded-xl border border-[#4B2748] bg-[#2A1228] px-3.5 py-2.5 text-xs font-semibold text-[#D8C7D6] hover:bg-[#3A1B38] hover:text-white"
                >
                  Yard View
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#F5BE3B] uppercase">
                  Live Environmental Sensors
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">Real-Time Home Telemetry</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#D8C7D6]">
                  Natural lawn &amp; paver approach synced to real solar azimuth ({clockReadout}), automated
                  evening courtyard bollards ({nightLightsOn ? 'ON' : 'Standby'}), patrolling robovac,
                  cool AC plume, and active rain shower.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-[#4B2748] bg-[#2A1228]/65 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Climate Loop</p>
                  <p className="mt-0.5 font-mono-num font-bold text-white">
                    {liveSystemsActive ? '21.5°C Cool' : 'Idle'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#4B2748] bg-[#2A1228]/65 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Water Pressure</p>
                  <p className="mt-0.5 font-mono-num font-bold text-white">
                    {liveSystemsActive ? '42 PSI Flow' : 'Valve Shut'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#4B2748] bg-[#2A1228]/65 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Yard Lighting</p>
                  <p className="mt-0.5 font-mono-num font-bold text-white">
                    {nightLightsOn ? 'Evening Bollards ON' : 'Natural Sun'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#4B2748] bg-[#2A1228]/65 p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#D8C7D6]">Floor Bot</p>
                  <p className="mt-0.5 font-mono-num font-bold text-white">
                    {liveSystemsActive ? 'Patrolling' : 'Docked'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#4B2748] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D8C7D6]">
                  Inspect a Home System
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {TRADE_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setActiveZone(z.id)}
                      className="flex items-center justify-between rounded-xl border border-[#4B2748] bg-[#2A1228]/60 px-3 py-1.5 text-left text-xs transition hover:border-[#F5BE3B]/60 hover:bg-[#3A1B38]"
                    >
                      <span className="font-semibold text-white">{z.category}</span>
                      <span className="font-mono-num text-[11px] text-[#F5BE3B]">
                        {z.startingPrice} →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <p className="mt-4 border-t border-[#4B2748] pt-3 text-[11px] text-[#D8C7D6]">
            Drag to orbit · Scroll to zoom · Switch between Daylight, Dusk, &amp; Night in real time
          </p>
        </div>
      </div>
    </section>
  );
}
