import { Router } from 'express';
import { ProviderStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { authenticate, signToken } from '../middleware/auth';
import { loginRateLimiter, registerRateLimiter } from '../middleware/rateLimit';
import { hashPassword, needsPasswordRehash, verifyPassword } from '../lib/crypto';
import { clearAuthCookies, parseCookies, setAuthCookies, setCsrfCookie, CSRF_COOKIE_NAME } from '../lib/cookies';
import { sanitizeUser } from '../lib/sanitize';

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

const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    phone: z
      .string()
      .trim()
      .max(25, 'Phone number cannot exceed 25 characters')
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v)),
    specialty: z
      .string()
      .trim()
      .max(100, 'Specialty cannot exceed 100 characters')
      .nullable()
      .optional()
      .transform((v) => (v === '' ? null : v)),
  })
  .strict()
  .refine(
    (d) => d.name !== undefined || d.phone !== undefined || d.specialty !== undefined,
    { message: 'At least one profile field must be provided' },
  );

router.get('/csrf', (req, res) => {
  const existing = parseCookies(req.headers.cookie)[CSRF_COOKIE_NAME];
  const csrfToken = setCsrfCookie(res, existing || undefined);
  res.json({ csrfToken });
});

router.post('/csrf/rotate', authenticate, (_req, res) => {
  const csrfToken = setCsrfCookie(res);
  res.json({ csrfToken, rotatedAt: new Date().toISOString() });
});

router.post('/register', registerRateLimiter, async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(body.password);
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
    setAuthCookies(res, token);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);

    const userRecord = await prisma.user.findUnique({ where: { email: body.email } });
    if (!userRecord) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(body.password, userRecord.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (needsPasswordRehash(userRecord.passwordHash)) {
      const upgradedHash = await hashPassword(body.password);
      await prisma.user
        .update({
          where: { id: userRecord.id },
          data: { passwordHash: upgradedHash },
        })
        .catch(() => undefined);
    }

    const token = signToken(userRecord);
    setAuthCookies(res, token);

    const user = sanitizeUser({
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      phone: userRecord.phone,
      role: userRecord.role,
      providerStatus: userRecord.providerStatus,
      specialty: userRecord.specialty,
      createdAt: userRecord.createdAt,
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ ok: true });
});

router.get('/me', authenticate, (req, res) => {
  res.json({
    user: req.user,
    sessionSecurity: {
      transport: req.authSource === 'cookie' ? 'HttpOnly AES-256-GCM Cookie' : 'Signed Bearer Token',
      csrfProtected: req.authSource === 'cookie',
    },
  });
});

router.patch('/me', authenticate, async (req, res, next) => {
  try {
    const body = updateMeSchema.parse(req.body);

    if (body.specialty !== undefined && req.user!.role !== Role.PROVIDER) {
      throw new AppError(403, 'Only providers can update trade specialty', 'FORBIDDEN');
    }

    const updateData: {
      name?: string;
      phone?: string | null;
      specialty?: string | null;
    } = {};

    if (body.name !== undefined) updateData.name = body.name;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.specialty !== undefined && req.user!.role === Role.PROVIDER) {
      updateData.specialty = body.specialty;
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: updateData,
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

    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
