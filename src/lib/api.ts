import { MAX_SYMBOLS, type QuoteRequest, type QuotesResponse } from '../../shared/types';

/** Thrown when the session has expired. */
export class UnauthorizedError extends Error {}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.ok) return data;
  const message = data.error ?? `Request failed (${res.status})`;
  throw res.status === 401 ? new UnauthorizedError(message) : new Error(message);
}

export const login = (username: string, password: string) => post('/api/login', { username, password });

export const logout = () => post('/api/logout', {});

/** Fetches quotes in as few requests as the server allows. */
export async function fetchQuotes(symbols: QuoteRequest[]): Promise<QuotesResponse> {
  const result: QuotesResponse = { quotes: {}, missing: [] };
  for (let i = 0; i < symbols.length; i += MAX_SYMBOLS) {
    const part = await post<QuotesResponse>('/api/quotes', { symbols: symbols.slice(i, i + MAX_SYMBOLS) });
    Object.assign(result.quotes, part.quotes);
    result.missing.push(...part.missing);
  }
  return result;
}
