import { Router } from 'express';
import { BookingStatus, ContactChannel, Prisma, Role, TicketPriority } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { isValidScheduledDate, parseSlotRange, slotsOverlap, STANDARD_TIME_SLOTS } from '../lib/slots';
import { isValidTransition } from '../lib/transitions';
import {
  authenticate,
  AuthUser,
  requireApprovedProvider,
  requireRole,
} from '../middleware/auth';

const router = Router();

const SLA_HOURS_BY_PRIORITY: Record<TicketPriority, number> = {
  STANDARD: 24,
  URGENT: 6,
  EMERGENCY: 2,
};

function computeSlaDueAt(priority: TicketPriority): Date {
  return new Date(Date.now() + SLA_HOURS_BY_PRIORITY[priority] * 60 * 60 * 1000);
}

const createBookingSchema = z.object({
  serviceId: z.string().uuid('Valid serviceId is required'),
  address: z.string().trim().min(5, 'Address must be at least 5 characters').max(250),
  landmark: z.string().trim().max(160).optional(),
  contactPhone: z.string().trim().min(7, 'Enter a valid contact phone number').max(25).optional(),
  alternatePhone: z.string().trim().max(25).optional(),
  preferredContact: z.nativeEnum(ContactChannel).optional().default(ContactChannel.CALL),
  slaPriority: z.nativeEnum(TicketPriority).optional().default(TicketPriority.STANDARD),
  notes: z.string().trim().max(500).optional(),
  scheduledDate: z.string().trim(),
  timeSlot: z.string().trim(),
});

const statusUpdateSchema = z.object({
  status: z.nativeEnum(BookingStatus),
});

const bookingInclude = {
  service: {
    select: {
      id: true,
      name: true,
      category: true,
      basePrice: true,
      durationMinutes: true,
    },
  },
  customer: {
    select: { id: true, name: true, email: true, phone: true },
  },
  provider: {
    select: { id: true, name: true, email: true, phone: true, specialty: true },
  },
  review: true,
} satisfies Prisma.BookingInclude;

export async function transitionBookingStatus(
  bookingId: string,
  targetStatus: BookingStatus,
  actor: AuthUser,
) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: bookingInclude,
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    }

    if (targetStatus === BookingStatus.CANCELLED) {
      if (actor.role === Role.CUSTOMER) {
        if (booking.customerId !== actor.id) {
          throw new AppError(403, 'Forbidden: you cannot cancel another customer booking', 'FORBIDDEN');
        }
        if (booking.status !== BookingStatus.PENDING) {
          throw new AppError(
            400,
            'Customers can only cancel bookings while status is PENDING',
            'INVALID_STATUS_TRANSITION',
          );
        }
      } else if (actor.role === Role.ADMIN) {
        if (!isValidTransition(booking.status, BookingStatus.CANCELLED)) {
          throw new AppError(
            400,
            `Cannot cancel booking in ${booking.status} status`,
            'INVALID_STATUS_TRANSITION',
          );
        }
      } else {
        throw new AppError(403, 'Forbidden: providers cannot cancel bookings directly', 'FORBIDDEN');
      }

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED, resolvedAt: new Date() },
        include: bookingInclude,
      });
    }

    if (actor.role !== Role.PROVIDER) {
      throw new AppError(403, 'Forbidden: only approved providers can perform this action', 'FORBIDDEN');
    }

    if (actor.providerStatus !== 'APPROVED') {
      throw new AppError(403, 'Forbidden: provider account is not approved', 'PROVIDER_NOT_APPROVED');
    }

    if (!isValidTransition(booking.status, targetStatus)) {
      throw new AppError(
        400,
        `Invalid status transition from ${booking.status} to ${targetStatus}`,
        'INVALID_STATUS_TRANSITION',
      );
    }

    if (targetStatus === BookingStatus.ACCEPTED) {
      if (booking.providerId && booking.providerId !== actor.id) {
        throw new AppError(409, 'This booking has already been assigned to another provider', 'BOOKING_TAKEN');
      }

      // Lock the provider row to serialize concurrent accept requests for the same provider.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${actor.id} FOR UPDATE`;

      const activeProviderBookings = await tx.booking.findMany({
        where: {
          providerId: actor.id,
          scheduledDate: booking.scheduledDate,
          status: { in: [BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS] },
        },
        select: { id: true, timeSlot: true },
      });

      const conflict = activeProviderBookings.find((b) =>
        slotsOverlap(b.timeSlot, booking.timeSlot),
      );
      if (conflict) {
        throw new AppError(
          409,
          `Schedule conflict: you already have a booking during ${conflict.timeSlot} on ${booking.scheduledDate}`,
          'SLOT_CONFLICT',
        );
      }

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.ACCEPTED,
          providerId: actor.id,
        },
        include: bookingInclude,
      });
    }

    if (booking.providerId !== actor.id) {
      throw new AppError(403, 'Forbidden: you cannot update another provider booking', 'FORBIDDEN');
    }

    return tx.booking.update({
      where: { id: bookingId },
      data: {
        status: targetStatus,
        ...(targetStatus === BookingStatus.COMPLETED ? { resolvedAt: new Date() } : {}),
      },
      include: bookingInclude,
    });
  });
}

router.get('/slots', (_req, res) => {
  res.json({ slots: STANDARD_TIME_SLOTS });
});

router.post('/', authenticate, requireRole(Role.CUSTOMER), async (req, res, next) => {
  try {
    const body = createBookingSchema.parse(req.body);

    if (!isValidScheduledDate(body.scheduledDate)) {
      throw new AppError(
        400,
        'scheduledDate must be a valid today-or-future date in YYYY-MM-DD format',
        'INVALID_DATE',
      );
    }

    if (!parseSlotRange(body.timeSlot)) {
      throw new AppError(
        400,
        'timeSlot must be a valid HH:MM-HH:MM range (e.g., 09:00-11:00)',
        'INVALID_SLOT',
      );
    }

    const service = await prisma.service.findUnique({ where: { id: body.serviceId } });
    if (!service || !service.isActive) {
      throw new AppError(404, 'Selected service is unavailable or not found', 'SERVICE_UNAVAILABLE');
    }

    const booking = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.booking.findFirst({
        where: {
          customerId: req.user!.id,
          serviceId: body.serviceId,
          scheduledDate: body.scheduledDate,
          timeSlot: body.timeSlot,
          status: { not: BookingStatus.CANCELLED },
        },
      });

      if (duplicate) {
        throw new AppError(
          409,
          'You already have an active booking for this service, date, and time slot',
          'DUPLICATE_SLOT_BOOKING',
        );
      }

      const customerRecord = await tx.user.findUnique({
        where: { id: req.user!.id },
        select: { phone: true },
      });

      const resolvedPhone = body.contactPhone || customerRecord?.phone || null;

      return tx.booking.create({
        data: {
          customerId: req.user!.id,
          serviceId: body.serviceId,
          address: body.address,
          landmark: body.landmark || null,
          contactPhone: resolvedPhone,
          alternatePhone: body.alternatePhone || null,
          preferredContact: body.preferredContact,
          slaPriority: body.slaPriority,
          slaDueAt: computeSlaDueAt(body.slaPriority),
          notes: body.notes ?? null,
          scheduledDate: body.scheduledDate,
          timeSlot: body.timeSlot,
          status: BookingStatus.PENDING,
          totalPrice: service.basePrice,
        },
        include: bookingInclude,
      });
    });

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

type HydratedBooking = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

async function enrichBookingsWithProviderStats(bookings: HydratedBooking[]) {
  const providerIds = Array.from(
    new Set(bookings.map((b) => b.provider?.id).filter((id): id is string => Boolean(id))),
  );
  if (providerIds.length === 0) return bookings;

  const providerBookings = await prisma.booking.findMany({
    where: { providerId: { in: providerIds } },
    select: {
      providerId: true,
      status: true,
      review: { select: { rating: true } },
    },
  });

  const statsMap = new Map<string, { completedJobs: number; ratings: number[] }>();
  for (const pb of providerBookings) {
    if (!pb.providerId) continue;
    const entry = statsMap.get(pb.providerId) ?? { completedJobs: 0, ratings: [] };
    if (pb.status === BookingStatus.COMPLETED) {
      entry.completedJobs += 1;
    }
    if (typeof pb.review?.rating === 'number') {
      entry.ratings.push(pb.review.rating);
    }
    statsMap.set(pb.providerId, entry);
  }

  return bookings.map((b) => {
    if (!b.provider) return b;
    const entry = statsMap.get(b.provider.id);
    const completedJobs = entry?.completedJobs ?? 0;
    const avgRating =
      entry && entry.ratings.length > 0
        ? Number((entry.ratings.reduce((sum, r) => sum + r, 0) / entry.ratings.length).toFixed(1))
        : null;
    return {
      ...b,
      provider: {
        ...b.provider,
        avgRating,
        completedJobs,
      },
    };
  });
}

router.get('/my', authenticate, async (req, res, next) => {
  try {
    const user = req.user!;

    if (user.role === Role.CUSTOMER) {
      const rawBookings = await prisma.booking.findMany({
        where: { customerId: user.id },
        include: bookingInclude,
        orderBy: [{ createdAt: 'desc' }],
      });
      const bookings = await enrichBookingsWithProviderStats(rawBookings);
      res.json({ bookings });
      return;
    }

    if (user.role === Role.PROVIDER) {
      if (user.providerStatus !== 'APPROVED') {
        res.json({
          providerStatus: user.providerStatus,
          incoming: [],
          assigned: [],
        });
        return;
      }

      const [rawIncoming, rawAssigned] = await Promise.all([
        prisma.booking.findMany({
          where: {
            status: BookingStatus.PENDING,
            providerId: null,
          },
          include: bookingInclude,
          orderBy: [{ scheduledDate: 'asc' }, { timeSlot: 'asc' }],
        }),
        prisma.booking.findMany({
          where: { providerId: user.id },
          include: bookingInclude,
          orderBy: [{ scheduledDate: 'asc' }, { createdAt: 'desc' }],
        }),
      ]);

      // Minimize PII leakage: mask customer email & phone on unassigned incoming requests until accepted
      const incoming = rawIncoming.map((b) => ({
        ...b,
        customer: b.customer
          ? {
              ...b.customer,
              email: 'Hidden until accepted',
              phone: null,
            }
          : b.customer,
      }));

      const assigned = await enrichBookingsWithProviderStats(rawAssigned);
      res.json({
        providerStatus: user.providerStatus,
        incoming,
        assigned,
      });
      return;
    }

    const rawBookings = await prisma.booking.findMany({
      include: bookingInclude,
      orderBy: [{ createdAt: 'desc' }],
    });
    const bookings = await enrichBookingsWithProviderStats(rawBookings);
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: String(req.params.id) },
      include: bookingInclude,
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    }

    const user = req.user!;
    const isOwner =
      booking.customerId === user.id ||
      booking.providerId === user.id ||
      user.role === Role.ADMIN;

    if (!isOwner) {
      throw new AppError(403, 'Forbidden: you do not have access to this booking', 'FORBIDDEN');
    }

    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, async (req, res, next) => {
  try {
    const body = statusUpdateSchema.parse(req.body);
    const booking = await transitionBookingStatus(String(req.params.id), body.status, req.user!);
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/accept', authenticate, requireApprovedProvider, async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(
      String(req.params.id),
      BookingStatus.ACCEPTED,
      req.user!,
    );
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/start', authenticate, requireApprovedProvider, async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(
      String(req.params.id),
      BookingStatus.IN_PROGRESS,
      req.user!,
    );
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/complete', authenticate, requireApprovedProvider, async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(
      String(req.params.id),
      BookingStatus.COMPLETED,
      req.user!,
    );
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const booking = await transitionBookingStatus(
      String(req.params.id),
      BookingStatus.CANCELLED,
      req.user!,
    );
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

export default router;
