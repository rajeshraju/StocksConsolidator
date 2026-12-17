import { useState } from 'react';
import { savedTextSize, setTextSize, TEXT_SIZES, type TextSize } from '../lib/textSize';

/** Dropdown that chooses the text size. */
export function TextSizePicker() {
  const [size, setSize] = useState(savedTextSize);
  return (
    <label>
      Text size{' '}
      <select
        value={size}
        onChange={(e) => {
          const next = e.target.value as TextSize;
          setSize(next);
          setTextSize(next);
        }}
      >
        {TEXT_SIZES.map(({ id, label }) => (
          <option key={id} value={id}>{label}</option>
        ))}
      </select>
    </label>
  );
}
