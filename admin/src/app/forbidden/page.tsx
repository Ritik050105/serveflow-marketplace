import { ShieldBan } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function ForbiddenPage() {
  return (
    <ErrorStateView
      code="403"
      badge="Access Restricted"
      title="You don't have permission here."
      description="This area is reserved for authorized roles (for example, verified service pros or platform administrators). Switch accounts or return home."
      accent="danger"
      icon={<ShieldBan className="h-7 w-7" />}
      primaryAction={{ label: 'Go to Profile', href: '/profile' }}
      secondaryAction={{ label: 'Switch Account', href: '/login' }}
    />
  );
}
