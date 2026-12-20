'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Mender Route Error]', error.digest ?? error.message);
  }, [error]);

  return (
    <ErrorStateView
      code="500"
      badge="Unexpected Application Error"
      title="Something broke on our end."
      description="A temporary issue interrupted rendering this view. Your account and bookings remain safe—try reloading or head back home."
      accent="danger"
      icon={<AlertTriangle className="h-7 w-7" />}
      primaryAction={{ label: 'Try Again', onClick: reset }}
      secondaryAction={{ label: 'Open Catalog', href: '/explore' }}
      referenceId={error.digest}
    />
  );
}
