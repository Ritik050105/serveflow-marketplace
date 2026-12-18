import type { NextFunction, Request, Response } from 'express';

interface WindowEntry {
  timestamps: number[];
}

interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

const stores = new Set<Map<string, WindowEntry>>();

export function resetAuthRateLimits(): void {
  for (const store of stores) {
    store.clear();
  }
}

export function createSlidingWindowRateLimiter(options: RateLimiterOptions) {
  const hits = new Map<string, WindowEntry>();
  stores.add(hits);

  const sweep = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, entry] of hits.entries()) {
      const active = entry.timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        hits.delete(key);
      } else {
        entry.timestamps = active;
      }
    }
  }, options.windowMs);
  sweep.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const key = email ? `${options.keyPrefix}:${ip}:${email}` : `${options.keyPrefix}:${ip}`;

    const entry = hits.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= options.maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: 'Too many authentication attempts. Please wait before retrying.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    entry.timestamps.push(now);
    hits.set(key, entry);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader(
      'X-RateLimit-Remaining',
      String(Math.max(0, options.maxRequests - entry.timestamps.length)),
    );
    next();
  };
}

export const loginRateLimiter = createSlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'login',
});

export const registerRateLimiter = createSlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  keyPrefix: 'register',
});
