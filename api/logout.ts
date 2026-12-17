import type { ServerResponse } from 'node:http';
import { clearedCookie } from './_lib/auth.js';
import { guardPost, send, type ApiRequest } from './_lib/http.js';

/** POST /api/logout */
export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  if (!guardPost(req, res)) return;
  res.setHeader('Set-Cookie', clearedCookie());
  send(res, 200, { ok: true });
}
