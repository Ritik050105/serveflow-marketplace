import { Wrench } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function MaintenancePage() {
  return (
    <ErrorStateView
      code="503"
      badge="Scheduled Maintenance"
      title="We're tuning the engine."
      description="Mender is performing a brief infrastructure upgrade to keep scheduling and real-time diagnostics snappy. Please check back in a few minutes."
      accent="amber"
      icon={<Wrench className="h-7 w-7" />}
      primaryAction={{ label: 'Return Home', href: '/' }}
      secondaryAction={{ label: 'Privacy & Status Info', href: '/privacy' }}
    />
  );
}
