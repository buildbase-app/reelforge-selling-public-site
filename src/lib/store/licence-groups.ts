import type { HoldingView } from '@buildbase/sdk';
import { editionOfHolding } from './edition';

/**
 * The licences page lists what a person holds per licence, not per order
 * (issue #133): two free Personal claims are one "RenderWeld Personal"
 * section, not two sections with the same heading. Inside a section the
 * keys that work come first; revoked and expired ones are kept apart, for
 * the record. The seller's "Getting started" messages are left out: the
 * page shows one setup pointer of its own.
 */
export type LicenceGroupKey = 'commercial' | 'personal' | 'other';

export interface LicenceGroup {
  key: LicenceGroupKey;
  title: string;
  /** Available, or not available yet: newest first, available before not yet. */
  current: HoldingView[];
  /** Revoked or expired: newest first. */
  past: HoldingView[];
}

export const LICENCE_GROUP_TITLE: Record<LicenceGroupKey, string> = {
  commercial: 'RenderWeld Commercial',
  personal: 'RenderWeld Personal',
  other: 'Other purchases',
};

const GROUP_ORDER: LicenceGroupKey[] = ['commercial', 'personal', 'other'];

type ItemsArg = Parameters<typeof editionOfHolding>[1];

const newestFirst = (a: HoldingView, b: HoldingView) =>
  (b.createdAt ?? '').localeCompare(a.createdAt ?? '');

export function isPastHolding(h: Pick<HoldingView, 'state'>): boolean {
  return h.state === 'revoked' || h.state === 'expired';
}

export function groupHoldings(
  holdings: readonly HoldingView[],
  items: ItemsArg
): LicenceGroup[] {
  const groups = new Map<LicenceGroupKey, LicenceGroup>();
  for (const h of holdings) {
    if (h.kind === 'message') continue;
    const key: LicenceGroupKey = editionOfHolding(h.itemId, items) ?? 'other';
    let group = groups.get(key);
    if (!group) {
      group = { key, title: LICENCE_GROUP_TITLE[key], current: [], past: [] };
      groups.set(key, group);
    }
    (isPastHolding(h) ? group.past : group.current).push(h);
  }
  for (const g of groups.values()) {
    g.current.sort(
      (a, b) =>
        Number(b.state === 'available') - Number(a.state === 'available') ||
        newestFirst(a, b)
    );
    g.past.sort(newestFirst);
  }
  return GROUP_ORDER.flatMap((k) => {
    const g = groups.get(k);
    return g ? [g] : [];
  });
}
