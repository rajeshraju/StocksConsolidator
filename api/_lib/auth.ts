import { timingSafeEqual, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { ApiRequest } from './http.js';

const COOKIE = 'session';
const SESSION_SECONDS = 12 * 60 * 60;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function secret(): Uint8Array {
  const value = requireEnv('SESSION_SECRET');
  if (value.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return new TextEncoder().encode(value);
}

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Checks a userid and password against the configured credentials. */
export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const expectedUser = requireEnv('APP_USERNAME');
  // Base64 avoids `$` expansion mangling the bcrypt hash in .env files.
  const hash = Buffer.from(requireEnv('APP_PASSWORD_HASH_B64'), 'base64').toString('utf8');
  const passwordOk = await bcrypt.compare(password, hash);
  const userOk = timingSafeEqual(digest(username), digest(expectedUser));
  return passwordOk && userOk;
}

function cookie(value: string, maxAge: number): string {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

/** Builds the Set-Cookie value for a new session. */
export async function sessionCookie(username: string): Promise<string> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret());
  return cookie(token, SESSION_SECONDS);
}

/** Set-Cookie value that removes the session. */
export const clearedCookie = () => cookie('', 0);

/** True when the request carries a valid, unexpired session. */
export async function isAuthenticated(req: ApiRequest): Promise<boolean> {
  const token = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];
  if (!token) return false;
  try {
    await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}
