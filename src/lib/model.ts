import { SYMBOL_PATTERN, type AssetType } from '../../shared/types';

/** Contract details of an option holding. */
export interface OptionDetails {
  expiration: string;
  strike: number;
  type: 'call' | 'put';
}

/** One position. `ticker` is the underlying for options. */
export interface Holding {
  id: string;
  assetType: AssetType;
  ticker: string;
  quantity: number;
  avgPrice: number;
  /** Purchase date (YYYY-MM-DD), used for same-day P&L. */
  boughtOn?: string;
  option?: OptionDetails;
}

/** Sub-account such as Individual or Roth IRA. */
export interface SubAccount {
  id: string;
  name: string;
  cash: number;
  holdings: Holding[];
}

/** One brokerage account. */
export interface Bucket {
  id: string;
  name: string;
  subAccounts: SubAccount[];
}

/** Everything the user has entered. */
export interface Portfolio {
  version: 1;
  buckets: Bucket[];
}

export const emptyPortfolio = (): Portfolio => ({ version: 1, buckets: [] });

export const newId = () => crypto.randomUUID();

/** Symbol sent to the quote provider (OCC format for options). */
export function quoteSymbol(h: Holding): string {
  if (!h.option) return h.ticker;
  const { expiration, type, strike } = h.option;
  const date = expiration.slice(2).replace(/-/g, '');
  const price = String(Math.round(strike * 1000)).padStart(8, '0');
  return `${h.ticker.replace(/[.-]/g, '')}${date}${type === 'call' ? 'C' : 'P'}${price}`;
}

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
const isDate = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isText = (s: unknown) => typeof s === 'string' && s.length > 0 && s.length <= 100;

/** Returns friendly errors keyed by field; empty when the holding is valid. */
export function validateHolding(h: Holding): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!['stock', 'mutualfund', 'option'].includes(h.assetType)) errors.assetType = 'Choose an asset type.';
  if (typeof h.ticker !== 'string' || !SYMBOL_PATTERN.test(h.ticker) || h.ticker.length > 10) {
    errors.ticker = 'Enter a ticker such as AAPL or BRK.B.';
  }
  if (!positive(h.quantity)) errors.quantity = 'Enter a number greater than 0.';
  if (!positive(h.avgPrice)) errors.avgPrice = 'Enter a price greater than 0.';
  if (h.boughtOn !== undefined && !isDate(h.boughtOn)) errors.boughtOn = 'Enter a valid date.';
  if (h.assetType === 'option') {
    if (!h.option || !isDate(h.option.expiration)) errors.expiration = 'Enter the expiration date.';
    if (!h.option || !positive(h.option.strike)) errors.strike = 'Enter a strike greater than 0.';
    if (!h.option || !['call', 'put'].includes(h.option.type)) errors.type = 'Choose call or put.';
  }
  return errors;
}

/** Validates untrusted JSON (import or decrypted storage). Throws on any bad field. */
export function parsePortfolio(data: unknown): Portfolio {
  const fail = () => new Error('This is not a valid portfolio file.');
  const p = data as Portfolio;
  if (p?.version !== 1 || !Array.isArray(p.buckets)) throw fail();
  for (const bucket of p.buckets) {
    if (!isText(bucket?.id) || !isText(bucket.name) || !Array.isArray(bucket.subAccounts)) throw fail();
    for (const sub of bucket.subAccounts) {
      if (!isText(sub?.id) || !isText(sub.name) || !Number.isFinite(sub.cash) || !Array.isArray(sub.holdings)) throw fail();
      for (const h of sub.holdings) {
        if (!isText(h?.id) || Object.keys(validateHolding(h)).length) throw fail();
        if ((h.assetType === 'option') !== !!h.option) throw fail();
      }
    }
  }
  return p;
}
