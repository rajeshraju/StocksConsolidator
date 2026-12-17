import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Quote, QuoteRequest } from '../../shared/types';
import { fetchQuotes, UnauthorizedError } from '../lib/api';
import { quoteSymbol, type Portfolio } from '../lib/model';

/** Polls quotes for every unique symbol while the tab is visible. */
export function useQuotes(portfolio: Portfolio, seconds: number, onExpired: () => void) {
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);
  const lastRun = useRef(0);

  // A string key, so editing cash or names does not trigger a refetch.
  const key = useMemo(() => {
    const unique = new Map<string, QuoteRequest>();
    for (const bucket of portfolio.buckets)
      for (const sub of bucket.subAccounts)
        for (const h of sub.holdings) {
          const symbol = quoteSymbol(h);
          unique.set(symbol, { symbol, assetType: h.assetType });
        }
    return JSON.stringify([...unique.values()].sort((a, b) => a.symbol.localeCompare(b.symbol)));
  }, [portfolio]);
  const latestKey = useRef(key);
  latestKey.current = key;

  const refresh = useCallback(async () => {
    const requested = latestKey.current;
    const symbols = JSON.parse(requested) as QuoteRequest[];
    if (!symbols.length || inFlight.current) return;
    inFlight.current = true;
    lastRun.current = Date.now();
    setLoading(true);
    try {
      const result = await fetchQuotes(symbols);
      setQuotes((old) => {
        const next = { ...old, ...result.quotes };
        // Keep the last price for a symbol that failed this time, but flag it.
        for (const symbol of result.missing) if (next[symbol]) next[symbol] = { ...next[symbol], stale: true };
        return next;
      });
      setUpdatedAt(new Date());
      setError('');
    } catch (e) {
      if (e instanceof UnauthorizedError) onExpired();
      else setError(e instanceof Error ? e.message : 'Could not load quotes');
    } finally {
      inFlight.current = false;
      setLoading(false);
      // Symbols changed while this request was running.
      if (latestKey.current !== requested) void refresh();
    }
  }, [onExpired]);

  useEffect(() => {
    void refresh();
  }, [key, refresh]);

  useEffect(() => {
    let timer: number | undefined;
    const start = () => {
      window.clearInterval(timer);
      if (document.hidden) return;
      if (Date.now() - lastRun.current >= seconds * 1000) void refresh();
      timer = window.setInterval(() => void refresh(), seconds * 1000);
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, [seconds, refresh]);

  /** Manual refresh, ignoring rapid repeat clicks. */
  const manualRefresh = useCallback(() => {
    if (Date.now() - lastRun.current > 3000) void refresh();
  }, [refresh]);

  return { quotes, updatedAt, error, loading, refresh: manualRefresh };
}
