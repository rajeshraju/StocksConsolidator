import type { ServerResponse } from 'node:http';
import { MAX_SYMBOLS, SYMBOL_PATTERN, type AssetType, type QuoteRequest } from '../shared/types.js';
import { isAuthenticated } from './_lib/auth.js';
import { clientIp, guardPost, rateLimited, readJson, send, type ApiRequest } from './_lib/http.js';
import { getQuotes } from './_lib/quoteService.js';

const ASSET_TYPES: AssetType[] = ['stock', 'mutualfund', 'option'];

function isRequest(value: unknown): value is QuoteRequest {
  const r = value as QuoteRequest | null;
  return !!r && typeof r.symbol === 'string' && SYMBOL_PATTERN.test(r.symbol) && ASSET_TYPES.includes(r.assetType);
}

/** POST /api/quotes: batch price lookup for signed-in users. */
export default async function handler(req: ApiRequest, res: ServerResponse): Promise<void> {
  if (!guardPost(req, res)) return;
  if (rateLimited(`quotes:${clientIp(req)}`, 30, 60_000)) {
    return send(res, 429, { error: 'Too many requests' });
  }
  try {
    if (!(await isAuthenticated(req))) return send(res, 401, { error: 'Session expired' });
    const symbols = (await readJson(req))?.symbols;
    if (!Array.isArray(symbols) || symbols.length > MAX_SYMBOLS || !symbols.every(isRequest)) {
      return send(res, 400, { error: 'Invalid symbol list' });
    }
    send(res, 200, await getQuotes(symbols));
  } catch (error) {
    console.error('Quotes failed:', error instanceof Error ? error.message : error);
    send(res, 502, { error: 'Could not load quotes' });
  }
}
