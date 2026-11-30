import { describe, expect, it } from 'vitest';
import type { HoldingView } from '@buildbase/sdk';
import { groupHoldings } from '@/lib/store/licence-groups';

/**
 * The licences page lists keys per licence, not per order (issue #133):
 * two Personal claims make one "RenderWeld Personal" section, working keys
 * first, revoked and expired ones kept apart, and no "Getting started"
 * message per order.
 */

const PERSONAL = '6b01b5a42e4626d1e671e34f';
const COMMERCIAL = '6b01b5c5a2516bdd69b225e2';

const h = (over: Partial<HoldingView>): HoldingView =>
  ({
    _id: Math.random().toString(36),
    kind: 'license_key',
    state: 'available',
    itemId: PERSONAL,
    itemTitle: 'ReelForge Personal',
    source: { orderId: 'o1' },
    createdAt: '2026-11-01T00:00:00Z',
    ...over,
  }) as unknown as HoldingView;

describe('groupHoldings', () => {
  it('puts two orders of one licence in one section, under its RenderWeld name', () => {
    const groups = groupHoldings(
      [
        h({ _id: 'a', source: { orderId: 'o1' } as HoldingView['source'] }),
        h({
          _id: 'b',
          state: 'revoked',
          source: { orderId: 'o2' } as HoldingView['source'],
        }),
        h({ _id: 'm', kind: 'message' }),
      ],
      []
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].title).toBe('RenderWeld Personal');
    expect(groups[0].current.map((x) => x._id)).toEqual(['a']);
    expect(groups[0].past.map((x) => x._id)).toEqual(['b']);
  });

  it('orders Commercial, Personal, then anything else', () => {
    const groups = groupHoldings(
      [
        h({ itemId: 'unknown-item' }),
        h({ itemId: PERSONAL }),
        h({ itemId: COMMERCIAL }),
      ],
      []
    );
    expect(groups.map((g) => g.key)).toEqual([
      'commercial',
      'personal',
      'other',
    ]);
  });

  it('lists working keys newest first, before keys not open yet', () => {
    const groups = groupHoldings(
      [
        h({ _id: 'old', createdAt: '2026-01-01T00:00:00Z' }),
        h({ _id: 'soon', state: 'not_yet', createdAt: '2026-12-01T00:00:00Z' }),
        h({ _id: 'new', createdAt: '2026-11-20T00:00:00Z' }),
        h({ _id: 'gone', state: 'expired' }),
      ],
      []
    );
    expect(groups[0].current.map((x) => x._id)).toEqual(['new', 'old', 'soon']);
    expect(groups[0].past.map((x) => x._id)).toEqual(['gone']);
  });

  it('has nothing to show for messages alone', () => {
    expect(groupHoldings([h({ kind: 'message' })], [])).toEqual([]);
  });
});
