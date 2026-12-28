import { createHmac, timingSafeEqual } from 'node:crypto';
import { DomainError } from '../domain/errors.js';

const TOKEN_LIFETIME_SECONDS = 60 * 60;

function requireSecret(secret) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('AUTH_TOKEN_SECRET must contain at least 32 characters');
  }
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function invalidToken() {
  return new DomainError('UNAUTHENTICATED', 'A valid bearer token is required');
}

function signature(content, secret) {
  return createHmac('sha256', secret).update(content).digest();
}

export function signToken(claims, secret, { expiresInSeconds = TOKEN_LIFETIME_SECONDS, now = Date.now() } = {}) {
  requireSecret(secret);
  if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds <= 0) {
    throw new TypeError('expiresInSeconds must be a positive integer');
  }
  const issuedAt = Math.floor(now / 1000);
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({ ...claims, iat: issuedAt, exp: issuedAt + expiresInSeconds });
  const content = `${header}.${payload}`;
  return `${content}.${signature(content, secret).toString('base64url')}`;
}

export function verifyToken(token, secret, { now = Date.now() } = {}) {
  requireSecret(secret);
  if (typeof token !== 'string') throw invalidToken();
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => part.length === 0)) throw invalidToken();

  let header;
  let payload;
  let providedSignature;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    providedSignature = Buffer.from(parts[2], 'base64url');
  } catch {
    throw invalidToken();
  }
  if (!header || header.alg !== 'HS256') throw invalidToken();

  const expectedSignature = signature(`${parts[0]}.${parts[1]}`, secret);
  if (providedSignature.length !== expectedSignature.length
    || !timingSafeEqual(providedSignature, expectedSignature)) {
    throw invalidToken();
  }
  if (!payload || !Number.isSafeInteger(payload.exp) || payload.exp <= Math.floor(now / 1000)
    || !Number.isSafeInteger(payload.iat) || payload.iat > Math.floor(now / 1000)
    || typeof payload.sub !== 'string' || !['attendee', 'organizer', 'staff'].includes(payload.role)) {
    throw invalidToken();
  }
  return payload;
}
