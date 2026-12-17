const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 });
const quantity = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });

export const money = (n: number | null) => (n === null ? '—' : usd.format(n));
export const unitPrice = (n: number | null) => (n === null ? '—' : price.format(n));
export const shares = (n: number) => quantity.format(n);

/** Signed text with an arrow, so direction never relies on colour alone. */
export function change(amount: number | null, pct: number | null): string {
  if (amount === null) return '—';
  const rounded = Math.round(amount * 100) / 100;
  const arrow = rounded > 0 ? '▲ +' : rounded < 0 ? '▼ −' : '';
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  const pctText = pct === null ? '' : ` (${sign}${Math.abs(pct).toFixed(2)}%)`;
  return `${arrow}${usd.format(Math.abs(rounded))}${pctText}`;
}

/** CSS class for a gain or loss. */
export const tone = (n: number | null) => (n === null || Math.abs(n) < 0.005 ? '' : n > 0 ? 'up' : 'down');
