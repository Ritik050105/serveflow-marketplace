const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

const LEGACY_TOKEN_KEY = 'serveflow_admin_token';
const USER_KEY = 'serveflow_admin_user';
const CSRF_COOKIE_NAME = 'mender_csrf';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  // Clean up any legacy plaintext JWT previously stored in localStorage
  if (localStorage.getItem(LEGACY_TOKEN_KEY)) {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
  // Session authentication now lives inside the HttpOnly mender_session cookie.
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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    let csrf = readCsrfCookie();
    if (!csrf && !path.includes('/auth/login') && !path.includes('/auth/register')) {
      const csrfRes = await fetch(`${API_BASE}/auth/csrf`, {
        method: 'GET',
        credentials: 'include',
      }).catch(() => null);
      const csrfJson = csrfRes ? await csrfRes.json().catch(() => null) : null;
      csrf = readCsrfCookie() ?? csrfJson?.csrfToken ?? null;
    }
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));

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

  return data as T;
}

export async function verifyServerSession<T = unknown>(): Promise<{
  user: T;
  sessionSecurity?: { transport: string; csrfProtected: boolean };
} | null> {
  try {
    const res = await apiRequest<{
      user: T;
      sessionSecurity?: { transport: string; csrfProtected: boolean };
    }>('/auth/me');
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
