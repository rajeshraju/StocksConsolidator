import { useState, type FormEvent } from 'react';
import { login } from '../lib/api';
import { emptyPortfolio, type Portfolio } from '../lib/model';
import { decrypt, deriveKey, encrypt, STORAGE_KEY, type VaultKey } from '../lib/vault';

/** An unlocked app session. */
export interface Session {
  portfolio: Portfolio;
  vault: VaultKey;
}

/** Signs in, then decrypts the local data with the same password. */
export function Login({ notice, onUnlock }: { notice: string; onUnlock: (s: Session) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [needsOld, setNeedsOld] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function open(startEmpty: boolean) {
    setBusy(true);
    setError('');
    try {
      await login(username, password);
      const stored = localStorage.getItem(STORAGE_KEY);
      let portfolio = emptyPortfolio();
      if (stored && startEmpty) {
        // Keep the unreadable data instead of destroying it.
        localStorage.setItem(`${STORAGE_KEY}.backup-${Date.now()}`, stored);
      } else if (stored) {
        try {
          portfolio = await decrypt(JSON.parse(stored), needsOld ? oldPassword : password);
        } catch {
          setNeedsOld(true);
          throw new Error('Saved data was encrypted with a different password. Enter the previous one.');
        }
      }
      const vault = await deriveKey(password);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(await encrypt(portfolio, vault)));
      onUnlock({ portfolio, vault });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void open(false);
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <h1>Stocks Consolidator</h1>
        {notice && <p className="muted">{notice}</p>}
        <label>
          Userid
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {needsOld && (
          <label>
            Previous password
            <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoComplete="off" />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Unlocking…' : 'Sign in'}</button>
        {needsOld && (
          <button
            type="button"
            disabled={busy}
            onClick={() => window.confirm('Start with an empty portfolio? The old encrypted data is set aside in this browser.') && void open(true)}
          >
            Start empty
          </button>
        )}
      </form>
    </main>
  );
}
