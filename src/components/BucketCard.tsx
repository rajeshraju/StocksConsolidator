import type { Quote } from '../../shared/types';
import type { UpdatePortfolio } from '../hooks/usePortfolio';
import { totals } from '../lib/calc';
import { bucketDeleteMessage } from '../lib/confirm';
import { newId, type Bucket, type SubAccount } from '../lib/model';
import { askName } from '../lib/prompts';
import { tintClass } from '../lib/tint';
import { SubAccountSection } from './SubAccountSection';
import { Summary } from './Summary';

interface Props {
  bucket: Bucket;
  colorIndex: number;
  /** Sub-accounts checked in the bucket filter. */
  shown: SubAccount[];
  open: boolean;
  onToggle: () => void;
  /** Ids of collapsed sub-accounts. */
  collapsed: string[];
  onToggleSub: (id: string) => void;
  quotes: Record<string, Quote>;
  loading: boolean;
  update: UpdatePortfolio;
}

/** Collapsible card for one brokerage account. */
export function BucketCard({ bucket, colorIndex, shown, open, onToggle, collapsed, onToggleSub, quotes, loading, update }: Props) {
  const change = (apply: (b: Bucket) => void) =>
    update((draft) => {
      const target = draft.buckets.find((b) => b.id === bucket.id);
      if (target) apply(target);
    });

  return (
    <article className={`card bucket ${tintClass(colorIndex)}`}>
      <button className="toggle" onClick={onToggle} aria-expanded={open}>
        <h2>{open ? '▾' : '▸'} {bucket.name}</h2>
      </button>
      <div className="bucket-summary">
        <Summary totals={totals(shown, quotes)} loading={loading} />
        {shown.length < bucket.subAccounts.length && (
          <small className="warn">{shown.length} of {bucket.subAccounts.length} sub-accounts selected</small>
        )}
      </div>
      {open && (
        <>
          <div className="actions">
            <button
              onClick={() => {
                const name = askName('Sub-account name (e.g. Individual, Roth IRA)');
                if (name) change((b) => b.subAccounts.push({ id: newId(), name, cash: 0, holdings: [] }));
              }}
            >
              + Sub-account
            </button>
            <button
              onClick={() => {
                const name = askName('Rename bucket', bucket.name);
                if (name) change((b) => (b.name = name));
              }}
            >
              Rename
            </button>
            <button
              className="danger"
              onClick={() => {
                if (window.confirm(bucketDeleteMessage(bucket))) {
                  update((draft) => (draft.buckets = draft.buckets.filter((b) => b.id !== bucket.id)));
                }
              }}
            >
              Delete
            </button>
          </div>
          {!bucket.subAccounts.length && <p className="muted">Add a sub-account to start entering holdings.</p>}
          {shown.map((sub) => (
            <SubAccountSection
              key={sub.id}
              open={!collapsed.includes(sub.id)}
              onToggle={() => onToggleSub(sub.id)}
              // Offset by one so an account never matches its bucket.
              colorIndex={colorIndex + 1 + bucket.subAccounts.indexOf(sub)}
              bucketId={bucket.id}
              bucketName={bucket.name} sub={sub} quotes={quotes} loading={loading} update={update} />
          ))}
        </>
      )}
    </article>
  );
}
