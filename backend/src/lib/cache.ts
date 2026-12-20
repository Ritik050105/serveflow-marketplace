import crypto from 'node:crypto';
import type { Request, Response } from 'express';

interface CacheRecord {
  body: string;
  etag: string;
  expiresAt: number;
}

const MAX_ENTRIES = 120;
const store = new Map<string, CacheRecord>();

function computeWeakEtag(body: string): string {
  const hash = crypto.createHash('sha256').update(body).digest('hex').slice(0, 16);
  return `W/"${hash}"`;
}

export function getCachedEntry(key: string): CacheRecord | null {
  const rec = store.get(key);
  if (!rec) return null;
  if (rec.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return rec;
}

export function setCachedEntry(key: string, payload: unknown, ttlMs = 30_000): CacheRecord {
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  const body = JSON.stringify(payload);
  const record: CacheRecord = {
    body,
    etag: computeWeakEtag(body),
    expiresAt: Date.now() + ttlMs,
  };
  store.set(key, record);
  return record;
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function clearCache(): void {
  store.clear();
}

export function serveCachedOrMiss(
  req: Request,
  res: Response,
  cacheKey: string,
  cacheControl = 'public, max-age=15, stale-while-revalidate=45',
): boolean {
  const hit = getCachedEntry(cacheKey);
  if (!hit) return false;

  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', hit.etag);
  res.setHeader('X-Cache', 'HIT');

  const ifNoneMatch = req.headers['if-none-match'];
  if (typeof ifNoneMatch === 'string' && ifNoneMatch.trim() === hit.etag) {
    res.status(304).end();
    return true;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(hit.body);
  return true;
}

export function storeAndSendJson(
  req: Request,
  res: Response,
  cacheKey: string,
  payload: unknown,
  ttlMs = 30_000,
  cacheControl = 'public, max-age=15, stale-while-revalidate=45',
): void {
  const rec = setCachedEntry(cacheKey, payload, ttlMs);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', rec.etag);
  res.setHeader('X-Cache', 'MISS');

  const ifNoneMatch = req.headers['if-none-match'];
  if (typeof ifNoneMatch === 'string' && ifNoneMatch.trim() === rec.etag) {
    res.status(304).end();
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(rec.body);
}
