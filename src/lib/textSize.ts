/** Available text sizes, smallest first. */
export const TEXT_SIZES = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'Extra large' },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]['id'];

const KEY = 'sc.textSize';

/** The saved size, or medium. */
export function savedTextSize(): TextSize {
  const saved = localStorage.getItem(KEY);
  return TEXT_SIZES.find((s) => s.id === saved)?.id ?? 'medium';
}

/** Applies a size to the whole page; styles.css maps it to a root font size. */
export function applyTextSize(size: TextSize) {
  document.documentElement.dataset.textSize = size;
}

/** Saves and applies an explicit choice. */
export function setTextSize(size: TextSize) {
  localStorage.setItem(KEY, size);
  applyTextSize(size);
}
