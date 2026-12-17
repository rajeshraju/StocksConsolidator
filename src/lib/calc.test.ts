import { describe, expect, it } from 'vitest';
import type { Quote } from '../../shared/types';
import { holdingMetrics, totals } from './calc';
import { parsePortfolio, quoteSymbol, type Holding } from './model';

const stock: Holding = { id: '1', assetType: 'stock', ticker: 'AAPL', quantity: 10, avgPrice: 100 };
const option: Holding = {
  id: '2',
  assetType: 'option',
  ticker: 'AAPL',
  quantity: 2,
  avgPrice: 3,
  option: { expiration: '2027-01-15', strike: 250, type: 'call' },
};
const quote = (symbol: string, price: number, previousClose: number | null): Quote => ({
  symbol,
  price,
  previousClose,
  asOf: '2026-12-16T18:00:00Z',
  marketState: 'OPEN',
  source: 'test',
});
const today = '2026-12-16';

describe('holdingMetrics', () => {
  it('computes value, day P&L and gain', () => {
    const m = holdingMetrics(stock, quote('AAPL', 110, 108), today);
    expect(m).toMatchObject({ marketValue: 1100, dayPL: 20, gain: 100, gainPct: 10 });
  });

  it('applies the 100x multiplier to every option figure', () => {
    const m = holdingMetrics(option, quote(quoteSymbol(option), 4, 3.5), today);
    expect(m).toMatchObject({ marketValue: 800, cost: 600, dayPL: 100, gain: 200 });
  });

  it('measures same-day buys from the purchase price', () => {
    const m = holdingMetrics({ ...stock, boughtOn: today }, quote('AAPL', 110, 90), today);
    expect(m.dayPL).toBe(100);
  });

  it('handles missing prices and expired options', () => {
    expect(holdingMetrics(stock, undefined, today).marketValue).toBeNull();
    expect(holdingMetrics(option, quote('x', 4, 3), '2027-02-01').expired).toBe(true);
  });
});

describe('totals', () => {
  it('adds cash to value only and skips unpriced holdings', () => {
    const sub = { id: 's', name: 'IRA', cash: 500, holdings: [stock, { ...stock, id: '3', ticker: 'ZZZ' }] };
    const t = totals([sub], { AAPL: quote('AAPL', 110, 100) }, today);
    expect(t).toMatchObject({ value: 1600, cash: 500, dayPL: 100, dayPct: 10, gain: 100, gainPct: 10, excluded: 1 });
  });

  it('returns null percentages for an empty portfolio', () => {
    expect(totals([], {})).toMatchObject({ value: 0, dayPct: null, gainPct: null });
  });
});

describe('model', () => {
  it('builds OCC option symbols', () => {
    expect(quoteSymbol(option)).toBe('AAPL270115C00250000');
  });

  it('rejects invalid imports', () => {
    const bad = { version: 1, buckets: [{ id: 'b', name: 'B', subAccounts: [{ id: 's', name: 'S', cash: 'x', holdings: [] }] }] };
    expect(() => parsePortfolio(bad)).toThrow();
  });
});
