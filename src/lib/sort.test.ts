import { describe, expect, it } from 'vitest';
import { byName } from './sort';

describe('byName', () => {
  it('ignores case, orders numbers naturally and leaves the input alone', () => {
    const items = [{ name: 'vanguard' }, { name: 'Account 10' }, { name: 'Account 2' }, { name: 'Fidelity' }];
    expect(byName(items).map((i) => i.name)).toEqual(['Account 2', 'Account 10', 'Fidelity', 'vanguard']);
    expect(items[0].name).toBe('vanguard');
  });
});
