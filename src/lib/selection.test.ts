import { describe, expect, it } from 'vitest';
import type { Bucket } from './model';
import { bucketState, toggleBucket, toggleSub } from './selection';

const sub = (id: string) => ({ id, name: id, cash: 0, holdings: [] });
const bucket: Bucket = { id: 'b', name: 'B', subAccounts: [sub('x'), sub('y')] };

describe('selection', () => {
  it('derives all, some and none from the sub-accounts', () => {
    expect(bucketState(bucket, new Set())).toBe('all');
    expect(bucketState(bucket, new Set(['x']))).toBe('some');
    expect(bucketState(bucket, new Set(['x', 'y']))).toBe('none');
  });

  it('checks everything from a half state, then unchecks everything', () => {
    const all = toggleBucket(bucket, new Set(['x']));
    expect(bucketState(bucket, all)).toBe('all');
    expect(bucketState(bucket, toggleBucket(bucket, all))).toBe('none');
  });

  it('toggles one sub-account and an empty bucket', () => {
    expect([...toggleSub('x', new Set())]).toEqual(['x']);
    const empty = { ...bucket, subAccounts: [] };
    expect(bucketState(empty, toggleBucket(empty, new Set()))).toBe('none');
  });
});
