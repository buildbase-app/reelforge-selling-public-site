import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuyerOrderView } from '@buildbase/sdk';
import en from '@/i18n/messages/en';

/**
 * One-time buyers find their orders and receipts (studio issue #258):
 * Licences > Orders and receipts lists each order with a link to its
 * receipt (the order page), its copy no longer talks about plans, and the
 * order page says it is the receipt and prints. BuildBase exposes no Stripe
 * receipt link for an order, so the store shows none.
 */

const orders = {
  list: [] as BuyerOrderView[],
  one: null as BuyerOrderView | null,
  holdings: [] as unknown[],
};
let search = '';

// The seller's name comes from the site config, which reads the env.
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('@buildbase/sdk/react', () => ({
  useMyOrders: () => ({
    orders: orders.list,
    hasNextPage: false,
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
  useMyOrder: () => ({ order: orders.one, loading: false, error: null }),
  useHoldings: () => ({ holdings: orders.holdings, refetch: vi.fn() }),
  useSaaSAuth: () => ({
    isAuthenticated: true,
    status: 'authenticated',
    signIn: vi.fn(),
  }),
  usePublishedItems: () => ({ items: [], loading: false, error: null }),
  HoldingKeys: () => null,
  HoldingFiles: () => null,
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/support-contact', () => ({
  SupportContact: () => <span>Contact us</span>,
}));

import { OrderList } from '@/components/store/order-list';
import { OrderView, maskEmail } from '@/components/store/order-view';

function order(overrides: Partial<BuyerOrderView> = {}): BuyerOrderView {
  return {
    _id: 'order_studio',
    checkout: 'complete',
    paymentStatus: 'paid',
    buyer: {
      type: 'user',
      id: 'u1',
      email: 'buyer@example.com',
      name: 'Sample Buyer',
    },
    currency: 'usd',
    subtotal: 14900,
    total: 14900,
    refunded: 0,
    refunds: [],
    dispute: null,
    paidAt: '2026-11-23T06:40:00.000Z',
    createdAt: '2026-11-23T06:38:00.000Z',
    lines: [
      {
        lineKey: 'l1',
        itemId: 'commercial',
        itemTitle: 'RenderWeld Commercial',
        variantId: 'studio',
        variantLabel: 'Studio',
        quantity: 1,
        total: 14900,
      },
    ],
    ...overrides,
  } as unknown as BuyerOrderView;
}

function withIntl(ui: React.ReactNode) {
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>
  );
}

beforeEach(() => {
  orders.list = [];
  orders.holdings = [];
  orders.one = null;
  search = '';
});

describe('Licences > Orders and receipts', () => {
  it('lists one-time orders with date, licence, total, status and a receipt link', () => {
    orders.list = [
      order(),
      order({
        _id: 'order_personal',
        total: 0,
        lines: [
          {
            lineKey: 'l1',
            itemTitle: 'RenderWeld Personal',
            variantLabel: 'Noncommercial',
            quantity: 1,
            total: 0,
          },
        ] as BuyerOrderView['lines'],
      }),
    ];
    render(withIntl(<OrderList />));
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    const studio = within(rows[0]);
    expect(studio.getByText('RenderWeld Commercial: Studio')).toBeVisible();
    expect(studio.getByText('$149.00')).toBeVisible();
    expect(studio.getByText('Paid')).toBeVisible();
    // A column of its own from 640 px, under the licence on a phone.
    expect(
      studio.getAllByText(
        new Date('2026-11-23T06:40:00.000Z').toLocaleDateString()
      )
    ).toHaveLength(2);
    expect(studio.getByRole('link', { name: 'View receipt' })).toHaveAttribute(
      'href',
      '/dashboard/orders/order_studio'
    );
    expect(within(rows[1]).getByText('$0.00')).toBeVisible();
  });

  it('leaves out a checkout that was never paid', () => {
    orders.list = [
      order({
        _id: 'abandoned',
        checkout: 'expired',
        paymentStatus: 'unpaid',
        paidAt: null,
      } as Partial<BuyerOrderView>),
      order(),
    ];
    render(withIntl(<OrderList />));
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(document.querySelector('[data-order="abandoned"]')).toBeNull();
  });

  it('with no orders, points to pricing and says nothing about plans', () => {
    render(withIntl(<OrderList />));
    const text = document.body.textContent ?? '';
    expect(text).toContain('No orders yet');
    expect(text).not.toMatch(/plan/i);
    expect(screen.getByRole('link', { name: 'See pricing' })).toHaveAttribute(
      'href',
      '/pricing'
    );
  });

  it('its copy no longer mentions plans or subscriptions', () => {
    expect(en.invoices.orders.title).toBe('Orders');
    expect(JSON.stringify(en.invoices)).not.toMatch(/plan|subscri/i);
  });
});

describe('the order page after paying for a key (studio issue #581)', () => {
  it('names the key, thanks the buyer and lists the next steps with the Quick start', () => {
    orders.one = order();
    orders.holdings = [
      { _id: 'h1', kind: 'license_key', state: 'available', itemId: 'x' },
    ];
    render(<OrderView id="order_studio" />);
    expect(
      screen.getByRole('heading', { name: 'Your licence key' })
    ).toBeVisible();
    expect(
      screen.getByText('Thank you! Your licence key is below.')
    ).toBeVisible();
    const steps = screen.getByRole('heading', {
      name: 'Next steps',
    }).parentElement!;
    expect(within(steps).getAllByRole('listitem')).toHaveLength(3);
    expect(
      within(steps).getByRole('link', { name: 'Quick start' })
    ).toHaveAttribute('href', '/docs/start/quick-start');
  });

  it('offers a licence certificate PDF for the key (studio issue #787)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ details: null })))
    );
    const created: Blob[] = [];
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: (blob: Blob) => {
          created.push(blob);
          return 'blob:certificate';
        },
      })
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    orders.one = order();
    orders.holdings = [
      {
        _id: 'h1',
        kind: 'license_key',
        state: 'available',
        itemId: 'x',
        itemTitle: 'RenderWeld Commercial',
        source: { type: 'order', orderId: 'order_studio', lineKey: 'l1' },
        createdAt: '2026-11-23T06:40:00.000Z',
        content: {
          keys: [
            {
              key: 'ABCDE-FGHJK-LMNPQ-RSTUV-WXYZ2',
              activations: [],
              activationLimit: 3,
            },
          ],
        },
      },
    ];
    render(<OrderView id="order_studio" />);
    fireEvent.click(
      screen.getByRole('button', {
        name: /Download licence certificate \(PDF\)/,
      })
    );
    expect(created[0].type).toBe('application/pdf');
    const text = new TextDecoder('latin1').decode(
      await created[0].arrayBuffer()
    );
    expect(text).toContain('(ending in XYZ2)');
    expect(text).not.toContain('ABCDE-FGHJK');
    click.mockRestore();
    vi.unstubAllGlobals();
  });

  it('shows no next steps when the order delivered no key', () => {
    orders.one = order();
    orders.holdings = [];
    render(<OrderView id="order_studio" />);
    expect(screen.queryByRole('heading', { name: 'Next steps' })).toBeNull();
  });
});

describe('the order page as the receipt', () => {
  it('a signed-in buyer: who bought, "this page is your receipt", print, and a link to all orders', () => {
    orders.one = order();
    render(<OrderView id="order_studio" />);
    expect(screen.getByText('Sample Buyer (buyer@example.com)')).toBeVisible();
    expect(screen.getByText(/This page is your receipt/)).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Print or save as PDF/ })
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Orders and receipts' })
    ).toHaveAttribute('href', '/dashboard/licences#orders');
  });

  it('ignores an old guest link: no order is read by its token', () => {
    // The proxy sends /order?order=&token= to sign-in and the dashboard;
    // the page itself never reads an order by a token from the address.
    search = 'order=order_guest&token=tok';
    orders.list = [];
    orders.one = order({ _id: 'order_guest' });
    render(<OrderView />);
    expect(
      screen.getByRole('heading', { name: 'No orders yet' })
    ).toBeVisible();
    expect(screen.queryByText(/order_guest/)).toBeNull();
    search = '';
  });

  it('names the seller and its address on a paid order', () => {
    orders.one = order();
    render(<OrderView id="order_studio" />);
    const seller = screen.getByTestId('receipt-seller');
    expect(seller).toHaveTextContent('Sold by');
    expect(seller).toHaveTextContent('Jagodana LLC');
    expect(seller).toHaveTextContent('Cheyenne, WY 82001, United States');
  });

  it('breaks the total into subtotal, discount, tax and total', () => {
    orders.one = order({
      subtotal: 14900,
      discount: 1490,
      coupon: { id: 'c1', code: 'LAUNCH', discount: 1490 },
      tax: 2682,
      total: 16092,
    } as Partial<BuyerOrderView>);
    render(<OrderView id="order_studio" />);
    const amounts = screen.getByTestId('receipt-amounts');
    expect(amounts).toHaveTextContent('Subtotal$149.00');
    expect(amounts).toHaveTextContent('Discount (LAUNCH)−$14.90');
    expect(amounts).toHaveTextContent('Tax$26.82');
    expect(amounts).toHaveTextContent('Total$160.92');
  });

  it('leaves out the tax line when the platform reports no tax figure', () => {
    orders.one = order();
    render(<OrderView id="order_studio" />);
    const amounts = screen.getByTestId('receipt-amounts');
    expect(amounts).not.toHaveTextContent('Tax');
    expect(amounts).not.toHaveTextContent('Discount');
    expect(amounts).toHaveTextContent('Total$149.00');
  });

  it('a signed-in buyer sees their own email in full and no link warning', () => {
    orders.one = order();
    render(<OrderView id="order_studio" />);
    expect(screen.getByText('Sample Buyer (buyer@example.com)')).toBeVisible();
    expect(document.querySelector('[data-private-link]')).toBeNull();
  });

  it('masks an email to its first letter and domain', () => {
    expect(maskEmail('ada@example.com')).toBe('a****@example.com');
    expect(maskEmail('not-an-email')).toBe('****');
  });

  it('is never indexed, and its metadata names no order', () => {
    const page = readFileSync(
      join(
        __dirname,
        '..',
        'app',
        '[locale]',
        '(app)',
        'dashboard',
        'orders',
        'order-page.tsx'
      ),
      'utf8'
    );
    expect(page).toMatch(/robots:\s*\{\s*index:\s*false/);
    expect(page).not.toMatch(/generateMetadata/);
  });

  it('an unpaid order shows no receipt yet', () => {
    orders.one = order({
      _id: 'open',
      checkout: 'open',
      paymentStatus: 'unpaid',
      paidAt: null,
    } as Partial<BuyerOrderView>);
    render(<OrderView id="open" />);
    expect(screen.queryByText(/This page is your receipt/)).toBeNull();
  });

  it("shows the buyer's company details on a paid order (studio issue #568)", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              details: { company: 'Studio Ltd', address: '', vatId: 'DE123' },
            })
          )
      )
    );
    orders.one = order();
    render(<OrderView id="order_studio" />);
    expect(await screen.findByTestId('invoice-details')).toHaveTextContent(
      'CompanyStudio LtdVAT IDDE123'
    );
    vi.unstubAllGlobals();
  });

  it('shows an invoice number and downloads the invoice as a PDF (studio issue #576)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ details: null })))
    );
    const created: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      created.push(blob);
      return 'blob:invoice';
    });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL }));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    orders.one = order();
    render(<OrderView id="order_studio" />);
    expect(screen.getByTestId('invoice-number')).toHaveTextContent(
      'RW-2026-ORDER_STUDIO'
    );
    fireEvent.click(
      await screen.findByRole('button', { name: /Download invoice \(PDF\)/ })
    );
    expect(created[0].type).toBe('application/pdf');
    expect(click).toHaveBeenCalled();
    click.mockRestore();
    vi.unstubAllGlobals();
  });

  it('offers no company details on a free order', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ details: null })))
    );
    orders.one = order({ subtotal: 0, total: 0 });
    render(<OrderView id="order_studio" />);
    await screen.findByText(/This page is your receipt/);
    expect(
      screen.queryByRole('button', { name: 'Add invoice details' })
    ).toBeNull();
    expect(screen.queryByTestId('invoice-number')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /Download invoice/ })
    ).toBeNull();
    vi.unstubAllGlobals();
  });

  it('shows what was refunded', () => {
    orders.one = order({
      refunded: 14900,
      paymentStatus: 'refunded',
    } as Partial<BuyerOrderView>);
    render(<OrderView id="order_studio" />);
    expect(screen.getByText('Refunded', { selector: 'dt' })).toBeVisible();
  });
});
