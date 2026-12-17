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
  avgRating?: number | null;
  reviewCount?: number;
  bookingCount?: number;
  _count?: { bookings: number };
}

export interface ServiceReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  customer: { name: string };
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

export interface CustomerRecentBooking {
  id: string;
  status: BookingStatus;
  totalPrice: number;
  scheduledDate: string;
  timeSlot?: string;
  service?: { name: string; category?: string };
  serviceName?: string;
  category?: string;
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
  recentBookings?: CustomerRecentBooking[];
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
  service: {
    id: string;
    name: string;
    category: string;
    basePrice: number;
    durationMinutes?: number;
  };
  customer: { id: string; name: string; email: string; phone: string | null };
  provider: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    specialty?: string | null;
    avgRating?: number | null;
    completedJobs?: number;
  } | null;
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

export interface TopProviderItem {
  id: string;
  name: string;
  specialty: string | null;
  completedJobs: number;
  totalJobs?: number;
  avgRating: number | null;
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
  topProviders?: TopProviderItem[];
}
