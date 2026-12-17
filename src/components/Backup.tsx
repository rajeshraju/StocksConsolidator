import { useRef, type ChangeEvent } from 'react';
import type { UpdatePortfolio } from '../hooks/usePortfolio';
import { marketDate } from '../lib/calc';
import { importReplaceMessage } from '../lib/confirm';
import { parsePortfolio, type Portfolio } from '../lib/model';
import { decrypt, encrypt, isEnvelope, type VaultKey } from '../lib/vault';

function download(content: unknown, name: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export and import of the portfolio. */
export function Backup({ portfolio, vault, update }: { portfolio: Portfolio; vault: VaultKey; update: UpdatePortfolio }) {
  const file = useRef<HTMLInputElement>(null);
  const name = (suffix: string) => `portfolio-${marketDate(new Date())}${suffix}.json`;

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    try {
      const data: unknown = JSON.parse(await selected.text());
      let imported: Portfolio;
      if (isEnvelope(data)) {
        // Note: window.prompt shows what is typed.
        const password = window.prompt('Password used when this file was exported (it will be visible):');
        if (!password) return;
        imported = await decrypt(data, password).catch(() => {
          throw new Error('Wrong password or damaged file.');
        });
      } else {
        imported = parsePortfolio(data);
      }
      if (window.confirm(importReplaceMessage(portfolio.buckets, imported.buckets))) {
        update((draft) => (draft.buckets = imported.buckets));
      }
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Could not read the file.');
    }
  }

  return (
    <>
      <button onClick={async () => download(await encrypt(portfolio, vault), name('-encrypted'))}>Export</button>
      <button
        onClick={() => {
          if (window.confirm('This file is readable by anyone who gets it. Export unencrypted?')) download(portfolio, name(''));
        }}
      >
        Export plain
      </button>
      <button onClick={() => file.current?.click()}>Import</button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={importFile} />
    </>
  );
}
