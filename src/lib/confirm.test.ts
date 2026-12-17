import { describe, expect, it } from 'vitest';
import { bucketDeleteMessage, holdingDeleteMessage, importReplaceMessage, subAccountDeleteMessage } from './confirm';
import type { Bucket, Holding } from './model';

const holding: Holding = { id: 'h', assetType: 'stock', ticker: 'AAPL', quantity: 10, avgPrice: 1 };
const sub = { id: 's', name: 'Roth IRA', cash: 0, holdings: [holding] };
const bucket: Bucket = { id: 'b', name: 'Fidelity', subAccounts: [sub] };

describe('delete messages', () => {
  it('name the deleted item', () => {
    expect(bucketDeleteMessage(bucket)).toContain('"Fidelity"');
    expect(bucketDeleteMessage(bucket)).toContain('1 sub-account and 1 holding,');
    expect(subAccountDeleteMessage(sub, 'Fidelity')).toContain('"Roth IRA" from "Fidelity"');
    expect(holdingDeleteMessage(holding, 'Roth IRA', 'Fidelity')).toBe('Delete AAPL (10 shares) from "Roth IRA" in "Fidelity"?');
    expect(importReplaceMessage([bucket], [])).toContain('• Fidelity');
  });

  it('tells an option apart from shares of the same ticker', () => {
    const option: Holding = {
      ...holding,
      assetType: 'option',
      quantity: 1,
      option: { expiration: '2027-01-15', strike: 330, type: 'call' },
    };
    expect(holdingDeleteMessage(option, 'Roth IRA', 'Fidelity')).toContain('AAPL 2027-01-15 $330 call (1 contract)');
  });
});
