'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function OfflinePage() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOn = () => setOnline(true);
    const goOff = () => setOnline(false);
    window.addEventListener('online', goOn);
    window.addEventListener('offline', goOff);
    return () => {
      window.removeEventListener('online', goOn);
      window.removeEventListener('offline', goOff);
    };
  }, []);

  return (
    <ErrorStateView
      code={online ? 'OK' : 'OFFLINE'}
      badge={online ? 'Connection Restored' : 'Network Unavailable'}
      title={online ? "You're back online!" : 'No internet connection detected.'}
      description={
        online
          ? 'Your connection returned cleanly. Reload to sync the latest schedules and live availability.'
          : "We couldn't reach Mender servers. Check your Wi-Fi or mobile data and retry when connected."
      }
      accent={online ? 'cobalt' : 'amber'}
      icon={online ? <Wifi className="h-7 w-7" /> : <WifiOff className="h-7 w-7" />}
      primaryAction={{
        label: 'Reconnect & Reload',
        onClick: () => window.location.reload(),
      }}
      secondaryAction={{ label: 'Return Home', href: '/' }}
    />
  );
}
