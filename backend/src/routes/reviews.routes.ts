import { Router } from 'express';
import { BookingStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comment: z.string().trim().min(3, 'Review comment must be at least 3 characters').max(500),
});

router.post(
  '/:id/review',
  authenticate,
  requireRole(Role.CUSTOMER),
  async (req, res, next) => {
    try {
      const bookingId = String(req.params.id);
      const body = createReviewSchema.parse(req.body);

      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { review: true },
      });

      if (!booking) {
        throw new AppError(404, 'Booking not found', 'NOT_FOUND');
      }

      if (booking.customerId !== req.user!.id) {
        throw new AppError(403, 'Forbidden: you can only review your own booking', 'FORBIDDEN');
      }

      if (booking.status !== BookingStatus.COMPLETED) {
        throw new AppError(
          400,
          'Reviews can only be submitted after the booking is COMPLETED',
          'BOOKING_NOT_COMPLETED',
        );
      }

      if (booking.review) {
        throw new AppError(
          409,
          'A review has already been submitted for this booking',
          'REVIEW_ALREADY_EXISTS',
        );
      }

      const review = await prisma.review.create({
        data: {
          bookingId: booking.id,
          customerId: req.user!.id,
          rating: body.rating,
          comment: body.comment,
        },
      });

      res.status(201).json({ review });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
