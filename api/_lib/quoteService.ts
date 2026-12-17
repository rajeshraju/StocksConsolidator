import type { Quote, QuoteRequest, QuotesResponse } from '../../shared/types.js';
import { finnhubProvider, yahooProvider, type QuoteProvider } from './providers.js';

const TTL_MS = 15_000;
const FUND_TTL_MS = 15 * 60_000;
const cache = new Map<string, { quote: Quote; fetchedAt: number }>();

/**
 * Prices each unique symbol once, using cache first, then providers in order.
 * Falls back to old cached values (marked stale) when every provider fails.
 */
export async function getQuotes(
  requests: QuoteRequest[],
  providers: QuoteProvider[] = [yahooProvider, finnhubProvider],
  now = Date.now(),
): Promise<QuotesResponse> {
  const unique = new Map(requests.map((r) => [r.symbol, r]));
  const quotes: Record<string, Quote> = {};
  let pending = [...unique.values()].filter((r) => {
    const hit = cache.get(r.symbol);
    const ttl = r.assetType === 'mutualfund' ? FUND_TTL_MS : TTL_MS;
    if (!hit || now - hit.fetchedAt >= ttl) return true;
    quotes[r.symbol] = hit.quote;
    return false;
  });

  for (const provider of providers) {
    if (!pending.length) break;
    try {
      for (const quote of await provider.fetchQuotes(pending)) {
        // The fallback has no names, so keep the one already known.
        const named = { ...quote, name: quote.name ?? cache.get(quote.symbol)?.quote.name };
        quotes[quote.symbol] = named;
        cache.set(quote.symbol, { quote: named, fetchedAt: now });
      }
    } catch (error) {
      console.error(`Provider ${provider.name} failed:`, error instanceof Error ? error.message : error);
    }
    pending = pending.filter((r) => !quotes[r.symbol]);
  }

  const missing: string[] = [];
  for (const { symbol } of pending) {
    const old = cache.get(symbol);
    if (old) quotes[symbol] = { ...old.quote, stale: true };
    else missing.push(symbol);
  }
  return { quotes, missing };
}
