/** Asks for a name; returns null when cancelled or blank. */
export function askName(title: string, current = ''): string | null {
  return window.prompt(title, current)?.trim().slice(0, 100) || null;
}
