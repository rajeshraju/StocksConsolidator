import type { Quote } from '../../shared/types';
import { quoteSymbol, type Holding, type SubAccount } from './model';

/** Computed values for one holding; nulls mean "cannot be calculated". */
export interface HoldingMetrics {
  price: number | null;
  marketValue: number | null;
  cost: number;
  dayPL: number | null;
  dayPct: number | null;
  gain: number | null;
  gainPct: number | null;
  expired: boolean;
}

/** Aggregated values for a sub-account, bucket or the whole portfolio. */
export interface Totals {
  /** Priced holdings plus cash. */
  value: number;
  cash: number;
  dayPL: number;
  dayPct: number | null;
  gain: number;
  gainPct: number | null;
  /** Holdings left out because they have no price or have expired. */
  excluded: number;
}

/** Calendar date in New York, as YYYY-MM-DD. */
export const marketDate = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(date);

/** Percentage of part over base, or null when base is zero. */
export const percent = (part: number, base: number) => (base === 0 ? null : (part / base) * 100);

/** Applies the calculation rules to one holding. */
export function holdingMetrics(h: Holding, quote: Quote | undefined, today = marketDate(new Date())): HoldingMetrics {
  const units = h.quantity * (h.assetType === 'option' ? 100 : 1);
  const cost = units * h.avgPrice;
  const expired = !!h.option && h.option.expiration < today;
  if (!quote || expired || !Number.isFinite(quote.price)) {
    return { price: null, marketValue: null, cost, dayPL: null, dayPct: null, gain: null, gainPct: null, expired };
  }
  const marketValue = units * quote.price;
  // Bought during the quoted session: the day started at the purchase price, not the previous close.
  const boughtThisSession = !!h.boughtOn && h.boughtOn >= marketDate(new Date(quote.asOf));
  const baseline = boughtThisSession ? h.avgPrice : quote.previousClose;
  return {
    price: quote.price,
    marketValue,
    cost,
    dayPL: baseline === null ? null : units * (quote.price - baseline),
    dayPct: baseline === null ? null : percent(quote.price - baseline, baseline),
    gain: marketValue - cost,
    gainPct: percent(marketValue - cost, cost),
    expired,
  };
}

/** Totals across sub-accounts. Cash counts toward value only. */
export function totals(subAccounts: SubAccount[], quotes: Record<string, Quote>, today?: string): Totals {
  let invested = 0;
  let cash = 0;
  let cost = 0;
  let dayPL = 0;
  let dayBase = 0;
  let excluded = 0;
  for (const sub of subAccounts) {
    cash += sub.cash;
    for (const h of sub.holdings) {
      const m = holdingMetrics(h, quotes[quoteSymbol(h)], today);
      if (m.marketValue === null) {
        excluded += 1;
        continue;
      }
      invested += m.marketValue;
      cost += m.cost;
      if (m.dayPL !== null) {
        dayPL += m.dayPL;
        dayBase += m.marketValue - m.dayPL;
      }
    }
  }
  const gain = invested - cost;
  return {
    value: invested + cash,
    cash,
    dayPL,
    dayPct: percent(dayPL, dayBase),
    gain,
    gainPct: percent(gain, cost),
    excluded,
  };
}
