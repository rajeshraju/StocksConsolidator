/** Kind of instrument held. */
export type AssetType = 'stock' | 'mutualfund' | 'option';

/** Trading session state reported by a quote provider. */
export type MarketState = 'OPEN' | 'CLOSED';

/** A symbol the client wants priced. Options use the OCC symbol. */
export interface QuoteRequest {
  symbol: string;
  assetType: AssetType;
}

/** Normalised quote, independent of the provider. */
export interface Quote {
  symbol: string;
  /** Company or fund name, when the provider supplies one. */
  name?: string;
  price: number;
  previousClose: number | null;
  /** ISO timestamp of the price. */
  asOf: string;
  marketState: MarketState;
  source: string;
  /** True when served from an old cache entry because providers failed. */
  stale?: boolean;
}

/** Response body of POST /api/quotes. */
export interface QuotesResponse {
  quotes: Record<string, Quote>;
  /** Symbols that could not be priced at all. */
  missing: string[];
}

/** Accepted ticker or OCC option symbol. */
export const SYMBOL_PATTERN = /^[A-Z][A-Z0-9.-]{0,20}$/;

/** Maximum symbols in one quote request. */
export const MAX_SYMBOLS = 200;
