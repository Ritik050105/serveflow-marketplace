import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

// Stateful in-memory Prisma store so HTTP route, middleware, RBAC, and conflict logic
// run end-to-end without requiring an external PostgreSQL daemon during CI/unit test runs.
type StoreUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone: string | null;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
  providerStatus: 'PENDING' | 'APPROVED' | 'SUSPENDED';
  specialty: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type StoreService = {
  id: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  durationMinutes: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type StoreBooking = {
  id: string;
  customerId: string;
  providerId: string | null;
  serviceId: string;
  address: string;
  notes: string | null;
  scheduledDate: string;
  timeSlot: string;
  status: 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  totalPrice: number;
  createdAt: Date;
  updatedAt: Date;
};

type StoreReview = {
  id: string;
  bookingId: string;
  customerId: string;
  rating: number;
  comment: string;
  createdAt: Date;
};

const { store, mockPrisma, resetCounter } = vi.hoisted(() => {
  const store: {
    users: StoreUser[];
    services: StoreService[];
    bookings: StoreBooking[];
    reviews: StoreReview[];
  } = {
    users: [],
    services: [],
    bookings: [],
    reviews: [],
  };

  let idCounter = 1;
  const resetCounter = () => {
    idCounter = 1;
  };
  const nextUuid = () => `00000000-0000-4000-8000-${String(idCounter++).padStart(12, '0')}`;

  function pickSelect<T extends Record<string, any>>(row: T, select?: Record<string, boolean>) {
    if (!select) return { ...row };
    const out: Record<string, any> = {};
    for (const key of Object.keys(select)) {
      if (select[key]) out[key] = row[key];
    }
    return out;
  }

  function hydrateBooking(b: StoreBooking, include?: Record<string, any>) {
    const result: Record<string, any> = { ...b };
    if (include?.service) {
      const svc = store.services.find((s) => s.id === b.serviceId) ?? null;
      result.service = svc ? pickSelect(svc, include.service.select) : null;
    }
    if (include?.customer) {
      const cust = store.users.find((u) => u.id === b.customerId) ?? null;
      result.customer = cust ? pickSelect(cust, include.customer.select) : null;
    }
    if (include?.provider) {
      const prov = b.providerId ? store.users.find((u) => u.id === b.providerId) ?? null : null;
      result.provider = prov ? pickSelect(prov, include.provider.select) : null;
    }
    if (include?.review) {
      result.review = store.reviews.find((r) => r.bookingId === b.id) ?? null;
    }
    return result;
  }

  function matchBookingWhere(b: StoreBooking, where: Record<string, any> = {}): boolean {
    if (where.id) {
      if (typeof where.id === 'string' && b.id !== where.id) return false;
      if (typeof where.id === 'object' && where.id.not && b.id === where.id.not) return false;
    }
    if (where.customerId && b.customerId !== where.customerId) return false;
    if ('providerId' in where && b.providerId !== where.providerId) return false;
    if (where.serviceId && b.serviceId !== where.serviceId) return false;
    if (where.scheduledDate && b.scheduledDate !== where.scheduledDate) return false;
    if (where.timeSlot && b.timeSlot !== where.timeSlot) return false;
    if (where.status) {
      if (typeof where.status === 'string' && b.status !== where.status) return false;
      if (typeof where.status === 'object') {
        if (where.status.not && b.status === where.status.not) return false;
        if (where.status.in && !where.status.in.includes(b.status)) return false;
      }
    }
    return true;
  }

  const mockPrisma: any = {
    $connect: vi.fn(async () => undefined),
    $disconnect: vi.fn(async () => undefined),
    $queryRaw: vi.fn(async () => []),
    $transaction: vi.fn(async (fn: (tx: any) => Promise<any>) => fn(mockPrisma)),
    user: {
      findUnique: vi.fn(async ({ where, select }: any) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email),
        );
        return found ? pickSelect(found, select) : null;
      }),
      findMany: vi.fn(async ({ where = {}, select }: any = {}) => {
        const rows = store.users.filter((u) => {
          if (where.role && u.role !== where.role) return false;
          if (where.providerStatus && u.providerStatus !== where.providerStatus) return false;
          return true;
        });
        return rows.map((u) => {
          const picked = pickSelect(u, select);
          if (select?.providerBookings) {
            picked.providerBookings = store.bookings
              .filter((b) => b.providerId === u.id)
              .map((b) => ({
                id: b.id,
                status: b.status,
                review: store.reviews.find((r) => r.bookingId === b.id) ?? null,
              }));
          }
          return picked;
        });
      }),
      create: vi.fn(async ({ data, select }: any) => {
        const user: StoreUser = {
          id: nextUuid(),
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          phone: data.phone ?? null,
          role: data.role ?? 'CUSTOMER',
          providerStatus: data.providerStatus ?? 'APPROVED',
          specialty: data.specialty ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.users.push(user);
        return pickSelect(user, select);
      }),
      update: vi.fn(async ({ where, data, select }: any) => {
        const idx = store.users.findIndex((u) => u.id === where.id);
        if (idx < 0) throw new Error('User not found');
        store.users[idx] = { ...store.users[idx], ...data, updatedAt: new Date() };
        return pickSelect(store.users[idx], select);
      }),
      count: vi.fn(async ({ where = {} }: any = {}) => {
        return store.users.filter((u) => {
          if (where.role && u.role !== where.role) return false;
          if (where.providerStatus && u.providerStatus !== where.providerStatus) return false;
          return true;
        }).length;
      }),
    },
    service: {
      findMany: vi.fn(async ({ where = {} }: any = {}) => {
        return store.services.filter((s) => {
          if (where.isActive !== undefined && s.isActive !== where.isActive) return false;
          if (where.category?.equals) {
            if (s.category.toLowerCase() !== where.category.equals.toLowerCase()) return false;
          }
          if (where.OR) {
            const q = where.OR[0]?.name?.contains?.toLowerCase() ?? '';
            const hit =
              s.name.toLowerCase().includes(q) ||
              s.description.toLowerCase().includes(q) ||
              s.category.toLowerCase().includes(q);
            if (!hit) return false;
          }
          return true;
        });
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        return store.services.find((s) => s.id === where.id) ?? null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const svc: StoreService = {
          id: nextUuid(),
          name: data.name,
          category: data.category,
          description: data.description,
          basePrice: data.basePrice,
          durationMinutes: data.durationMinutes,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.services.push(svc);
        return svc;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = store.services.findIndex((s) => s.id === where.id);
        if (idx < 0) throw new Error('Service not found');
        store.services[idx] = { ...store.services[idx], ...data, updatedAt: new Date() };
        return store.services[idx];
      }),
      count: vi.fn(async ({ where = {} }: any = {}) => {
        return store.services.filter((s) =>
          where.isActive !== undefined ? s.isActive === where.isActive : true,
        ).length;
      }),
    },
    booking: {
      findFirst: vi.fn(async ({ where }: any) => {
        return store.bookings.find((b) => matchBookingWhere(b, where)) ?? null;
      }),
      findUnique: vi.fn(async ({ where, include }: any) => {
        const found = store.bookings.find((b) => b.id === where.id);
        return found ? hydrateBooking(found, include) : null;
      }),
      findMany: vi.fn(async ({ where = {}, include, select }: any = {}) => {
        return store.bookings
          .filter((b) => matchBookingWhere(b, where))
          .map((b) => hydrateBooking(b, include ?? select));
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const booking: StoreBooking = {
          id: nextUuid(),
          customerId: data.customerId,
          providerId: data.providerId ?? null,
          serviceId: data.serviceId,
          address: data.address,
          notes: data.notes ?? null,
          scheduledDate: data.scheduledDate,
          timeSlot: data.timeSlot,
          status: data.status ?? 'PENDING',
          totalPrice: data.totalPrice,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.bookings.push(booking);
        return hydrateBooking(booking, include);
      }),
      update: vi.fn(async ({ where, data, include }: any) => {
        const idx = store.bookings.findIndex((b) => b.id === where.id);
        if (idx < 0) throw new Error('Booking not found');
        store.bookings[idx] = { ...store.bookings[idx], ...data, updatedAt: new Date() };
        return hydrateBooking(store.bookings[idx], include);
      }),
      groupBy: vi.fn(async () => {
        const counts = new Map<string, number>();
        for (const b of store.bookings) {
          counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
        }
        return Array.from(counts.entries()).map(([status, count]) => ({
          status,
          _count: { _all: count },
        }));
      }),
      aggregate: vi.fn(async ({ where }: any) => {
        const sum = store.bookings
          .filter((b) => (where?.status ? b.status === where.status : true))
          .reduce((acc, b) => acc + b.totalPrice, 0);
        return { _sum: { totalPrice: sum } };
      }),
    },
    review: {
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }: any) => {
        const review: StoreReview = {
          id: nextUuid(),
          bookingId: data.bookingId,
          customerId: data.customerId,
          rating: data.rating,
          comment: data.comment,
          createdAt: new Date(),
        };
        store.reviews.push(review);
        return review;
      }),
    },
  };

  return { store, mockPrisma, resetCounter };
});

vi.mock('../src/lib/prisma', () => ({
  prisma: mockPrisma,
}));

import app from '../src/app';
import { signToken } from '../src/middleware/auth';

function futureDate(daysAhead = 3): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

describe('Service Marketplace API', () => {
  let adminToken = '';
  let customerToken = '';
  let customer2Token = '';
  let provider1Token = '';
  let provider2Token = '';
  let pendingProviderToken = '';
  let plumbingServiceId = '';
  let cleaningServiceId = '';

  beforeEach(async () => {
    store.users = [];
    store.services = [];
    store.bookings = [];
    store.reviews = [];
    resetCounter();

    const hash = await bcrypt.hash('Password123!', 4);

    const admin = await mockPrisma.user.create({
      data: {
        name: 'Admin',
        email: 'admin@demo.com',
        passwordHash: hash,
        role: 'ADMIN',
        providerStatus: 'APPROVED',
      },
    });
    const customer = await mockPrisma.user.create({
      data: {
        name: 'Customer One',
        email: 'customer@demo.com',
        passwordHash: hash,
        role: 'CUSTOMER',
        providerStatus: 'APPROVED',
      },
    });
    const customer2 = await mockPrisma.user.create({
      data: {
        name: 'Customer Two',
        email: 'customer2@demo.com',
        passwordHash: hash,
        role: 'CUSTOMER',
        providerStatus: 'APPROVED',
      },
    });
    const provider1 = await mockPrisma.user.create({
      data: {
        name: 'Provider One',
        email: 'provider@demo.com',
        passwordHash: hash,
        role: 'PROVIDER',
        providerStatus: 'APPROVED',
      },
    });
    const provider2 = await mockPrisma.user.create({
      data: {
        name: 'Provider Two',
        email: 'provider2@demo.com',
        passwordHash: hash,
        role: 'PROVIDER',
        providerStatus: 'APPROVED',
      },
    });
    const pendingProvider = await mockPrisma.user.create({
      data: {
        name: 'Pending Provider',
        email: 'pending@demo.com',
        passwordHash: hash,
        role: 'PROVIDER',
        providerStatus: 'PENDING',
      },
    });

    adminToken = signToken(admin);
    customerToken = signToken(customer);
    customer2Token = signToken(customer2);
    provider1Token = signToken(provider1);
    provider2Token = signToken(provider2);
    pendingProviderToken = signToken(pendingProvider);

    const plumbing = await mockPrisma.service.create({
      data: {
        name: 'Tap Leak Repair',
        category: 'Plumbing',
        description: 'Fix leaking taps and pipes',
        basePrice: 35,
        durationMinutes: 60,
        isActive: true,
      },
    });
    const cleaning = await mockPrisma.service.create({
      data: {
        name: 'Deep Home Cleaning',
        category: 'Home Cleaning',
        description: 'Full 2 BHK deep cleaning service',
        basePrice: 79,
        durationMinutes: 120,
        isActive: true,
      },
    });

    plumbingServiceId = plumbing.id;
    cleaningServiceId = cleaning.id;
  });

  it('enforces 403 Forbidden for role and provider-ownership guards', async () => {
    // Customer cannot create a service (Admin only)
    const createSvcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Unauthorized Service',
        category: 'Plumbing',
        description: 'Should be blocked',
        basePrice: 50,
        durationMinutes: 60,
      });
    expect(createSvcRes.status).toBe(403);

    // Customer creates a booking
    const date = futureDate(2);
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '123 Main Street, Apt 4B',
        scheduledDate: date,
        timeSlot: '09:00-11:00',
      });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.booking.id;

    // Customer cannot accept a booking
    const custAcceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custAcceptRes.status).toBe(403);

    // Unapproved provider cannot accept a booking
    const pendingAcceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${pendingProviderToken}`);
    expect(pendingAcceptRes.status).toBe(403);

    // Provider 1 accepts the booking
    const p1AcceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);
    expect(p1AcceptRes.status).toBe(200);

    // Provider 2 cannot start/update Provider 1's booking
    const p2StartRes = await request(app)
      .patch(`/api/bookings/${bookingId}/start`)
      .set('Authorization', `Bearer ${provider2Token}`);
    expect(p2StartRes.status).toBe(403);
  });

  it('rejects invalid booking status transitions', async () => {
    const date = futureDate(2);
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '123 Main Street, Apt 4B',
        scheduledDate: date,
        timeSlot: '11:00-13:00',
      });
    const bookingId = bookRes.body.booking.id;

    // Cannot jump from PENDING directly to COMPLETED
    const jumpRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${provider1Token}`)
      .send({ status: 'COMPLETED' });
    expect(jumpRes.status).toBe(400);
    expect(jumpRes.body.code).toBe('INVALID_STATUS_TRANSITION');

    // Accept the booking, then customer tries to cancel after ACCEPTED
    await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);

    const lateCancelRes = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(lateCancelRes.status).toBe(400);
  });

  it('blocks duplicate customer slot bookings and overlapping provider bookings', async () => {
    const date = futureDate(3);

    // Customer 1 books Plumbing at 09:00-11:00
    const firstRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '123 Main Street',
        scheduledDate: date,
        timeSlot: '09:00-11:00',
      });
    expect(firstRes.status).toBe(201);

    // Same customer tries to book the exact same service/date/slot again -> 409 Conflict
    const dupRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '123 Main Street',
        scheduledDate: date,
        timeSlot: '09:00-11:00',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe('DUPLICATE_SLOT_BOOKING');

    // Customer 2 books Cleaning on the same date at an overlapping slot 10:00-12:00
    const secondCustomerRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        serviceId: cleaningServiceId,
        address: '456 Oak Avenue',
        scheduledDate: date,
        timeSlot: '10:00-12:00',
      });
    expect(secondCustomerRes.status).toBe(201);

    // Provider 1 accepts Customer 1's 09:00-11:00 booking
    const accept1 = await request(app)
      .patch(`/api/bookings/${firstRes.body.booking.id}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);
    expect(accept1.status).toBe(200);

    // Provider 1 tries to accept Customer 2's overlapping 10:00-12:00 booking -> 409 Conflict
    const acceptOverlap = await request(app)
      .patch(`/api/bookings/${secondCustomerRes.body.booking.id}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);
    expect(acceptOverlap.status).toBe(409);
    expect(acceptOverlap.body.code).toBe('SLOT_CONFLICT');
  });

  it('enforces post-completion review rules and single review per booking', async () => {
    const date = futureDate(4);
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: cleaningServiceId,
        address: '789 Pine Lane',
        scheduledDate: date,
        timeSlot: '14:00-16:00',
      });
    const bookingId = bookRes.body.booking.id;

    // Review before COMPLETED -> 400
    const earlyReview = await request(app)
      .post(`/api/bookings/${bookingId}/review`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Too early!' });
    expect(earlyReview.status).toBe(400);

    // Complete full lifecycle: ACCEPTED -> IN_PROGRESS -> COMPLETED
    await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .patch(`/api/bookings/${bookingId}/start`)
      .set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .patch(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${provider1Token}`);

    // Another customer cannot review someone else's booking -> 403
    const otherCustReview = await request(app)
      .post(`/api/bookings/${bookingId}/review`)
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({ rating: 1, comment: 'Not my booking' });
    expect(otherCustReview.status).toBe(403);

    // Owner customer submits valid review -> 201
    const okReview = await request(app)
      .post(`/api/bookings/${bookingId}/review`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Sparkling clean apartment!' });
    expect(okReview.status).toBe(201);

    // Second review on the same booking -> 409 Conflict
    const dupReview = await request(app)
      .post(`/api/bookings/${bookingId}/review`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 4, comment: 'Trying again' });
    expect(dupReview.status).toBe(409);
  });

  it('filters services by category and query and supports admin metrics', async () => {
    const filterRes = await request(app).get('/api/services?category=Plumbing&q=Tap');
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.services).toHaveLength(1);
    expect(filterRes.body.services[0].name).toBe('Tap Leak Repair');

    const metricsRes = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.metrics.totalServices).toBe(2);
    expect(metricsRes.body.metrics.activeProviders).toBe(2);
    expect(metricsRes.body.metrics.pendingProviders).toBe(1);
  });
});
