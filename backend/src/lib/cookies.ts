import crypto from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import { env } from '../config/env';
import { sealSession } from './crypto';

export const SESSION_COOKIE_NAME = 'mender_session';
export const CSRF_COOKIE_NAME = 'mender_csrf';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function baseCookieOptions(httpOnly: boolean): CookieOptions {
  return {
    httpOnly,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    secure: env.cookieSecure,
    path: '/',
    maxAge: env.sessionMaxAgeMs,
  };
}

export function setCsrfCookie(res: Response, csrfToken = generateCsrfToken()): string {
  res.cookie(CSRF_COOKIE_NAME, csrfToken, baseCookieOptions(false));
  return csrfToken;
}

export function setAuthCookies(res: Response, jwtToken: string): string {
  const sealedSession = sealSession(jwtToken);
  const csrfToken = generateCsrfToken();
  res.cookie(SESSION_COOKIE_NAME, sealedSession, baseCookieOptions(true));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, baseCookieOptions(false));
  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  const sameSite = env.cookieSecure ? 'none' : 'lax';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite,
    secure: env.cookieSecure,
    path: '/',
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    sameSite,
    secure: env.cookieSecure,
    path: '/',
  });
}
