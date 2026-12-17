import YahooFinance from 'yahoo-finance2';
import type { Quote, QuoteRequest } from '../../shared/types.js';

/** A swappable market data source. */
export interface QuoteProvider {
  name: string;
  /** Returns quotes for the symbols it can price; others are simply absent. */
  fetchQuotes(requests: QuoteRequest[]): Promise<Quote[]>;
}

const yahoo = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

/** Yahoo spells share classes with a dash (BRK-B). */
const yahooSymbol = (symbol: string) => symbol.replace(/\./g, '-');

/** Primary source: unofficial, covers stocks, ETFs, mutual funds and options. */
export const yahooProvider: QuoteProvider = {
  name: 'yahoo',
  async fetchQuotes(requests) {
    const bySymbol = new Map(requests.map((r) => [yahooSymbol(r.symbol), r.symbol]));
    const results = await yahoo.quote([...bySymbol.keys()]);
    return results.flatMap((q): Quote[] => {
      const symbol = bySymbol.get(q.symbol);
      if (!symbol || typeof q.regularMarketPrice !== 'number' || q.currency !== 'USD') return [];
      return [
        {
          symbol,
          name: q.longName ?? q.shortName,
          price: q.regularMarketPrice,
          previousClose: q.regularMarketPreviousClose ?? null,
          asOf: new Date(q.regularMarketTime ?? Date.now()).toISOString(),
          marketState: q.marketState === 'REGULAR' ? 'OPEN' : 'CLOSED',
          source: 'yahoo',
        },
      ];
    });
  },
};

/** Regular US hours, ignoring holidays; only used by the fallback. */
function usMarketOpen(now = new Date()): boolean {
  const ny = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const minutes = ny.getHours() * 60 + ny.getMinutes();
  return ny.getDay() % 6 !== 0 && minutes >= 570 && minutes < 960;
}

/** Fallback source for stocks and ETFs; active only when FINNHUB_API_KEY is set. */
export const finnhubProvider: QuoteProvider = {
  name: 'finnhub',
  async fetchQuotes(requests) {
    const key = process.env.FINNHUB_API_KEY;
    if (!key) return [];
    // One call per symbol; stay well under the free per-minute limit.
    const stocks = requests.filter((r) => r.assetType === 'stock').slice(0, 30);
    const results = await Promise.allSettled(
      stocks.map(async ({ symbol }): Promise<Quote | null> => {
        const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}`, {
          headers: { 'X-Finnhub-Token': key },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { c?: number; pc?: number; t?: number };
        if (!data.c || !data.t) return null;
        return {
          symbol,
          price: data.c,
          previousClose: data.pc || null,
          asOf: new Date(data.t * 1000).toISOString(),
          marketState: usMarketOpen() ? 'OPEN' : 'CLOSED',
          source: 'finnhub',
        };
      }),
    );
    return results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
  },
};
