import { useCallback, useEffect, useRef, useState } from 'react';
import type { Portfolio } from '../lib/model';
import { decryptWith, encrypt, STORAGE_KEY, type VaultKey } from '../lib/vault';

/** Portfolio state that is encrypted and saved after every change. */
export function usePortfolio(initial: Portfolio, vault: VaultKey, onLock: () => void) {
  const [portfolio, setPortfolio] = useState(initial);
  const [saveError, setSaveError] = useState('');
  const current = useRef(initial);
  const queue = useRef(Promise.resolve());

  /** Applies a change to a copy of the portfolio, then saves in order. */
  const update = useCallback(
    (change: (draft: Portfolio) => void) => {
      const next = structuredClone(current.current);
      change(next);
      current.current = next;
      setPortfolio(next);
      queue.current = queue.current
        .then(async () => {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(await encrypt(next, vault)));
          setSaveError('');
        })
        .catch(() => setSaveError('Changes could not be saved in this browser. Export a backup now.'));
    },
    [vault],
  );

  // Another tab saved: reload, so this tab does not overwrite it later.
  useEffect(() => {
    const onStorage = async (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const next = await decryptWith(JSON.parse(event.newValue), vault.key);
        current.current = next;
        setPortfolio(next);
      } catch {
        onLock();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [vault, onLock]);

  return { portfolio, update, saveError };
}

export type UpdatePortfolio = ReturnType<typeof usePortfolio>['update'];
