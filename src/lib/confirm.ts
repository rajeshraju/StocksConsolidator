import { shares } from './format';
import type { Bucket, Holding, SubAccount } from './model';
import { byName } from './sort';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Confirmation text for deleting a bucket. */
export function bucketDeleteMessage(bucket: Bucket): string {
  const holdings = bucket.subAccounts.reduce((sum, s) => sum + s.holdings.length, 0);
  const contents = `${plural(bucket.subAccounts.length, 'sub-account')} and ${plural(holdings, 'holding')}`;
  return `Delete bucket "${bucket.name}"?\n\nThis also deletes its ${contents}, including any not currently shown.`;
}

/** Confirmation text for deleting a sub-account. */
export function subAccountDeleteMessage(sub: SubAccount, bucketName: string): string {
  const contents = `${plural(sub.holdings.length, 'holding')} and its cash balance`;
  return `Delete sub-account "${sub.name}" from "${bucketName}"?\n\nThis also deletes its ${contents}.`;
}

/** Names the exact position, since one ticker can appear more than once. */
export function holdingDeleteMessage(h: Holding, subName: string, bucketName: string): string {
  const what = h.option
    ? `${h.ticker} ${h.option.expiration} $${h.option.strike} ${h.option.type} (${plural(h.quantity, 'contract')})`
    : `${h.ticker} (${shares(h.quantity)} shares)`;
  return `Delete ${what} from "${subName}" in "${bucketName}"?`;
}

/** Import replaces everything, so it names what will be removed. */
export function importReplaceMessage(current: Bucket[], incoming: Bucket[]): string {
  const list = (buckets: Bucket[]) => byName(buckets).map((b) => `• ${b.name}`).join('\n') || '(none)';
  return `Replace everything with this file?\n\nDeleted:\n${list(current)}\n\nImported:\n${list(incoming)}`;
}
