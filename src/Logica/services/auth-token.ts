import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env';

export const AUTH_COOKIE = 'market_pulse_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  if (env.authSecret.length < 32) throw new Error('AUTH_SECRET debe tener al menos 32 caracteres.');
  return env.authSecret;
}

export function createSessionToken(userId: number): string {
  const payload = Buffer.from(JSON.stringify({ userId, exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS })).toString('base64url');
  const signature = createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string): number | null {
  try {
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;
    const expected = createHmac('sha256', getSecret()).update(payload).digest();
    const received = Buffer.from(signature, 'base64url');
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { userId?: unknown; exp?: unknown };
    if (!Number.isInteger(decoded.userId) || typeof decoded.exp !== 'number' || decoded.exp <= Date.now() / 1000) return null;
    return decoded.userId as number;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string, maxAge: number): string {
  const secure = env.nodeEnv === 'production' ? '; Secure' : '';
  return `${AUTH_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export const SESSION_DURATION = SESSION_DURATION_SECONDS;
