import type { ServerResponse } from 'node:http';
import { sessionCookie, verifyCredentials } from './_lib/auth.js';
import { clientIp, guardPost, rateLimited, readJson, send, type ApiRequest } from './_lib/http.js';

/** POST /api/login */
export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  if (!guardPost(req, res)) return;
  if (rateLimited(`login:${clientIp(req)}`, 5, 15 * 60_000)) {
    return send(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' });
  }
  const body = await readJson(req);
  const { username, password } = body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 200) {
    return send(res, 400, { error: 'Enter a userid and password' });
  }
  try {
    if (!(await verifyCredentials(username, password))) {
      return send(res, 401, { error: 'Wrong userid or password' });
    }
    res.setHeader('Set-Cookie', await sessionCookie(username));
    send(res, 200, { ok: true });
  } catch (error) {
    console.error('Login failed:', error instanceof Error ? error.message : error);
    send(res, 500, { error: 'Server is not configured. Check the environment variables.' });
  }
}
