export type Theme = 'light' | 'dark';

const KEY = 'sc.theme';

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

/** The saved choice, or the device setting when none has been made. */
function preferred(): Theme {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return systemDark().matches ? 'dark' : 'light';
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

/** Applies the theme at startup and follows the device until the user chooses. */
export function initTheme() {
  apply(preferred());
  systemDark().addEventListener('change', () => apply(preferred()));
}

/** Saves and applies an explicit choice. */
export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme);
  apply(theme);
}
