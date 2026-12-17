import { useState } from 'react';
import type { Quote } from '../../shared/types';
import { holdingMetrics, marketDate, type HoldingMetrics } from '../lib/calc';
import { change, money, shares, tone, unitPrice } from '../lib/format';
import { quoteSymbol, type Holding } from '../lib/model';

interface Row {
  h: Holding;
  quote?: Quote;
  m: HoldingMetrics;
}

const COLUMNS = [
  ['Ticker', (r: Row) => r.h.ticker],
  ['Shares', (r: Row) => r.h.quantity],
  ['Avg Buy', (r: Row) => r.h.avgPrice],
  ['Price', (r: Row) => r.m.price],
  ['Day Change', (r: Row) => r.m.dayPL],
  ['Market Value', (r: Row) => r.m.marketValue],
  ['Total Gain/Loss', (r: Row) => r.m.gain],
] as const;

/** Orders values with missing ones last in both directions. */
function compare(a: string | number | null, b: string | number | null, direction: 1 | -1): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  return direction * (typeof a === 'string' ? a.localeCompare(String(b)) : a - Number(b));
}

interface Props {
  holdings: Holding[];
  quotes: Record<string, Quote>;
  loading: boolean;
  onEdit: (h: Holding) => void;
  onDelete: (h: Holding) => void;
}

/** Sortable table; on narrow screens it scrolls with a sticky ticker column. */
export function HoldingsTable({ holdings, quotes, loading, onEdit, onDelete }: Props) {
  const [sort, setSort] = useState<{ column: number; direction: 1 | -1 }>({ column: 0, direction: 1 });
  if (!holdings.length) return <p className="muted">No holdings yet.</p>;

  const rows: Row[] = holdings.map((h) => {
    const quote = quotes[quoteSymbol(h)];
    return { h, quote, m: holdingMetrics(h, quote) };
  });
  const value = COLUMNS[sort.column][1];
  rows.sort((a, b) => compare(value(a), value(b), sort.direction));

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {COLUMNS.map(([label], column) => (
              <th key={label} aria-sort={sort.column !== column ? 'none' : sort.direction === 1 ? 'ascending' : 'descending'}>
                <button onClick={() => setSort({ column, direction: sort.column === column && sort.direction === 1 ? -1 : 1 })}>
                  {label}
                  {sort.column === column && (sort.direction === 1 ? ' ↑' : ' ↓')}
                </button>
              </th>
            ))}
            <th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ h, quote, m }) => {
            const waiting = loading && !quote && !m.expired;
            const cell = (content: string) => (waiting ? <span className="skeleton" /> : content);
            return (
              <tr key={h.id}>
                <th scope="row">
                  {h.ticker}
                  {!h.option && quote?.name && (
                    <small className="name" title={quote.name}>{quote.name}</small>
                  )}
                  {h.option && <small>{h.option.expiration} ${h.option.strike} {h.option.type}</small>}
                  {m.expired && <small className="badge">Expired</small>}
                  {!waiting && !quote && !m.expired && <small className="badge">⚠ No price</small>}
                  {quote?.stale && <small className="badge">⚠ Stale</small>}
                </th>
                <td>{shares(h.quantity)}</td>
                <td>{unitPrice(h.avgPrice)}</td>
                <td>
                  {cell(unitPrice(m.price))}
                  {h.assetType === 'mutualfund' && quote && <small>NAV as of {marketDate(new Date(quote.asOf))}</small>}
                </td>
                <td className={tone(m.dayPL)}>{cell(change(m.dayPL, m.dayPct))}</td>
                <td>{cell(money(m.marketValue))}</td>
                <td className={tone(m.gain)}>{cell(change(m.gain, m.gainPct))}</td>
                <td className="row-actions">
                  <button onClick={() => onEdit(h)} aria-label={`Edit ${h.ticker}`}>Edit</button>
                  <button onClick={() => onDelete(h)} aria-label={`Delete ${h.ticker}`}>Delete</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
