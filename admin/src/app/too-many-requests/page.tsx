'use client';

import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function TooManyRequestsPage() {
  const [seconds, setSeconds] = useState(30);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);

  return (
    <ErrorStateView
      code="429"
      badge="Rate Limit Guard"
      title="Too many requests—take a breather."
      description="Our security shield temporarily paused rapid requests from this browser to protect Mender from automated abuse. You can retry shortly."
      accent="amber"
      icon={<Timer className="h-7 w-7" />}
      primaryAction={{
        label: seconds > 0 ? `Retry in ₹${seconds}s` : 'Retry Now',
        href: '/',
      }}
      secondaryAction={{ label: 'Explore Services', href: '/explore' }}
      extra={
        <div className="mx-auto max-w-xs space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE9]">
            <div
              className="h-full rounded-full bg-[#A86207] transition-[width] duration-1000 ease-linear"
              style={{ width: `${Math.max(0, Math.min(100, ((30 - seconds) / 30) * 100))}%` }}
            />
          </div>
          <p className="font-mono-num text-[11px] font-semibold text-[#625A62]">
            {seconds > 0 ? `Cooldown remaining: ₹${seconds}s` : 'Cooldown cleared — ready to continue'}
          </p>
        </div>
      }
    />
  );
}
