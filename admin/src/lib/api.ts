const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

const LEGACY_TOKEN_KEY = 'serveflow_admin_token';
const USER_KEY = 'serveflow_admin_user';
const CSRF_COOKIE_NAME = 'mender_csrf';
const CSRF_FALLBACK_KEY = 'mender_csrf_fallback';

// Bounded in-memory GET cache with TTL & automatic mutation invalidation
interface CacheEntry {
  data: unknown;
  expiresAt: number;
}
const MAX_CACHE_ENTRIES = 60;
const apiCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function defaultCacheTtlMs(path: string): number {
  if (path.startsWith('/services')) return 45_000;
  if (path.startsWith('/bookings/my') || path.startsWith('/bookings/slots')) return 20_000;
  if (path.startsWith('/admin/')) return 20_000;
  return 0;
}

export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    apiCache.clear();
    return;
  }
  for (const key of apiCache.keys()) {
    if (key.startsWith(prefix)) {
      apiCache.delete(key);
    }
  }
}

function setCacheEntry(key: string, data: unknown, ttlMs: number): void {
  if (ttlMs <= 0) return;
  if (apiCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = apiCache.keys().next().value;
    if (oldestKey) apiCache.delete(oldestKey);
  }
  apiCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  if (localStorage.getItem(LEGACY_TOKEN_KEY)) {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
  return localStorage.getItem(USER_KEY) ? 'http-only-session' : null;
}

export function getStoredUser<T = unknown>(): T | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setAuthSession(tokenOrUser: unknown, maybeUser?: unknown): void {
  if (typeof window === 'undefined') return;
  const userObj = maybeUser !== undefined ? maybeUser : tokenOrUser;
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.setItem(USER_KEY, JSON.stringify(userObj));
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(CSRF_FALLBACK_KEY);
  clearApiCache();
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    if (key === CSRF_COOKIE_NAME) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipCache?: boolean;
  cacheTtlMs?: number;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { skipCache = false, cacheTtlMs, ...fetchOptions } = options;
  const method = (fetchOptions.method ?? 'GET').toUpperCase();
  const isCacheableGet = method === 'GET' && !skipCache;
  const ttlMs = isCacheableGet ? (cacheTtlMs ?? defaultCacheTtlMs(path)) : 0;

  if (isCacheableGet && ttlMs > 0) {
    const cached = apiCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    if (cached) {
      apiCache.delete(path);
    }
    const existingFlight = inFlightRequests.get(path);
    if (existingFlight) {
      return existingFlight as Promise<T>;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers as Record<string, string> | undefined),
  };

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    let csrf =
      readCsrfCookie() ??
      (typeof window !== 'undefined' ? sessionStorage.getItem(CSRF_FALLBACK_KEY) : null);
    if (!csrf && !path.includes('/auth/login') && !path.includes('/auth/register')) {
      const csrfRes = await fetch(`${API_BASE}/auth/csrf`, {
        method: 'GET',
        credentials: 'include',
      }).catch(() => null);
      const csrfJson = csrfRes ? await csrfRes.json().catch(() => null) : null;
      csrf = readCsrfCookie() ?? csrfJson?.csrfToken ?? null;
      if (csrf && typeof window !== 'undefined') {
        sessionStorage.setItem(CSRF_FALLBACK_KEY, csrf);
      }
    }
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  const execFetch = async (): Promise<T> => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      headers,
      credentials: 'include',
    });

    const data = await res.json().catch(() => ({}));

    if (
      res.ok &&
      typeof window !== 'undefined' &&
      data &&
      typeof (data as { csrfToken?: unknown }).csrfToken === 'string'
    ) {
      sessionStorage.setItem(CSRF_FALLBACK_KEY, (data as { csrfToken: string }).csrfToken);
    }

    if (!res.ok) {
      if (
        res.status === 401 &&
        typeof window !== 'undefined' &&
        !path.includes('/auth/login') &&
        !path.includes('/auth/register')
      ) {
        clearAuthSession();
        window.dispatchEvent(new Event('serveflow-auth-changed'));
        if (!path.includes('/auth/me')) {
          window.location.href = '/login';
        }
      }
      const firstDetail =
        Array.isArray(data.details) && data.details[0]?.message
          ? String(data.details[0].message)
          : null;
      throw new ApiError(res.status, firstDetail ?? data.error ?? 'Request failed', data.code);
    }

    if (method === 'GET' && ttlMs > 0) {
      setCacheEntry(path, data, ttlMs);
    } else if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      if (path.startsWith('/services')) {
        clearApiCache('/services');
        clearApiCache('/admin/');
      } else if (path.startsWith('/bookings') || path.startsWith('/admin')) {
        clearApiCache('/services');
        clearApiCache('/bookings/my');
        clearApiCache('/admin/');
      }
    }

    return data as T;
  };

  if (isCacheableGet && ttlMs > 0) {
    const p = execFetch().finally(() => inFlightRequests.delete(path));
    inFlightRequests.set(path, p);
    return p;
  }

  return execFetch();
}

export async function verifyServerSession<T = unknown>(): Promise<{
  user: T;
  sessionSecurity?: { transport: string; csrfProtected: boolean };
} | null> {
  try {
    const res = await apiRequest<{
      user: T;
      sessionSecurity?: { transport: string; csrfProtected: boolean };
    }>('/auth/me', { skipCache: true });
    if (res?.user) {
      setAuthSession(res.user);
      return res;
    }
    return null;
  } catch {
    clearAuthSession();
    return null;
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Always clear client cache even if API server was momentarily unreachable
  } finally {
    clearAuthSession();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('serveflow-auth-changed'));
    }
  }
}
