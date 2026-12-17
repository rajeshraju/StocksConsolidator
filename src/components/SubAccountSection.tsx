import { useState } from 'react';
import type { Quote } from '../../shared/types';
import type { UpdatePortfolio } from '../hooks/usePortfolio';
import { totals } from '../lib/calc';
import { holdingDeleteMessage, subAccountDeleteMessage } from '../lib/confirm';
import { askName } from '../lib/prompts';
import { tintClass } from '../lib/tint';
import type { Holding, Portfolio, SubAccount } from '../lib/model';
import { HoldingForm } from './HoldingForm';
import { HoldingsTable } from './HoldingsTable';
import { Summary } from './Summary';

interface Props {
  bucketId: string;
  bucketName: string;
  colorIndex: number;
  open: boolean;
  onToggle: () => void;
  sub: SubAccount;
  quotes: Record<string, Quote>;
  loading: boolean;
  update: UpdatePortfolio;
}

/** One sub-account: subtotals, cash balance and holdings. */
export function SubAccountSection({ bucketId, bucketName, colorIndex, open, onToggle, sub, quotes, loading, update }: Props) {
  const [editing, setEditing] = useState<Holding | 'new' | null>(null);

  const find = (draft: Portfolio) =>
    draft.buckets.find((b) => b.id === bucketId)?.subAccounts.find((s) => s.id === sub.id);
  const change = (apply: (s: SubAccount) => void) =>
    update((draft) => {
      const target = find(draft);
      if (target) apply(target);
    });

  function save(holding: Holding) {
    change((s) => {
      const index = s.holdings.findIndex((h) => h.id === holding.id);
      if (index < 0) s.holdings.push(holding);
      else s.holdings[index] = holding;
    });
    setEditing(null);
  }

  function rename() {
    const name = askName('Rename sub-account', sub.name);
    if (name) change((s) => (s.name = name));
  }

  function remove() {
    if (!window.confirm(subAccountDeleteMessage(sub, bucketName))) return;
    update((draft) => {
      const bucket = draft.buckets.find((b) => b.id === bucketId);
      if (bucket) bucket.subAccounts = bucket.subAccounts.filter((s) => s.id !== sub.id);
    });
  }

  return (
    <section className={`sub ${tintClass(colorIndex)}`}>
      <header>
        <h3>
          <button className="toggle" onClick={onToggle} aria-expanded={open}>
            <span aria-hidden="true">{open ? '▾' : '▸'}</span> {sub.name}
          </button>
        </h3>
        <div className="actions">
          <button onClick={rename}>Rename</button>
          <button className="danger" onClick={remove}>Delete</button>
        </div>
      </header>
      <Summary totals={totals([sub], quotes)} loading={loading} />
      <div hidden={!open}>
        <label className="cash">
          Cash balance ($)
          <input
            key={sub.cash}
            type="number"
            step="0.01"
            inputMode="decimal"
            defaultValue={sub.cash}
            onBlur={(e) => {
              const cash = Number(e.target.value);
              if (e.target.value !== '' && Number.isFinite(cash) && cash !== sub.cash) change((s) => (s.cash = cash));
              else e.target.value = String(sub.cash);
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
        <HoldingsTable
          holdings={sub.holdings}
          quotes={quotes}
          loading={loading}
          onEdit={setEditing}
          onDelete={(h) => {
            if (window.confirm(holdingDeleteMessage(h, sub.name, bucketName))) {
              change((s) => (s.holdings = s.holdings.filter((x) => x.id !== h.id)));
            }
          }}
        />
        {editing ? (
          <HoldingForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <button onClick={() => setEditing('new')}>+ Add holding</button>
        )}
      </div>
    </section>
  );
}
