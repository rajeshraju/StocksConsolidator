import type { Bucket } from './model';

/** Checkbox state of a bucket. */
export type CheckState = 'all' | 'some' | 'none';

/**
 * Selection is stored as the ids that are unchecked, so new items start checked.
 * Sub-account ids are used; a bucket id is used only while it has no sub-accounts.
 */
export type Unchecked = ReadonlySet<string>;

/** Sub-accounts of a bucket that are checked. */
export const selectedSubs = (bucket: Bucket, unchecked: Unchecked) =>
  bucket.subAccounts.filter((s) => !unchecked.has(s.id));

/** Derives the bucket checkbox from its sub-accounts. */
export function bucketState(bucket: Bucket, unchecked: Unchecked): CheckState {
  if (!bucket.subAccounts.length) return unchecked.has(bucket.id) ? 'none' : 'all';
  const count = selectedSubs(bucket, unchecked).length;
  return count === 0 ? 'none' : count === bucket.subAccounts.length ? 'all' : 'some';
}

/** Checks the whole bucket, or unchecks it when it is fully checked. */
export function toggleBucket(bucket: Bucket, unchecked: Unchecked): Set<string> {
  const next = new Set(unchecked);
  const uncheck = bucketState(bucket, unchecked) === 'all';
  const ids = bucket.subAccounts.length ? bucket.subAccounts.map((s) => s.id) : [bucket.id];
  for (const id of ids) {
    if (uncheck) next.add(id);
    else next.delete(id);
  }
  return next;
}

/** Flips one sub-account. */
export function toggleSub(id: string, unchecked: Unchecked): Set<string> {
  const next = new Set(unchecked);
  if (!next.delete(id)) next.add(id);
  return next;
}
