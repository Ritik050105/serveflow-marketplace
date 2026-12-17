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
  customer?: { name: string };
}

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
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
    description?: string;
    basePrice: number;
    durationMinutes: number;
  };
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  provider: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    specialty: string | null;
    avgRating?: number | null;
    completedJobs?: number;
  } | null;
  review: ReviewItem | null;
}
