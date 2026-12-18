import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ProviderStatus, Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import { CSRF_COOKIE_NAME, parseCookies, SESSION_COOKIE_NAME } from '../lib/cookies';
import { unsealSession } from '../lib/crypto';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  providerStatus: ProviderStatus;
  specialty: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authSource?: 'bearer' | 'cookie';
    }
  }
}

interface JwtPayload {
  sub: string;
  role: Role;
}

export function signToken(user: { id: string; role: Role }): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  // Mobile and programmatic Bearer token callers do not rely on implicit cookies.
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const cookies = parseCookies(req.headers.cookie);
  const hasSessionCookie = Boolean(cookies[SESSION_COOKIE_NAME]);

  // Public unauthenticated auth entry endpoints remain usable when no session cookie is attached.
  if (!hasSessionCookie && (req.path === '/api/auth/login' || req.path === '/api/auth/register')) {
    next();
    return;
  }

  if (!hasSessionCookie) {
    next();
    return;
  }

  const csrfCookie = cookies[CSRF_COOKIE_NAME] ?? '';
  const csrfHeaderRaw = req.headers['x-csrf-token'];
  const csrfHeader = Array.isArray(csrfHeaderRaw) ? csrfHeaderRaw[0] ?? '' : csrfHeaderRaw ?? '';

  if (!timingSafeMatch(csrfCookie, csrfHeader)) {
    next(new AppError(403, 'Invalid or missing CSRF protection token', 'CSRF_INVALID'));
    return;
  }

  next();
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let token: string | null = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
      req.authSource = 'bearer';
    } else {
      const cookies = parseCookies(req.headers.cookie);
      const sealed = cookies[SESSION_COOKIE_NAME];
      if (sealed) {
        const unsealed = unsealSession(sealed);
        if (!unsealed) {
          throw new AppError(401, 'Invalid or tampered encrypted session', 'UNAUTHORIZED');
        }
        token = unsealed;
        req.authSource = 'cookie';
      }
    }

    if (!token) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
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

    if (!user) {
      throw new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'Forbidden: insufficient permissions', 'FORBIDDEN'));
      return;
    }
    next();
  };
}

export function requireApprovedProvider(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    return;
  }
  if (req.user.role !== Role.PROVIDER) {
    next(new AppError(403, 'Forbidden: provider role required', 'FORBIDDEN'));
    return;
  }
  if (req.user.providerStatus !== ProviderStatus.APPROVED) {
    const reason =
      req.user.providerStatus === ProviderStatus.SUSPENDED
        ? 'Your provider account is suspended'
        : 'Your provider account is pending admin approval';
    next(new AppError(403, reason, 'PROVIDER_NOT_APPROVED'));
    return;
  }
  next();
}
