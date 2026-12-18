import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';

const HKDF_APP_SALT = Buffer.from('mender-hkdf-salt-v1', 'utf8');
const SESSION_KEY_INFO = Buffer.from('mender:session-cookie:v1', 'utf8');
const FIELD_KEY_INFO = Buffer.from('mender:field-pii:v1', 'utf8');
const SESSION_AAD = Buffer.from('mender_session:v1', 'utf8');
const FIELD_AAD = Buffer.from('mender_field:v1', 'utf8');

const ENVELOPE_VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_MAXMEM = 32 * 1024 * 1024;

function deriveKey(info: Buffer): Buffer {
  const ikm = Buffer.from(env.encryptionKey, 'utf8');
  return Buffer.from(crypto.hkdfSync('sha256', ikm, HKDF_APP_SALT, info, 32));
}

function encryptAesGcm(plaintext: string, key: Buffer, aad: Buffer): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    ENVELOPE_VERSION,
    iv.toString('base64url'),
    tag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

function decryptAesGcm(envelope: string, key: Buffer, aad: Buffer): string | null {
  try {
    const parts = envelope.split('.');
    if (parts.length !== 4 || parts[0] !== ENVELOPE_VERSION) {
      return null;
    }

    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');

    if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES || ciphertext.length === 0) {
      return null;
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function sealSession(jwtToken: string): string {
  return encryptAesGcm(jwtToken, deriveKey(SESSION_KEY_INFO), SESSION_AAD);
}

export function unsealSession(envelope: string): string | null {
  return decryptAesGcm(envelope, deriveKey(SESSION_KEY_INFO), SESSION_AAD);
}

export function sealField(plaintext: string): string {
  return encryptAesGcm(plaintext, deriveKey(FIELD_KEY_INFO), FIELD_AAD);
}

export function unsealField(envelope: string): string | null {
  return decryptAesGcm(envelope, deriveKey(FIELD_KEY_INFO), FIELD_AAD);
}

function scryptAsync(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      SCRYPT_KEYLEN,
      { N: n, r, p, maxmem: SCRYPT_MAXMEM },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(password, salt, SCRYPT_N, SCRYPT_R, SCRYPT_P);
  return [
    'scrypt',
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString('base64url'),
    derived.toString('base64url'),
  ].join('$');
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return false;

  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 6) return false;

    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p)) return false;

    const salt = Buffer.from(parts[4], 'base64url');
    const expected = Buffer.from(parts[5], 'base64url');
    if (salt.length < 8 || expected.length !== SCRYPT_KEYLEN) return false;

    const actual = await scryptAsync(password, salt, n, r, p);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  }

  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    return bcrypt.compare(password, storedHash);
  }

  return false;
}

export function needsPasswordRehash(storedHash: string): boolean {
  return !storedHash.startsWith('scrypt$');
}
