import { Router } from 'express';
import { BookingStatus, Prisma, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { invalidateCachePrefix, serveCachedOrMiss, storeAndSendJson } from '../lib/cache';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

function computeServiceStats(
  bookings: Array<{ status: BookingStatus; review: { rating: number } | null }>,
) {
  const ratings = bookings
    .map((b) => b.review?.rating)
    .filter((r): r is number => typeof r === 'number');
  const reviewCount = ratings.length;
  const avgRating =
    reviewCount > 0
      ? Number((ratings.reduce((sum, r) => sum + r, 0) / reviewCount).toFixed(1))
      : null;
  const bookingCount = bookings.filter((b) => b.status !== BookingStatus.CANCELLED).length;
  return { avgRating, reviewCount, bookingCount };
}

const serviceCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(500),
  basePrice: z.coerce.number().positive('Price must be positive'),
  durationMinutes: z.coerce.number().int().min(15).max(480),
  isActive: z.boolean().optional().default(true),
});

const serviceUpdateSchema = serviceCreateSchema.partial();

router.get('/', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';

    const cacheKey = `services:list:${category.toLowerCase()}|${q.toLowerCase()}|${sort.toLowerCase()}`;
    if (serveCachedOrMiss(req, res, cacheKey)) return;

    const where: Prisma.ServiceWhereInput = {
      isActive: true,
    };

    if (category && category.toUpperCase() !== 'ALL') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rawServices = await prisma.service.findMany({
      where,
      include: {
        bookings: {
          select: {
            status: true,
            review: { select: { rating: true } },
          },
        },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    const services = rawServices.map(({ bookings, ...svc }) => ({
      ...svc,
      ...computeServiceStats(bookings),
    }));

    services.sort((a, b) => {
      switch (sort) {
        case 'featured':
          return (
            b.bookingCount - a.bookingCount ||
            (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
            a.category.localeCompare(b.category) ||
            a.name.localeCompare(b.name)
          );
        case 'price_asc':
          return a.basePrice - b.basePrice || a.name.localeCompare(b.name);
        case 'price_desc':
          return b.basePrice - a.basePrice || a.name.localeCompare(b.name);
        case 'duration_asc':
          return a.durationMinutes - b.durationMinutes || a.name.localeCompare(b.name);
        case 'rating_desc':
          return (
            (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
            b.reviewCount - a.reviewCount ||
            a.name.localeCompare(b.name)
          );
        case 'name_asc':
          return a.name.localeCompare(b.name);
        default:
          return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
      }
    });

    storeAndSendJson(req, res, cacheKey, { services }, 30_000);
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const cacheKey = 'services:categories';
    if (serveCachedOrMiss(req, res, cacheKey, 'public, max-age=30, stale-while-revalidate=90')) return;

    const rows = await prisma.service.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    storeAndSendJson(
      req,
      res,
      cacheKey,
      { categories: rows.map((r) => r.category) },
      60_000,
      'public, max-age=30, stale-while-revalidate=90',
    );
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const cacheKey = `services:item:${id}`;
    if (serveCachedOrMiss(req, res, cacheKey)) return;

    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        bookings: {
          select: {
            status: true,
            review: {
              select: {
                id: true,
                rating: true,
                comment: true,
                createdAt: true,
                customer: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!service) {
      throw new AppError(404, 'Service not found', 'NOT_FOUND');
    }

    const stats = computeServiceStats(service.bookings);
    const reviews = service.bookings
      .map((b) => b.review)
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .slice(0, 10);

    const { bookings: _bookings, ...serviceData } = service;
    storeAndSendJson(req, res, cacheKey, { service: { ...serviceData, ...stats }, reviews }, 30_000);
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole(Role.ADMIN), async (req, res, next) => {
  try {
    const body = serviceCreateSchema.parse(req.body);
    const service = await prisma.service.create({ data: body });
    invalidateCachePrefix('services:');
    res.status(201).json({ service });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requireRole(Role.ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const body = serviceUpdateSchema.parse(req.body);

    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Service not found', 'NOT_FOUND');
    }

    const service = await prisma.service.update({
      where: { id },
      data: body,
    });
    invalidateCachePrefix('services:');
    res.json({ service });
  } catch (err) {
    next(err);
  }
});

export default router;
