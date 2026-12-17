import { useSyncExternalStore } from 'react';
import { setTheme } from '../lib/theme';

/** Re-renders when the theme attribute changes, including device changes. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/** Button that switches between light and dark mode. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark');
  return (
    <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}>
      {dark ? '☀ Light mode' : '☾ Dark mode'}
    </button>
  );
}
