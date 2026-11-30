import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { HoldingView } from '@buildbase/sdk';

/**
 * Two free Personal claims used to show two "ReelForge Personal" sections,
 * each with its own "Getting started" message naming an old setting, the
 * revoked key in a card and the working one loose (issue #133). Now: one
 * setup block, one section per licence, every key in the same card, and
 * revoked keys folded away below.
 */

const PERSONAL = '6b01b5a42e4626d1e671e34f';
const holdings: HoldingView[] = [];

vi.mock('@buildbase/sdk/react', () => ({
  useHoldings: () => ({ holdings, loading: false, error: null }),
  usePublishedItems: () => ({ items: [], loading: false, error: null }),
  HoldingKeys: () => <p data-testid="key">key</p>,
  HoldingFiles: () => null,
}));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock('@/components/store/order-list', () => ({ OrderList: () => null }));
vi.mock('@/components/support-contact', () => ({
  SupportContact: () => null,
}));

import LicencesPage from '@/app/[locale]/(app)/dashboard/licences/page';

const holding = (
  id: string,
  orderId: string,
  over: Partial<HoldingView> = {}
) =>
  ({
    _id: id,
    kind: 'license_key',
    state: 'available',
    itemId: PERSONAL,
    itemTitle: 'ReelForge Personal',
    title: 'Licence key',
    source: { orderId },
    createdAt: '2026-11-29T00:00:00Z',
    ...over,
  }) as unknown as HoldingView;

describe('licences page', () => {
  it('shows one section per licence, one setup block, revoked keys apart', () => {
    holdings.splice(
      0,
      holdings.length,
      holding('m1', 'o1', {
        kind: 'message',
        content: { text: 'Set REELFORGE_LICENCE_KEY' },
      } as Partial<HoldingView>),
      holding('k1', 'o1', { state: 'revoked' }),
      holding('m2', 'o2', {
        kind: 'message',
        content: { text: 'Set REELFORGE_LICENCE_KEY' },
      } as Partial<HoldingView>),
      holding('k2', 'o2')
    );
    const { container } = render(<LicencesPage />);

    expect(
      screen.getAllByRole('heading', { name: 'RenderWeld Personal' })
    ).toHaveLength(1);
    expect(container.querySelectorAll('[data-getting-started]')).toHaveLength(
      1
    );
    expect(container.textContent).not.toContain('REELFORGE_LICENCE_KEY');
    expect(container.textContent).toContain('RENDERWELD_LICENCE_KEY');
    expect(container.textContent).not.toContain('ReelForge');

    const cards = container.querySelectorAll('[data-key-card]');
    expect([...cards].map((c) => c.getAttribute('data-key-card'))).toEqual([
      'available',
      'revoked',
    ]);
    const past = container.querySelector('details[data-past-keys]')!;
    expect(past).not.toHaveAttribute('open');
    expect(past.querySelector('[data-key-card="revoked"]')).not.toBeNull();
    // The noncommercial reminder once for the section, not per key.
    expect(screen.getAllByRole('note')).toHaveLength(1);
  });
});
