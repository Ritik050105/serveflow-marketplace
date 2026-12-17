import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { ProviderStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { authenticate, signToken } from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().max(25).optional(),
  role: z.enum(['CUSTOMER', 'PROVIDER']).default('CUSTOMER'),
  specialty: z.string().trim().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const role = body.role === 'PROVIDER' ? Role.PROVIDER : Role.CUSTOMER;
    const providerStatus =
      role === Role.PROVIDER ? ProviderStatus.PENDING : ProviderStatus.APPROVED;

    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash,
        phone: body.phone ?? null,
        role,
        providerStatus,
        specialty: role === Role.PROVIDER ? (body.specialty ?? null) : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        providerStatus: true,
        specialty: true,
        createdAt: true,
      },
    });

    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);

    const userRecord = await prisma.user.findUnique({ where: { email: body.email } });
    if (!userRecord) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(body.password, userRecord.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const token = signToken(userRecord);
    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
      providerStatus: userRecord.providerStatus,
      specialty: userRecord.specialty,
      createdAt: userRecord.createdAt,
    };

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
