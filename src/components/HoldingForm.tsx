import { useState, type FormEvent } from 'react';
import type { AssetType } from '../../shared/types';
import { newId, validateHolding, type Holding } from '../lib/model';

interface Props {
  initial?: Holding;
  onSave: (holding: Holding) => void;
  onCancel: () => void;
}

/** Add or edit one holding with inline validation. */
export function HoldingForm({ initial, onSave, onCancel }: Props) {
  const [assetType, setAssetType] = useState<AssetType>(initial?.assetType ?? 'stock');
  const [fields, setFields] = useState({
    ticker: initial?.ticker ?? '',
    quantity: String(initial?.quantity ?? ''),
    avgPrice: String(initial?.avgPrice ?? ''),
    boughtOn: initial?.boughtOn ?? '',
    expiration: initial?.option?.expiration ?? '',
    strike: String(initial?.option?.strike ?? ''),
    type: initial?.option?.type ?? 'call',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const holding: Holding = {
      id: initial?.id ?? newId(),
      assetType,
      ticker: fields.ticker.trim().toUpperCase(),
      quantity: Number(fields.quantity),
      avgPrice: Number(fields.avgPrice),
      ...(fields.boughtOn && { boughtOn: fields.boughtOn }),
      ...(assetType === 'option' && {
        option: { expiration: fields.expiration, strike: Number(fields.strike), type: fields.type as 'call' | 'put' },
      }),
    };
    const found = validateHolding(holding);
    setErrors(found);
    if (!Object.keys(found).length) onSave(holding);
  }

  const input = (name: keyof typeof fields, label: string, type = 'text') => (
    <label>
      {label}
      <input
        type={type}
        inputMode={['quantity', 'avgPrice', 'strike'].includes(name) ? 'decimal' : undefined}
        value={fields[name]}
        aria-invalid={!!errors[name]}
        onChange={(e) => setFields({ ...fields, [name]: e.target.value })}
      />
      {errors[name] && <small className="error">{errors[name]}</small>}
    </label>
  );

  return (
    <form className="holding-form" onSubmit={submit}>
      <label>
        Type
        <select value={assetType} onChange={(e) => setAssetType(e.target.value as AssetType)}>
          <option value="stock">Stock / ETF</option>
          <option value="mutualfund">Mutual fund</option>
          <option value="option">Option (long)</option>
        </select>
      </label>
      {input('ticker', assetType === 'option' ? 'Underlying' : 'Ticker')}
      {input('quantity', assetType === 'option' ? 'Contracts' : 'Shares')}
      {input('avgPrice', assetType === 'option' ? 'Avg premium per share' : 'Avg buy price')}
      {input('boughtOn', 'Bought on (optional)', 'date')}
      {assetType === 'option' && (
        <>
          {input('expiration', 'Expiration', 'date')}
          {input('strike', 'Strike')}
          <label>
            Call / put
            <select value={fields.type} onChange={(e) => setFields({ ...fields, type: e.target.value as 'call' | 'put' })}>
              <option value="call">Call</option>
              <option value="put">Put</option>
            </select>
          </label>
        </>
      )}
      <div className="actions">
        <button className="primary">Save</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
