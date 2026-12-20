import { LockKeyhole } from 'lucide-react';
import { ErrorStateView } from '@/components/ErrorStateView';

export default function UnauthorizedPage() {
  return (
    <ErrorStateView
      code="401"
      badge="Authentication Required"
      title="Please sign in to continue."
      description="Your encrypted session expired or you haven't signed in yet. Authenticate to access your bookings, profile, and workbench."
      accent="plum"
      icon={<LockKeyhole className="h-7 w-7" />}
      primaryAction={{ label: 'Sign In Now', href: '/login' }}
      secondaryAction={{ label: 'Create Account', href: '/signup' }}
    />
  );
}
