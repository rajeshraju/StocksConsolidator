import { useEffect, useRef } from 'react';
import type { Bucket } from '../lib/model';
import { bucketState, toggleBucket, toggleSub, type CheckState, type Unchecked } from '../lib/selection';

/** Checkbox that can show a half-selected state. */
function TriCheckbox({ label, state, onChange }: { label: string; state: CheckState; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === 'some';
  }, [state]);
  return (
    <label className="check">
      <input ref={ref} type="checkbox" checked={state === 'all'} onChange={onChange} />
      {label}
    </label>
  );
}

interface Props {
  buckets: Bucket[];
  unchecked: Unchecked;
  onChange: (next: Set<string>) => void;
}

/** Dropdown that chooses which buckets and sub-accounts are shown and totalled. */
export function BucketFilter({ buckets, unchecked, onChange }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: Event) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return;
        menu.querySelector('summary')?.focus();
      } else if (menu.contains(event.target as Node)) return;
      menu.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  return (
    <details className="filter" ref={ref}>
      <summary>Buckets ▾</summary>
      <div className="filter-menu">
        {!buckets.length && <p className="muted">No buckets yet.</p>}
        {buckets.map((bucket) => (
          <fieldset key={bucket.id}>
            <TriCheckbox
              label={bucket.name}
              state={bucketState(bucket, unchecked)}
              onChange={() => onChange(toggleBucket(bucket, unchecked))}
            />
            {bucket.subAccounts.map((sub) => (
              <div key={sub.id} className="nested">
                <TriCheckbox
                  label={sub.name}
                  state={unchecked.has(sub.id) ? 'none' : 'all'}
                  onChange={() => onChange(toggleSub(sub.id, unchecked))}
                />
              </div>
            ))}
          </fieldset>
        ))}
      </div>
    </details>
  );
}
