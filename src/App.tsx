import { useCallback, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { Login, type Session } from './components/Login';
import { logout } from './lib/api';

/** Shows the dashboard only after sign-in has unlocked the local data. */
export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState('');

  const lock = useCallback((message = 'Please sign in again.') => {
    setSession(null);
    setNotice(message);
  }, []);
  const onExpired = useCallback(() => lock('Your session expired. Sign in again.'), [lock]);
  const onLogout = useCallback(async () => {
    await logout().catch(() => undefined);
    lock('You are signed out.');
  }, [lock]);

  if (!session) return <Login notice={notice} onUnlock={setSession} />;
  return <Dashboard session={session} onLock={onExpired} onLogout={onLogout} />;
}
