export type Role = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
export type ProviderStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';
export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  providerStatus: ProviderStatus;
  specialty: string | null;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  durationMinutes: number;
  isActive: boolean;
  createdAt: string;
  _count?: { bookings: number };
}

export interface ProviderSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  providerStatus: ProviderStatus;
  specialty: string | null;
  createdAt: string;
  totalJobs: number;
  completedJobs: number;
  avgRating: number | null;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  totalBookings: number;
  completedBookings: number;
  totalSpent: number;
  lastBookedDate: string | null;
}

export interface BookingItem {
  id: string;
  customerId: string;
  providerId: string | null;
  serviceId: string;
  address: string;
  notes: string | null;
  scheduledDate: string;
  timeSlot: string;
  status: BookingStatus;
  totalPrice: number;
  createdAt: string;
  service: { id: string; name: string; category: string; basePrice: number };
  customer: { id: string; name: string; email: string; phone: string | null };
  provider: { id: string; name: string; email: string; phone: string | null } | null;
  review: { id: string; rating: number; comment: string; createdAt: string } | null;
}

export interface CategoryStat {
  category: string;
  bookings: number;
  revenue: number;
}

export interface RecentReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  customer: { name: string };
  booking: {
    service: { name: string; category: string };
    provider: { name: string } | null;
  };
}

export interface AdminMetrics {
  totalUsers: number;
  totalCustomers: number;
  totalProviders: number;
  activeProviders: number;
  pendingProviders: number;
  suspendedProviders: number;
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  bookingsByStatus: Record<BookingStatus, number>;
  completedRevenue: number;
  categoryStats?: CategoryStat[];
  recentReviews?: RecentReviewItem[];
}
