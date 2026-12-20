import { Compass } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function NotFound() {
  return (
    <ErrorStateView
      code="404"
      badge="Page Not Found"
      title="We couldn't find that address."
      description="The page you requested may have been moved, renamed, or no longer exists on Mender. Jump back to the catalog or head home."
      accent="cobalt"
      icon={<Compass className="h-7 w-7" />}
      primaryAction={{ label: 'Return Home', href: '/' }}
      secondaryAction={{ label: 'Browse Services', href: '/explore' }}
    />
  );
}
