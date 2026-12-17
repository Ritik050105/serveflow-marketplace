import { Router } from 'express';
import { Prisma, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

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

    const services = await prisma.service.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    res.json({ services });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const rows = await prisma.service.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    res.json({ categories: rows.map((r) => r.category) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const service = await prisma.service.findUnique({
      where: { id: req.params.id },
      include: {
        bookings: {
          where: { review: { isNot: null } },
          select: {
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
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!service) {
      throw new AppError(404, 'Service not found', 'NOT_FOUND');
    }

    const reviews = service.bookings
      .map((b) => b.review)
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const { bookings: _bookings, ...serviceData } = service;
    res.json({ service: serviceData, reviews });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole(Role.ADMIN), async (req, res, next) => {
  try {
    const body = serviceCreateSchema.parse(req.body);
    const service = await prisma.service.create({ data: body });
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
    res.json({ service });
  } catch (err) {
    next(err);
  }
});

export default router;
