import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProd = nodeEnv === 'production';

function parseDurationMs(raw: string, fallbackMs: number): number {
  const trimmed = raw.trim();
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (!match) {
    const asNum = Number(trimmed);
    return Number.isFinite(asNum) && asNum > 0 ? asNum * 1000 : fallbackMs;
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return value * (multipliers[unit] ?? 1000);
}

const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '7d';
const corsOrigin = process.env.CORS_ORIGIN ?? '*';
const encryptionKey = process.env.ENCRYPTION_KEY ?? jwtSecret;

if (isProd) {
  if (jwtSecret === 'dev-secret-change-me-in-production' || jwtSecret.length < 32) {
    throw new Error('Production requires a strong JWT_SECRET (>= 32 characters).');
  }
  if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length < 32) {
    throw new Error('Production requires a dedicated ENCRYPTION_KEY (>= 32 characters).');
  }
  if (corsOrigin.trim() === '*') {
    throw new Error('Production requires an explicit CORS_ORIGIN allowlist instead of "*".');
  }
}

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret,
  jwtExpiresIn,
  encryptionKey,
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
  sessionMaxAgeMs: parseDurationMs(jwtExpiresIn, 7 * 24 * 60 * 60 * 1000),
  corsOrigin,
  corsOrigins: corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};
