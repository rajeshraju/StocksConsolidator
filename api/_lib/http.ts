import type { IncomingMessage, ServerResponse } from 'node:http';

/** Request as received from Vercel (body pre-parsed) or the Vite dev server (raw). */
export type ApiRequest = IncomingMessage & { body?: unknown };

const MAX_BODY_BYTES = 32_000;
const hits = new Map<string, { count: number; resetAt: number }>();

/** Writes a JSON response that is never cached. */
export function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** Client address. On Vercel the platform sets x-forwarded-for, so it can be trusted there. */
export function clientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  return first?.trim() || req.socket?.remoteAddress || 'unknown';
}

/**
 * Fixed-window rate limit. State is per serverless instance, so this is best-effort.
 * @returns true when the caller is over the limit.
 */
export function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    if (hits.size > 1000) hits.clear();
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

/**
 * Accepts only same-origin JSON POSTs. No CORS headers are ever sent.
 * @returns false after writing the error response.
 */
export function guardPost(req: ApiRequest, res: ServerResponse): boolean {
  if (req.method !== 'POST') {
    send(res, 405, { error: 'Method not allowed' });
    return false;
  }
  const { origin, host } = req.headers;
  if (origin && URL.parse(origin)?.host !== host) {
    send(res, 403, { error: 'Cross-origin requests are not allowed' });
    return false;
  }
  if (!req.headers['content-type']?.startsWith('application/json')) {
    send(res, 415, { error: 'Expected JSON' });
    return false;
  }
  return true;
}

/** Reads the JSON body; returns null when it is invalid or too large. */
export async function readJson(req: ApiRequest): Promise<Record<string, unknown> | null> {
  try {
    let body: unknown = req.body;
    if (body === undefined) {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > MAX_BODY_BYTES) return null;
      }
      body = raw;
    }
    if (typeof body === 'string') body = JSON.parse(body);
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
