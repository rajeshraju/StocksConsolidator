import { useState } from 'react';
import { usePortfolio } from '../hooks/usePortfolio';
import { useQuotes } from '../hooks/useQuotes';
import { totals } from '../lib/calc';
import { newId, quoteSymbol } from '../lib/model';
import { askName } from '../lib/prompts';
import { bucketState, selectedSubs } from '../lib/selection';
import { byName } from '../lib/sort';
import { Backup } from './Backup';
import { BucketCard } from './BucketCard';
import { BucketFilter } from './BucketFilter';
import type { Session } from './Login';
import { Summary } from './Summary';
import { TextSizePicker } from './TextSizePicker';
import { ThemeToggle } from './ThemeToggle';

const INTERVALS = [15, 30, 45, 60];

/** Reads a list of ids saved in this browser. */
function readIds(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

interface Props {
  session: Session;
  onLock: () => void;
  onLogout: () => void;
}

/** Main screen. */
export function Dashboard({ session, onLock, onLogout }: Props) {
  const { portfolio, update, saveError } = usePortfolio(session.portfolio, session.vault, onLock);
  const [seconds, setSeconds] = useState(() => {
    const saved = Number(localStorage.getItem('sc.interval'));
    return INTERVALS.includes(saved) ? saved : 30;
  });
  const [collapsed, setCollapsed] = useState(() => readIds('sc.collapsed'));
  const [unchecked, setUnchecked] = useState(() => new Set(readIds('sc.unchecked')));
  const { quotes, updatedAt, error, loading, refresh } = useQuotes(portfolio, seconds, onLock);

  const subAccounts = portfolio.buckets.flatMap((b) => b.subAccounts);
  const selected = portfolio.buckets.flatMap((b) => selectedSubs(b, unchecked));
  const sortedBuckets = byName(portfolio.buckets);
  const visibleBuckets = sortedBuckets.filter((b) => bucketState(b, unchecked) !== 'none');
  const firstLoad = loading && !updatedAt;
  const marketClosed = subAccounts
    .flatMap((s) => s.holdings)
    .some((h) => h.assetType !== 'mutualfund' && quotes[quoteSymbol(h)]?.marketState === 'CLOSED');

  function toggle(id: string) {
    const next = collapsed.includes(id) ? collapsed.filter((x) => x !== id) : [...collapsed, id];
    setCollapsed(next);
    localStorage.setItem('sc.collapsed', JSON.stringify(next));
  }

  function select(next: Set<string>) {
    setUnchecked(next);
    localStorage.setItem('sc.unchecked', JSON.stringify([...next]));
  }

  function addBucket() {
    const name = askName('Bucket name (one per brokerage account)');
    if (name) update((draft) => void draft.buckets.push({ id: newId(), name, subAccounts: [] }));
  }

  return (
    <main>
      <div className="pinned card">
        <Summary totals={totals(selected, quotes)} loading={firstLoad} large />
        {selected.length < subAccounts.length && (
          <p className="warn">Totals include {selected.length} of {subAccounts.length} sub-accounts.</p>
        )}
        <p className="status" aria-live="polite">
          {marketClosed && <span className="badge">Market closed · showing last close</span>}
          <span>Last updated: {updatedAt ? updatedAt.toLocaleTimeString() : '—'}</span>
        </p>
      </div>
      <nav className="toolbar">
        <button className="primary" onClick={addBucket}>+ Bucket</button>
        <BucketFilter buckets={sortedBuckets} unchecked={unchecked} onChange={select} />
        <button onClick={refresh} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        <label>
          Every{' '}
          <select
            value={seconds}
            onChange={(e) => {
              setSeconds(Number(e.target.value));
              localStorage.setItem('sc.interval', e.target.value);
            }}
          >
            {INTERVALS.map((s) => <option key={s} value={s}>{s}s</option>)}
          </select>
        </label>
        <Backup portfolio={portfolio} vault={session.vault} update={update} />
        <TextSizePicker />
        <ThemeToggle />
        <button onClick={onLogout}>Log out</button>
      </nav>
      {error && <p className="error card" role="alert">{error}. Showing the last known prices.</p>}
      {saveError && <p className="error card" role="alert">{saveError}</p>}
      <p className="warn">Holdings are stored only in this browser. Clearing browser data deletes them unless you export a backup.</p>
      {!portfolio.buckets.length && (
        <div className="card empty">
          <h2>No buckets yet</h2>
          <p>Add one for each brokerage account, or import a backup.</p>
        </div>
      )}
      {portfolio.buckets.length > 0 && !visibleBuckets.length && (
        <p className="card muted">Nothing is selected. Choose accounts under Buckets.</p>
      )}
      {visibleBuckets.map((bucket) => (
        <BucketCard
          key={bucket.id}
          bucket={bucket}
          // Creation order, so sorting and filtering never change a bucket's colour.
          colorIndex={portfolio.buckets.indexOf(bucket)}
          shown={selectedSubs(bucket, unchecked)}
          open={!collapsed.includes(bucket.id)}
          onToggle={() => toggle(bucket.id)}
          collapsed={collapsed}
          onToggleSub={toggle}
          quotes={quotes}
          loading={firstLoad}
          update={update}
        />
      ))}
    </main>
  );
}
