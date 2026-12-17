import type { Totals } from '../lib/calc';
import { change, money, tone } from '../lib/format';

/** Value, day P&L and total gain for any level of the portfolio. */
export function Summary({ totals, loading, large }: { totals: Totals; loading: boolean; large?: boolean }) {
  return (
    <dl className={large ? 'summary large' : 'summary'}>
      <div>
        <dt>Value</dt>
        <dd>{loading ? <span className="skeleton" /> : money(totals.value)}</dd>
      </div>
      <div>
        <dt>Day P&amp;L</dt>
        <dd className={tone(totals.dayPL)}>{loading ? <span className="skeleton" /> : change(totals.dayPL, totals.dayPct)}</dd>
      </div>
      <div>
        <dt>Total gain/loss</dt>
        <dd className={tone(totals.gain)}>{loading ? <span className="skeleton" /> : change(totals.gain, totals.gainPct)}</dd>
      </div>
      <div>
        <dt>Cash</dt>
        <dd>{money(totals.cash)}</dd>
      </div>
      {!loading && totals.excluded > 0 && (
        <p className="warn">⚠ {totals.excluded} holding(s) without a current price are not included.</p>
      )}
    </dl>
  );
}
