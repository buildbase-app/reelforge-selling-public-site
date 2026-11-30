import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuyerOrderView } from '@buildbase/sdk';

/**
 * Two accounts on one browser: the order this browser remembers can be
 * the other account's. /dashboard/orders then shows the signed-in
 * account's newest order, not "Order not found", and sign-out forgets
 * what was remembered.
 */

const readable = new Map<string, BuyerOrderView>();
let search = '';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('@buildbase/sdk/react', () => ({
  useMyOrders: () => ({
    orders: [...readable.values()],
    hasNextPage: false,
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
  // me/orders: only this account's orders can be read.
  useMyOrder: (id: string) => ({
    order: readable.get(id) ?? null,
    loading: false,
    error: readable.has(id) ? null : 'Order not found',
  }),
  useHoldings: () => ({ holdings: [], refetch: vi.fn() }),
  useSaaSAuth: () => ({
    isAuthenticated: true,
    status: 'authenticated',
    signIn: vi.fn(),
  }),
  HoldingKeys: () => null,
  HoldingFiles: () => null,
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock('@/components/support-contact', () => ({
  SupportContact: () => <span>Contact us</span>,
}));

import { OrderView } from '@/components/store/order-view';
import {
  forgetOrders,
  recallOrder,
  rememberOrder,
} from '@/components/store/last-order';

function order(id: string): BuyerOrderView {
  return {
    _id: id,
    checkout: 'complete',
    paymentStatus: 'paid',
    buyer: { type: 'user', id: 'u1', email: 'b@example.com', name: 'B' },
    currency: 'usd',
    subtotal: 0,
    total: 0,
    refunded: 0,
    refunds: [],
    dispute: null,
    paidAt: '2026-11-30T12:00:00.000Z',
    createdAt: '2026-11-30T12:00:00.000Z',
    lines: [
      {
        lineKey: 'l1',
        itemId: 'personal',
        itemTitle: 'RenderWeld Personal',
        variantId: 'nc',
        variantLabel: 'Noncommercial',
        quantity: 1,
        total: 0,
      },
    ],
  } as unknown as BuyerOrderView;
}

beforeEach(() => {
  readable.clear();
  localStorage.clear();
  search = '';
});

describe('/dashboard/orders on a browser shared by two accounts', () => {
  it("shows this account's newest order when the remembered one is another account's", () => {
    rememberOrder('order_of_c');
    readable.set('order_of_b', order('order_of_b'));
    render(<OrderView />);
    expect(screen.queryByText('Order not found')).toBeNull();
    expect(screen.getByText('order_of_b')).toBeTruthy();
  });

  it('still shows the remembered order when this account owns it', () => {
    readable.set('order_newest', order('order_newest'));
    readable.set('order_started', order('order_started'));
    rememberOrder('order_started', 'ref1');
    search = 'ref=ref1';
    render(<OrderView />);
    expect(screen.getByText('order_started')).toBeTruthy();
  });

  it('still says "Order not found" for an order named in the address', () => {
    readable.set('order_of_b', order('order_of_b'));
    render(<OrderView id="order_of_c" />);
    expect(
      screen.getByRole('heading', { name: 'Order not found' })
    ).toBeTruthy();
  });

  it('forgets every remembered order on sign-out and leaves other storage', () => {
    rememberOrder('order_of_c', 'ref1');
    localStorage.setItem('other:setting', 'kept');
    forgetOrders();
    expect(recallOrder('ref1')).toBeNull();
    expect(recallOrder()).toBeNull();
    expect(localStorage.getItem('other:setting')).toBe('kept');
  });
});
