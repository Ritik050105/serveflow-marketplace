import { Router } from 'express';
import { BookingStatus, Prisma, ProviderStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { slotsOverlap } from '../lib/slots';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireRole(Role.ADMIN));

const providerStatusSchema = z.object({
  status: z.nativeEnum(ProviderStatus),
});

const reassignSchema = z.object({
  providerId: z.string().uuid('Valid providerId is required'),
});

function summarizeProviderBookings(
  bookings: Array<{ status: BookingStatus; review: { rating: number } | null }>,
) {
  const ratings = bookings
    .map((b) => b.review?.rating)
    .filter((r): r is number => typeof r === 'number');
  const avgRating =
    ratings.length > 0
      ? Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1))
      : null;

  return {
    totalJobs: bookings.length,
    completedJobs: bookings.filter((b) => b.status === BookingStatus.COMPLETED).length,
    avgRating,
  };
}

router.get('/metrics', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalProviders,
      activeProviders,
      pendingProviders,
      suspendedProviders,
      totalServices,
      activeServices,
      statusGroups,
      completedAggregate,
      allBookingsForCategories,
      recentReviews,
      approvedProviders,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.CUSTOMER } }),
      prisma.user.count({ where: { role: Role.PROVIDER } }),
      prisma.user.count({ where: { role: Role.PROVIDER, providerStatus: ProviderStatus.APPROVED } }),
      prisma.user.count({ where: { role: Role.PROVIDER, providerStatus: ProviderStatus.PENDING } }),
      prisma.user.count({ where: { role: Role.PROVIDER, providerStatus: ProviderStatus.SUSPENDED } }),
      prisma.service.count(),
      prisma.service.count({ where: { isActive: true } }),
      prisma.booking.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.booking.aggregate({
        where: { status: BookingStatus.COMPLETED },
        _sum: { totalPrice: true },
      }),
      prisma.booking.findMany({
        select: {
          status: true,
          totalPrice: true,
          scheduledDate: true,
          service: { select: { category: true } },
        },
      }),
      prisma.review.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          customer: { select: { name: true } },
          booking: {
            select: {
              service: { select: { name: true, category: true } },
              provider: { select: { name: true } },
            },
          },
        },
      }),
      prisma.user.findMany({
        where: { role: Role.PROVIDER, providerStatus: ProviderStatus.APPROVED },
        select: {
          id: true,
          name: true,
          specialty: true,
          providerBookings: {
            select: {
              status: true,
              review: { select: { rating: true } },
            },
          },
        },
      }),
    ]);

    const bookingsByStatus: Record<BookingStatus, number> = {
      PENDING: 0,
      ACCEPTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    let totalBookings = 0;
    for (const row of statusGroups) {
      bookingsByStatus[row.status] = row._count._all;
      totalBookings += row._count._all;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const todaysScheduledCount = allBookingsForCategories.filter(
      (b) => b.scheduledDate === todayStr && b.status !== BookingStatus.CANCELLED,
    ).length;

    const categoryMap = new Map<string, { category: string; bookings: number; revenue: number }>();
    for (const b of allBookingsForCategories) {
      const cat = b.service?.category ?? 'Other';
      const current = categoryMap.get(cat) ?? { category: cat, bookings: 0, revenue: 0 };
      current.bookings += 1;
      if (b.status === BookingStatus.COMPLETED) {
        current.revenue += b.totalPrice;
      }
      categoryMap.set(cat, current);
    }

    const categoryStats = Array.from(categoryMap.values()).sort((a, b) => b.bookings - a.bookings);

    const topProviders = approvedProviders
      .map((p) => {
        const { completedJobs, avgRating } = summarizeProviderBookings(p.providerBookings);
        return {
          id: p.id,
          name: p.name,
          specialty: p.specialty,
          completedJobs,
          avgRating,
        };
      })
      .sort((a, b) => {
        const ratingDiff = (b.avgRating ?? -1) - (a.avgRating ?? -1);
        if (ratingDiff !== 0) return ratingDiff;
        return b.completedJobs - a.completedJobs;
      })
      .slice(0, 4);

    res.json({
      metrics: {
        totalUsers,
        totalCustomers,
        totalProviders,
        activeProviders,
        pendingProviders,
        suspendedProviders,
        totalServices,
        activeServices,
        totalBookings,
        todaysScheduledCount,
        bookingsByStatus,
        completedRevenue: completedAggregate._sum.totalPrice ?? 0,
        categoryStats,
        recentReviews,
        topProviders,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/services', async (_req, res, next) => {
  try {
    const services = await prisma.service.findMany({
      include: {
        _count: { select: { bookings: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
    res.json({ services });
  } catch (err) {
    next(err);
  }
});

router.get('/providers', async (_req, res, next) => {
  try {
    const providers = await prisma.user.findMany({
      where: { role: Role.PROVIDER },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        providerStatus: true,
        specialty: true,
        createdAt: true,
        providerBookings: {
          select: {
            id: true,
            status: true,
            review: { select: { rating: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const formatted = providers.map((p) => {
      const { totalJobs, completedJobs, avgRating } = summarizeProviderBookings(p.providerBookings);

      return {
        id: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        providerStatus: p.providerStatus,
        specialty: p.specialty,
        createdAt: p.createdAt,
        totalJobs,
        completedJobs,
        avgRating,
      };
    });

    res.json({ providers: formatted });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await prisma.user.findMany({
      where: { role: Role.CUSTOMER },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        customerBookings: {
          select: {
            id: true,
            status: true,
            totalPrice: true,
            scheduledDate: true,
            timeSlot: true,
            service: { select: { name: true, category: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      createdAt: c.createdAt,
      totalBookings: c.customerBookings.length,
      completedBookings: c.customerBookings.filter((b) => b.status === BookingStatus.COMPLETED).length,
      totalSpent: c.customerBookings
        .filter((b) => b.status === BookingStatus.COMPLETED)
        .reduce((sum, b) => sum + b.totalPrice, 0),
      lastBookedDate: c.customerBookings[0]?.scheduledDate ?? null,
      recentBookings: c.customerBookings.slice(0, 5).map((b) => ({
        id: b.id,
        serviceName: b.service?.name ?? 'Service',
        category: b.service?.category ?? 'Other',
        scheduledDate: b.scheduledDate,
        timeSlot: b.timeSlot,
        status: b.status,
        totalPrice: b.totalPrice,
      })),
    }));

    res.json({ customers: formatted });
  } catch (err) {
    next(err);
  }
});

router.patch('/providers/:id/status', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const body = providerStatusSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing || existing.role !== Role.PROVIDER) {
      throw new AppError(404, 'Provider not found', 'NOT_FOUND');
    }

    const provider = await prisma.user.update({
      where: { id },
      data: { providerStatus: body.status },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        providerStatus: true,
        specialty: true,
      },
    });

    res.json({ provider });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const where: Prisma.BookingWhereInput = {};
    if (statusParam && statusParam !== 'ALL' && statusParam in BookingStatus) {
      where.status = statusParam as BookingStatus;
    }

    if (q) {
      where.OR = [
        { address: { contains: q, mode: 'insensitive' } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { customer: { email: { contains: q, mode: 'insensitive' } } },
        { service: { name: { contains: q, mode: 'insensitive' } } },
        { service: { category: { contains: q, mode: 'insensitive' } } },
        { provider: { name: { contains: q, mode: 'insensitive' } } },
        { provider: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        service: {
          select: { id: true, name: true, category: true, basePrice: true, durationMinutes: true },
        },
        customer: { select: { id: true, name: true, email: true, phone: true } },
        provider: {
          select: { id: true, name: true, email: true, phone: true, specialty: true },
        },
        review: true,
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/reassign', async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const body = reassignSchema.parse(req.body);

    const booking = await prisma.$transaction(async (tx) => {
      const existingBooking = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!existingBooking) {
        throw new AppError(404, 'Booking not found', 'NOT_FOUND');
      }

      if (
        existingBooking.status === BookingStatus.COMPLETED ||
        existingBooking.status === BookingStatus.CANCELLED
      ) {
        throw new AppError(
          400,
          `Cannot reassign a booking in ${existingBooking.status} status`,
          'INVALID_STATUS_TRANSITION',
        );
      }

      const targetProvider = await tx.user.findUnique({ where: { id: body.providerId } });
      if (!targetProvider || targetProvider.role !== Role.PROVIDER) {
        throw new AppError(404, 'Target provider not found', 'NOT_FOUND');
      }

      if (targetProvider.providerStatus !== ProviderStatus.APPROVED) {
        throw new AppError(
          400,
          'Cannot assign booking to an unapproved or suspended provider',
          'PROVIDER_NOT_APPROVED',
        );
      }

      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${body.providerId} FOR UPDATE`;

      const overlappingCandidates = await tx.booking.findMany({
        where: {
          id: { not: bookingId },
          providerId: body.providerId,
          scheduledDate: existingBooking.scheduledDate,
          status: { in: [BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS] },
        },
        select: { id: true, timeSlot: true },
      });

      const conflict = overlappingCandidates.find((c) =>
        slotsOverlap(c.timeSlot, existingBooking.timeSlot),
      );
      if (conflict) {
        throw new AppError(
          409,
          `Provider already has an overlapping booking during ${conflict.timeSlot} on ${existingBooking.scheduledDate}`,
          'SLOT_CONFLICT',
        );
      }

      const nextStatus =
        existingBooking.status === BookingStatus.PENDING
          ? BookingStatus.ACCEPTED
          : existingBooking.status;

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          providerId: body.providerId,
          status: nextStatus,
        },
        include: {
          service: {
            select: { id: true, name: true, category: true, basePrice: true, durationMinutes: true },
          },
          customer: { select: { id: true, name: true, email: true, phone: true } },
          provider: {
            select: { id: true, name: true, email: true, phone: true, specialty: true },
          },
          review: true,
        },
      });
    });

    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

export default router;
