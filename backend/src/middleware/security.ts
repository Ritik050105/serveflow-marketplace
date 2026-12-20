import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const TRAVERSAL_PATTERN = /(\.\.[/\\]|%2e%2e|\.\.%2f|\.\.%5c|\\|\0|%00)/i;
const MAX_URL_LENGTH = 2048;

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Origin-Agent-Cluster', '?1');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );

  if (env.isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  next();
}

export function noStoreHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
}

export function pathTraversalAndUrlGuard(req: Request, res: Response, next: NextFunction): void {
  const rawUrl = req.originalUrl || req.url || '';
  if (rawUrl.length > MAX_URL_LENGTH) {
    res.status(414).json({ error: 'Request URI too long', code: 'URI_TOO_LONG' });
    return;
  }

  if (TRAVERSAL_PATTERN.test(rawUrl)) {
    res.status(400).json({ error: 'Invalid characters in request path', code: 'INVALID_PATH' });
    return;
  }

  next();
}

export function hppQueryGuard(req: Request, _res: Response, next: NextFunction): void {
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (DANGEROUS_KEYS.has(k)) {
        delete req.query[k];
        continue;
      }
      if (Array.isArray(v)) {
        req.query[k] = String(v[v.length - 1] ?? '');
      }
    }
  }
  next();
}

function hasDangerousObjectKey(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousObjectKey(item, depth + 1));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasDangerousObjectKey((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export function prototypePollutionGuard(req: Request, res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object' && hasDangerousObjectKey(req.body)) {
    res.status(400).json({ error: 'Disallowed object key in request payload', code: 'BAD_PAYLOAD' });
    return;
  }
  next();
}

export function strictJsonContentType(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
    const contentLength = Number(req.headers['content-length'] ?? '0');
    const hasBody = contentLength > 0 || Boolean(req.headers['transfer-encoding']);
    if (hasBody && !req.is('application/json')) {
      res.status(415).json({
        error: 'Content-Type must be application/json',
        code: 'UNSUPPORTED_MEDIA_TYPE',
      });
      return;
    }
  }
  next();
}
