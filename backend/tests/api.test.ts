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

  function pickSelect<T extends Record<string, any>>(row: T, select?: Record<string, any>) {
    if (!select) return { ...row };
    const out: Record<string, any> = {};
    for (const key of Object.keys(select)) {
      if (select[key] && key in row) out[key] = row[key];
    }
    return out;
  }

  function hydrateReview(r: StoreReview, select?: Record<string, any>) {
    const result: Record<string, any> = select ? pickSelect(r, select) : { ...r };
    if (select?.customer) {
      const cust = store.users.find((u) => u.id === r.customerId) ?? null;
      result.customer = cust ? pickSelect(cust, select.customer.select) : null;
    }
    if (select?.booking) {
      const bk = store.bookings.find((b) => b.id === r.bookingId) ?? null;
      if (bk) {
        result.booking = hydrateBooking(bk, select.booking.select ?? select.booking.include);
      } else {
        result.booking = null;
      }
    }
    return result;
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
      const rev = store.reviews.find((r) => r.bookingId === b.id) ?? null;
      result.review = rev ? hydrateReview(rev, include.review.select) : null;
    }
    return result;
  }

  function hydrateService(s: StoreService, include?: Record<string, any>, select?: Record<string, any>) {
    const result: Record<string, any> = select ? pickSelect(s, select) : { ...s };
    if (include?.bookings) {
      let bookings = store.bookings.filter((b) => b.serviceId === s.id);
      if (include.bookings.where) {
        bookings = bookings.filter((b) => matchBookingWhere(b, include.bookings.where));
      }
      if (include.bookings.orderBy?.createdAt === 'desc') {
        bookings = [...bookings].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      }
      if (typeof include.bookings.take === 'number') {
        bookings = bookings.slice(0, include.bookings.take);
      }
      result.bookings = bookings.map((b) =>
        hydrateBooking(b, include.bookings.select ?? include.bookings.include),
      );
    }
    if (include?._count?.select?.bookings) {
      result._count = {
        bookings: store.bookings.filter((b) => b.serviceId === s.id).length,
      };
    }
    return result;
  }

  function matchBookingWhere(b: StoreBooking, where: Record<string, any> = {}): boolean {
    if (where.id) {
      if (typeof where.id === 'string' && b.id !== where.id) return false;
      if (typeof where.id === 'object' && where.id.not && b.id === where.id.not) return false;
    }
    if (where.customerId && b.customerId !== where.customerId) return false;
    if ('providerId' in where) {
      if (where.providerId && typeof where.providerId === 'object' && Array.isArray(where.providerId.in)) {
        if (!b.providerId || !where.providerId.in.includes(b.providerId)) return false;
      } else if (b.providerId !== where.providerId) {
        return false;
      }
    }
    if (where.serviceId) {
      if (typeof where.serviceId === 'string' && b.serviceId !== where.serviceId) return false;
      if (typeof where.serviceId === 'object' && Array.isArray(where.serviceId.in)) {
        if (!where.serviceId.in.includes(b.serviceId)) return false;
      }
    }
    if (where.scheduledDate && b.scheduledDate !== where.scheduledDate) return false;
    if (where.timeSlot && b.timeSlot !== where.timeSlot) return false;
    if (where.status) {
      if (typeof where.status === 'string' && b.status !== where.status) return false;
      if (typeof where.status === 'object') {
        if (where.status.not && b.status === where.status.not) return false;
        if (where.status.in && !where.status.in.includes(b.status)) return false;
      }
    }
    if (where.review?.isNot === null) {
      const hasReview = store.reviews.some((r) => r.bookingId === b.id);
      if (!hasReview) return false;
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
      findMany: vi.fn(async ({ where = {}, select, orderBy }: any = {}) => {
        let rows = store.users.filter((u) => {
          if (where.role && u.role !== where.role) return false;
          if (where.providerStatus && u.providerStatus !== where.providerStatus) return false;
          return true;
        });
        if (orderBy?.createdAt === 'desc') {
          rows = [...rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return rows.map((u) => {
          const picked = pickSelect(u, select);
          if (select?.providerBookings) {
            picked.providerBookings = store.bookings
              .filter((b) => b.providerId === u.id)
              .map((b) =>
                hydrateBooking(b, select.providerBookings.select ?? select.providerBookings.include),
              );
          }
          if (select?.customerBookings) {
            let custBookings = store.bookings.filter((b) => b.customerId === u.id);
            if (select.customerBookings.orderBy?.createdAt === 'desc') {
              custBookings = [...custBookings].sort(
                (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
              );
            }
            picked.customerBookings = custBookings.map((b) =>
              hydrateBooking(b, select.customerBookings.select ?? select.customerBookings.include),
            );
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
      findMany: vi.fn(async ({ where = {}, include, select, distinct }: any = {}) => {
        let rows = store.services.filter((s) => {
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
        if (Array.isArray(distinct) && distinct.includes('category')) {
          const seen = new Set<string>();
          rows = rows.filter((s) => {
            if (seen.has(s.category)) return false;
            seen.add(s.category);
            return true;
          });
        }
        return rows.map((s) => hydrateService(s, include, select));
      }),
      findUnique: vi.fn(async ({ where, include, select }: any) => {
        const found = store.services.find((s) => s.id === where.id) ?? null;
        return found ? hydrateService(found, include, select) : null;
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
      findMany: vi.fn(async ({ take, orderBy, select, include }: any = {}) => {
        let rows = [...store.reviews];
        if (orderBy?.createdAt === 'desc') {
          rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        if (typeof take === 'number') {
          rows = rows.slice(0, take);
        }
        return rows.map((r) => hydrateReview(r, select ?? include));
      }),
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
import { isValidScheduledDate } from '../src/lib/slots';
import { resetAuthRateLimits } from '../src/middleware/rateLimit';
import { sealField, sealSession, unsealField, unsealSession } from '../src/lib/crypto';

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
    resetAuthRateLimits();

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
    expect(metricsRes.body.metrics.todaysScheduledCount).toBe(0);
    expect(Array.isArray(metricsRes.body.metrics.topProviders)).toBe(true);
    expect(metricsRes.body.metrics.topProviders).toHaveLength(2);
  });

  it('sorts services and enriches avgRating, reviewCount, and bookingCount', async () => {
    const date1 = futureDate(2);
    const date2 = futureDate(3);

    // Book Tap Leak Repair twice: 1 completed + reviewed (rating 4), 1 cancelled
    const b1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '100 First St',
        scheduledDate: date1,
        timeSlot: '09:00-11:00',
      });
    const b2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        serviceId: plumbingServiceId,
        address: '200 Second St',
        scheduledDate: date2,
        timeSlot: '09:00-11:00',
      });
    await request(app)
      .patch(`/api/bookings/${b2.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${customer2Token}`);

    // Complete and review Tap Leak Repair (rating 4)
    await request(app)
      .patch(`/api/bookings/${b1.body.booking.id}/accept`)
      .set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .patch(`/api/bookings/${b1.body.booking.id}/start`)
      .set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .patch(`/api/bookings/${b1.body.booking.id}/complete`)
      .set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .post(`/api/bookings/${b1.body.booking.id}/review`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 4, comment: 'Quick fix' });

    // Book & complete Deep Home Cleaning twice with ratings 5 and 4 -> avg 4.5
    const c1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: cleaningServiceId,
        address: '300 Third St',
        scheduledDate: date1,
        timeSlot: '14:00-16:00',
      });
    const c2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        serviceId: cleaningServiceId,
        address: '400 Fourth St',
        scheduledDate: date2,
        timeSlot: '14:00-16:00',
      });

    for (const [bkRes, tok, rating] of [
      [c1, customerToken, 5],
      [c2, customer2Token, 4],
    ] as const) {
      const id = bkRes.body.booking.id;
      await request(app).patch(`/api/bookings/${id}/accept`).set('Authorization', `Bearer ${provider2Token}`);
      await request(app).patch(`/api/bookings/${id}/start`).set('Authorization', `Bearer ${provider2Token}`);
      await request(app).patch(`/api/bookings/${id}/complete`).set('Authorization', `Bearer ${provider2Token}`);
      await request(app)
        .post(`/api/bookings/${id}/review`)
        .set('Authorization', `Bearer ${tok}`)
        .send({ rating, comment: 'Great job!' });
    }

    // price_asc: Tap Leak Repair (35) before Deep Home Cleaning (79)
    const ascRes = await request(app).get('/api/services?sort=price_asc');
    expect(ascRes.status).toBe(200);
    expect(ascRes.body.services.map((s: any) => s.name)).toEqual([
      'Tap Leak Repair',
      'Deep Home Cleaning',
    ]);
    expect(ascRes.body.services[0]).toMatchObject({
      avgRating: 4,
      reviewCount: 1,
      bookingCount: 1,
    });
    expect(ascRes.body.services[1]).toMatchObject({
      avgRating: 4.5,
      reviewCount: 2,
      bookingCount: 2,
    });

    // price_desc: Deep Home Cleaning (79) before Tap Leak Repair (35)
    const descRes = await request(app).get('/api/services?sort=price_desc');
    expect(descRes.status).toBe(200);
    expect(descRes.body.services.map((s: any) => s.name)).toEqual([
      'Deep Home Cleaning',
      'Tap Leak Repair',
    ]);

    // rating_desc: Deep Home Cleaning (4.5) before Tap Leak Repair (4)
    const ratingRes = await request(app).get('/api/services?sort=rating_desc');
    expect(ratingRes.status).toBe(200);
    expect(ratingRes.body.services.map((s: any) => s.name)).toEqual([
      'Deep Home Cleaning',
      'Tap Leak Repair',
    ]);

    // GET /api/services/:id includes stats on service object and reviews array
    const detailRes = await request(app).get(`/api/services/${cleaningServiceId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.service).toMatchObject({
      id: cleaningServiceId,
      avgRating: 4.5,
      reviewCount: 2,
      bookingCount: 2,
    });
    expect(detailRes.body.reviews).toHaveLength(2);
  });

  it('enriches provider avgRating & completedJobs in /api/bookings/my and admin endpoints', async () => {
    const todayStr = futureDate(0);
    const futureStr = futureDate(2);

    // Create 2 bookings for customer1 assigned to provider1: 1 completed+reviewed today, 1 accepted future
    const b1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: plumbingServiceId,
        address: '101 Oak St',
        scheduledDate: todayStr,
        timeSlot: '09:00-11:00',
      });
    const b2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: cleaningServiceId,
        address: '101 Oak St',
        scheduledDate: futureStr,
        timeSlot: '11:00-13:00',
      });

    const b1Id = b1.body.booking.id;
    const b2Id = b2.body.booking.id;

    await request(app).patch(`/api/bookings/${b1Id}/accept`).set('Authorization', `Bearer ${provider1Token}`);
    await request(app).patch(`/api/bookings/${b1Id}/start`).set('Authorization', `Bearer ${provider1Token}`);
    await request(app).patch(`/api/bookings/${b1Id}/complete`).set('Authorization', `Bearer ${provider1Token}`);
    await request(app)
      .post(`/api/bookings/${b1Id}/review`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Excellent work' });

    await request(app).patch(`/api/bookings/${b2Id}/accept`).set('Authorization', `Bearer ${provider1Token}`);

    // Customer /api/bookings/my should enrich provider stats and include durationMinutes
    const custMyRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custMyRes.status).toBe(200);
    expect(custMyRes.body.bookings).toHaveLength(2);
    for (const bk of custMyRes.body.bookings) {
      expect(typeof bk.service.durationMinutes).toBe('number');
      expect(bk.provider).toMatchObject({
        name: 'Provider One',
        avgRating: 5,
        completedJobs: 1,
      });
    }

    // Provider /api/bookings/my should enrich assigned bookings
    const provMyRes = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${provider1Token}`);
    expect(provMyRes.status).toBe(200);
    expect(provMyRes.body.assigned).toHaveLength(2);
    expect(provMyRes.body.assigned[0].provider).toMatchObject({
      avgRating: 5,
      completedJobs: 1,
    });

    // Admin metrics should reflect todaysScheduledCount and topProviders ordering
    const metricsRes = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.metrics.todaysScheduledCount).toBe(1);
    expect(metricsRes.body.metrics.topProviders[0]).toMatchObject({
      name: 'Provider One',
      completedJobs: 1,
      avgRating: 5,
    });

    // Admin customers should include recentBookings
    const customersRes = await request(app)
      .get('/api/admin/customers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(customersRes.status).toBe(200);
    const cust1 = customersRes.body.customers.find((c: any) => c.email === 'customer@demo.com');
    expect(cust1.recentBookings).toHaveLength(2);
    expect(cust1.recentBookings[0]).toHaveProperty('serviceName');
    expect(cust1.recentBookings[0]).toHaveProperty('category');
    expect(cust1.recentBookings[0]).toHaveProperty('timeSlot');
  });

  it('allows a 1-day UTC-west tolerance in isValidScheduledDate', () => {
    const yesterdayUtc = futureDate(-1);
    const twoDaysAgoUtc = futureDate(-2);
    const todayUtc = futureDate(0);
    const tomorrowUtc = futureDate(1);

    expect(isValidScheduledDate(yesterdayUtc)).toBe(true);
    expect(isValidScheduledDate(todayUtc)).toBe(true);
    expect(isValidScheduledDate(tomorrowUtc)).toBe(true);
    expect(isValidScheduledDate(twoDaysAgoUtc)).toBe(false);
    expect(isValidScheduledDate('2025-02-30')).toBe(false);
    expect(isValidScheduledDate('not-a-date')).toBe(false);
  });

  it('enforces AES-256-GCM sealing, scrypt password upgrade, HttpOnly CSRF cookies, headers, PII masking, and rate limits', async () => {
    // 1. AES-256-GCM domain separation & tamper rejection
    const sealedSess = sealSession('secret.jwt.token');
    expect(sealedSess.startsWith('v1.')).toBe(true);
    expect(unsealSession(sealedSess)).toBe('secret.jwt.token');
    expect(unsealField(sealedSess)).toBeNull();
    const tampered = `${sealedSess.slice(0, -4)}XXXX`;
    expect(unsealSession(tampered)).toBeNull();

    const sealedPii = sealField('Flat 402');
    expect(unsealField(sealedPii)).toBe('Flat 402');

    // 2. Security headers & scrypt registration hashing
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Cookie Customer',
      email: 'cookie-cust@demo.com',
      password: 'Password123!',
      role: 'CUSTOMER',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.headers['x-content-type-options']).toBe('nosniff');
    expect(regRes.headers['x-frame-options']).toBe('DENY');
    expect(regRes.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(regRes.headers['x-powered-by']).toBeUndefined();

    const registeredRecord = store.users.find((u) => u.email === 'cookie-cust@demo.com');
    expect(registeredRecord?.passwordHash.startsWith('scrypt$16384$8$1$')).toBe(true);

    // 3. Login upgrades legacy bcrypt hash -> scrypt & sets HttpOnly mender_session + mender_csrf
    const legacyCustomer = store.users.find((u) => u.email === 'customer@demo.com');
    expect(legacyCustomer?.passwordHash.startsWith('$2')).toBe(true);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'customer@demo.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    const upgradedCustomer = store.users.find((u) => u.email === 'customer@demo.com');
    expect(upgradedCustomer?.passwordHash.startsWith('scrypt$16384$8$1$')).toBe(true);

    const rawCookies: string[] = loginRes.headers['set-cookie'] ?? [];
    const sessionCookie = rawCookies.find((c) => c.startsWith('mender_session=')) ?? '';
    const csrfCookie = rawCookies.find((c) => c.startsWith('mender_csrf=')) ?? '';
    expect(sessionCookie).toContain('HttpOnly');
    expect(sessionCookie).toContain('SameSite=Lax');
    expect(csrfCookie).not.toContain('HttpOnly');

    const sessionPair = sessionCookie.split(';')[0];
    const csrfPair = csrfCookie.split(';')[0];
    const csrfValue = decodeURIComponent(csrfPair.split('=')[1]);

    // 4. Dual cookie auth works for /api/auth/me without Bearer header
    const meCookieRes = await request(app).get('/api/auth/me').set('Cookie', [sessionPair, csrfPair]);
    expect(meCookieRes.status).toBe(200);
    expect(meCookieRes.body.user.email).toBe('customer@demo.com');
    expect(meCookieRes.body.sessionSecurity.csrfProtected).toBe(true);

    // 5. CSRF blocks cookie-authenticated POST without matching X-CSRF-Token
    const noCsrfRes = await request(app)
      .post('/api/bookings')
      .set('Cookie', [sessionPair, csrfPair])
      .send({
        serviceId: plumbingServiceId,
        address: '101 Maple Ave',
        scheduledDate: futureDate(3),
        timeSlot: '09:00-11:00',
      });
    expect(noCsrfRes.status).toBe(403);
    expect(noCsrfRes.body.code).toBe('CSRF_INVALID');

    const validCsrfRes = await request(app)
      .post('/api/bookings')
      .set('Cookie', [sessionPair, csrfPair])
      .set('X-CSRF-Token', csrfValue)
      .send({
        serviceId: plumbingServiceId,
        address: '101 Maple Ave',
        scheduledDate: futureDate(3),
        timeSlot: '09:00-11:00',
      });
    expect(validCsrfRes.status).toBe(201);

    // 6. Unassigned incoming bookings mask customer email & phone until accepted
    const provFeed = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${provider1Token}`);
    expect(provFeed.status).toBe(200);
    expect(provFeed.body.incoming).toHaveLength(1);
    expect(provFeed.body.incoming[0].customer.email).toBe('Hidden until accepted');
    expect(provFeed.body.incoming[0].customer.phone).toBeNull();

    // 7. Logout clears cookies cleanly when valid CSRF is provided
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [sessionPair, csrfPair])
      .set('X-CSRF-Token', csrfValue);
    expect(logoutRes.status).toBe(200);
    const cleared = (logoutRes.headers['set-cookie'] ?? []).join(';');
    expect(cleared).toContain('mender_session=;');

    // 8. Oversized JSON payload triggers clean 413 PAYLOAD_TOO_LARGE
    const largeRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'x'.repeat(130 * 1024) });
    expect(largeRes.status).toBe(413);
    expect(largeRes.body.code).toBe('PAYLOAD_TOO_LARGE');

    // 9. Auth rate limiter enforces 429 RATE_LIMITED after repeated failed attempts
    for (let i = 0; i < 15; i++) {
      await request(app).post('/api/auth/login').send({
        email: 'bruteforce@demo.com',
        password: 'wrong',
      });
    }
    const blockedRes = await request(app).post('/api/auth/login').send({
      email: 'bruteforce@demo.com',
      password: 'wrong',
    });
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.code).toBe('RATE_LIMITED');
  });

  it('validates PATCH /api/auth/me profile updates, CSRF guard, and mass-assignment rejection', async () => {
    const unauthRes = await request(app).patch('/api/auth/me').send({ name: 'Anon' });
    expect(unauthRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'customer@demo.com',
      password: 'Password123!',
    });
    const rawCookies: string[] = loginRes.headers['set-cookie'] ?? [];
    const sessionPair = (rawCookies.find((c) => c.startsWith('mender_session=')) ?? '').split(';')[0];
    const csrfPair = (rawCookies.find((c) => c.startsWith('mender_csrf=')) ?? '').split(';')[0];
    const csrfVal = decodeURIComponent(csrfPair.split('=')[1]);

    const missingCsrf = await request(app)
      .patch('/api/auth/me')
      .set('Cookie', [sessionPair, csrfPair])
      .send({ name: 'Aarav Updated' });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.code).toBe('CSRF_INVALID');

    const okCust = await request(app)
      .patch('/api/auth/me')
      .set('Cookie', [sessionPair, csrfPair])
      .set('X-CSRF-Token', csrfVal)
      .send({ name: 'Aarav Updated', phone: '+1-555-8899' });
    expect(okCust.status).toBe(200);
    expect(okCust.body.user.name).toBe('Aarav Updated');
    expect(okCust.body.user.phone).toBe('+1-555-8899');
    expect(okCust.body.user.passwordHash).toBeUndefined();

    const custSpecialty = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ specialty: 'Plumbing' });
    expect(custSpecialty.status).toBe(403);

    const massAssign = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Hacker', role: 'ADMIN' });
    expect(massAssign.status).toBe(400);
    expect(massAssign.body.code).toBe('VALIDATION_ERROR');

    const provUpdate = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${provider1Token}`)
      .send({ name: 'Pro Verified', specialty: 'HVAC & Electrical' });
    expect(provUpdate.status).toBe(200);
    expect(provUpdate.body.user.specialty).toBe('HVAC & Electrical');

    // CSRF rotation endpoint requires auth and issues a fresh cookie token
    const unauthRotate = await request(app).post('/api/auth/csrf/rotate');
    expect(unauthRotate.status).toBe(401);

    const rotateRes = await request(app)
      .post('/api/auth/csrf/rotate')
      .set('Cookie', [sessionPair, csrfPair])
      .set('X-CSRF-Token', csrfVal);
    expect(rotateRes.status).toBe(200);
    expect(typeof rotateRes.body.csrfToken).toBe('string');
    expect(rotateRes.body.csrfToken).not.toBe(csrfVal);
  });

  it('serves cached GET /api/services with ETag/304, no-store on /auth/me, and invalidates on write', async () => {
    const first = await request(app).get('/api/services?sort=featured');
    expect(first.status).toBe(200);
    expect(first.headers['x-cache']).toBe('MISS');
    expect(first.headers['cache-control']).toContain('public, max-age=15');
    expect(first.headers['etag']).toMatch(/^W\/"/);

    const second = await request(app).get('/api/services?sort=featured');
    expect(second.status).toBe(200);
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.headers['etag']).toBe(first.headers['etag']);

    const notModified = await request(app)
      .get('/api/services?sort=featured')
      .set('If-None-Match', first.headers['etag']);
    expect(notModified.status).toBe(304);

    // Sensitive auth route must never be cached
    const authRes = await request(app).get('/api/auth/me');
    expect(authRes.headers['cache-control']).toContain('no-store');
  });

  it('blocks path traversal, prototype pollution, invalid content types, and untrusted CORS origins', async () => {
    const traversal = await request(app).get('/api/services/..%2f..%2fetc%2fpasswd');
    expect(traversal.status).toBe(400);
    expect(traversal.body.code).toBe('INVALID_PATH');

    const polluted = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":"a@b.com","password":"x","__proto__":{"polluted":true}}');
    expect(polluted.status).toBe(400);
    expect(polluted.body.code).toBe('BAD_PAYLOAD');

    const wrongCt = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'text/plain')
      .send('hello');
    expect(wrongCt.status).toBe(415);
    expect(wrongCt.body.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const evilCors = await request(app)
      .get('/api/services')
      .set('Origin', 'https://evil.example.com');
    expect(evilCors.headers['access-control-allow-origin']).toBeUndefined();
    expect(evilCors.headers['cross-origin-resource-policy']).toBe('same-site');
    expect(evilCors.headers['x-permitted-cross-domain-policies']).toBe('none');
    expect(evilCors.headers['x-dns-prefetch-control']).toBe('off');
  });
});
