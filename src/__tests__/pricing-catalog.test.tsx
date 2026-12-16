import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicItemView } from '@buildbase/sdk';

/**
 * The pricing page shows only what the store's published items say: no
 * items, no prices (a "prices are not showing" state with a contact link); an item,
 * its own price and a Buy button that returns to /dashboard/orders. The free Personal
 * licence comes first ("Free", "Get it free"), then the Commercial tiers.
 */

const state: {
  items: PublicItemView[];
  loading: boolean;
  error: string | null;
} = { items: [], loading: false, error: null };
let browserReads = 0;
let signedIn = true;
/** Sign-in still loading (or stuck): neither signed in nor out yet. */
let authLoading = false;
const buyProps: Record<string, unknown>[] = [];
const signIn = vi.fn();
const claim = {
  checkout: vi.fn(),
  error: null as string | null,
};
/** The signed-in buyer's orders, as `useMyOrders` reads them. */
const myOrders: {
  orders: unknown[];
  loading: boolean;
  error: string | null;
} = { orders: [], loading: false, error: null };

vi.mock('@buildbase/sdk/react', () => ({
  usePublishedItems: () => {
    browserReads += 1;
    return { ...state, hasNextPage: false, refetch: vi.fn() };
  },
  useSaaSAuth: () => ({
    signIn,
    status: authLoading
      ? 'loading'
      : signedIn
        ? 'authenticated'
        : 'unauthenticated',
  }),
  useCheckout: () => ({
    ...claim,
    starting: false,
    problems: [],
    reset: vi.fn(),
  }),
  useMyOrders: () => ({ ...myOrders, hasNextPage: false, refetch: vi.fn() }),
  BuyButton: (props: Record<string, unknown>) => {
    buyProps.push(props);
    return <button type="button">{String(props.label)}</button>;
  },
}));

vi.mock('@/i18n/link', () => ({
  Link: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { PricingCatalog } from '@/components/store/pricing-catalog';
import { priceLabel, priceParts } from '@/components/store/price';
import { recallOrder } from '@/components/store/last-order';
import { freeKeyOrderId } from '@/components/store/free-key-once';

const CONSENT =
  "I'll use this key only for purposes the Personal licence allows (noncommercial use).";
const TERMS_PAID =
  'I agree to the RenderWeld Commercial License (version 1.0), the terms of service and the refund policy.';
const TERMS_FREE =
  'I agree to the Personal licence (PolyForm Noncommercial 1.0.0) and the terms of service.';
/** The return address from before it named the item: old links still claim. */
const CLAIM_RETURN = '/pricing?claim=personal&terms=yes&noncommercial=yes';
/** The return address "Get it free" asks for now, naming its item. */
const PERSONAL_CLAIM_RETURN = `${CLAIM_RETURN}&item=personal`;
const fetchMock = vi.fn<typeof fetch>();

/** The bodies the page sent to record what was ticked (studio issue #565). */
function consentPosts(): unknown[] {
  return fetchMock.mock.calls
    .filter(([url]) => url === '/api/store/consent')
    .map(([, init]) => JSON.parse(String(init?.body)));
}

/** Ticks every box on the free Personal card. */
function tickFree(scope: HTMLElement = document.body) {
  fireEvent.click(within(scope).getByRole('checkbox', { name: TERMS_FREE }));
  fireEvent.click(within(scope).getByRole('checkbox', { name: CONSENT }));
}

function item(overrides: Partial<PublicItemView> = {}): PublicItemView {
  return {
    _id: 'item_1',
    title: 'RenderWeld',
    slug: 'reelforge',
    summary: 'Licence key and install docs.',
    variants: [
      {
        id: 'solo',
        label: 'Solo',
        prices: [{ id: 'eur', currency: 'eur', mode: 'fixed', amount: 12345 }],
        stock: { mode: 'none' },
      },
    ],
    benefits: [{ id: 'b1', kind: 'license_key', title: 'Licence key' }],
    restricted: false,
    ...overrides,
  } as unknown as PublicItemView;
}

beforeEach(() => {
  state.items = [];
  state.loading = false;
  state.error = null;
  buyProps.length = 0;
  browserReads = 0;
  signedIn = true;
  authLoading = false;
  signIn.mockReset();
  claim.checkout.mockReset();
  claim.error = null;
  myOrders.orders = [];
  myOrders.loading = false;
  myOrders.error = null;
  window.history.replaceState(null, '', '/pricing');
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response('{}', { status: 201 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The two store items as the dev environment has them (test prices). */
function commercialItem(): PublicItemView {
  return item({
    _id: 'commercial',
    title: 'RenderWeld Commercial',
    slug: 'reelforge-commercial',
    summary: 'Commercial licence for anything that earns money.',
    variants: [
      ['solo', 'Solo', 4900],
      ['studio', 'Studio', 14900],
      ['agency', 'Agency', 39900],
    ].map(([id, label, amount]) => ({
      id,
      label,
      prices: [{ id: `${id}-usd`, currency: 'usd', mode: 'fixed', amount }],
      stock: { mode: 'none' },
    })) as PublicItemView['variants'],
  });
}

function personalItem(overrides: Partial<PublicItemView> = {}): PublicItemView {
  return item({
    _id: 'personal',
    // A title that says nothing: the edition must not come from it.
    title: 'Zeta',
    slug: 'zeta',
    summary: 'Free licence key for noncommercial use.',
    variants: [
      {
        id: 'noncommercial',
        label: 'Noncommercial',
        prices: [{ id: 'free', currency: 'usd', mode: 'free' }],
        stock: { mode: 'none' },
      },
    ] as PublicItemView['variants'],
    benefits: [
      {
        id: 'k',
        kind: 'license_key',
        title: 'Personal licence key (1 server)',
      },
    ],
    ...overrides,
  });
}

function cardTitles(): string[] {
  return [...document.querySelectorAll('[data-edition]')].map(
    (card) => card.querySelector('[data-slot="card-title"]')?.textContent ?? ''
  );
}

describe('PricingCatalog', () => {
  it('says the prices are not showing and links contact when nothing is published', () => {
    render(<PricingCatalog />);
    expect(
      screen.getByText('Prices are not showing right now')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /contact us/i })).toHaveAttribute(
      'href',
      '/contact'
    );
    expect(document.body.textContent).not.toMatch(/waitlist/i);
    expect(document.body.textContent).not.toMatch(/[€$£]\s?\d/);
  });

  it('shows the item price and a Buy button returning to /dashboard/orders', () => {
    state.items = [item()];
    render(<PricingCatalog />);
    expect(screen.getByText('RenderWeld: Solo')).toBeInTheDocument();
    expect(screen.getByText(/123\.45/)).toBeInTheDocument();
    expect(screen.getByText('Licence key')).toBeInTheDocument();
    expect(buyProps[0]).toMatchObject({
      itemId: 'item_1',
      variantId: 'solo',
      priceId: 'eur',
      successUrl: expect.stringMatching(
        /\/dashboard\/orders\?checkout=[a-z0-9]+$/
      ),
      cancelUrl: `${window.location.origin}/pricing?checkout=cancelled`,
    });
  });

  it('records which order the return URL reference became', () => {
    state.items = [item()];
    render(<PricingCatalog />);
    const props = buyProps[0] as {
      successUrl: string;
      onStarted: (start: { order: { _id: string } }) => void;
    };
    const ref = new URL(props.successUrl).searchParams.get('checkout');
    props.onStarted({ order: { _id: 'order_started' } });
    localStorage.setItem('renderweld:last-order', 'another_order');
    expect(recallOrder(ref)).toBe('order_started');
  });

  it('skips retired prices and variants with none left', () => {
    state.items = [
      item({
        variants: [
          {
            id: 'old',
            label: 'Old',
            prices: [
              {
                id: 'p',
                currency: 'eur',
                mode: 'fixed',
                amount: 100,
                retired: true,
              },
            ],
            stock: { mode: 'none' },
          },
        ] as PublicItemView['variants'],
      }),
    ];
    render(<PricingCatalog />);
    expect(
      screen.getByText('Prices are not showing right now')
    ).toBeInTheDocument();
  });
});

describe('PricingCatalog: Personal first, then Commercial', () => {
  it('puts the free Personal licence first, whatever order the store lists', () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(cardTitles()).toEqual([
      'Zeta: Noncommercial',
      'RenderWeld Commercial: Solo',
      'RenderWeld Commercial: Studio',
      'RenderWeld Commercial: Agency',
    ]);
    const editions = [...document.querySelectorAll('[data-edition]')].map((c) =>
      c.getAttribute('data-edition')
    );
    expect(editions).toEqual([
      'personal',
      'commercial',
      'commercial',
      'commercial',
    ]);
  });

  it('shows "Free" and a "Get it free" claim on the Personal card', () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    const personal = document.querySelector<HTMLElement>(
      '[data-edition="personal"]'
    )!;
    expect(personal.textContent).toContain('Free for personal use');
    expect(within(personal).getByText('Free', { exact: true })).toBeVisible();
    expect(personal.textContent).not.toMatch(/[$€£]\s?\d/);
    expect(screen.getByRole('button', { name: 'Get it free' })).toBeVisible();
    expect(buyProps[0]).toMatchObject({
      itemId: 'personal',
      variantId: 'noncommercial',
      priceId: 'free',
      free: true,
      label: 'Get it free',
      successUrl: expect.stringMatching(
        /\/dashboard\/orders\?checkout=[a-z0-9]+$/
      ),
    });
  });

  it('shows each Commercial tier with its own price and a Buy button', () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    const commercial = [
      ...document.querySelectorAll('[data-edition="commercial"]'),
    ];
    expect(commercial).toHaveLength(3);
    expect(commercial[1].textContent).toContain('For commercial use');
    expect(commercial.map((c) => c.textContent)).toEqual([
      expect.stringMatching(/\$49(\.00)? one-time/),
      expect.stringMatching(/\$149(\.00)? one-time/),
      expect.stringMatching(/\$399(\.00)? one-time/),
    ]);
    expect(screen.getAllByRole('button', { name: 'Buy' })).toHaveLength(3);
    expect(buyProps.slice(1).map((p) => [p.variantId, p.free])).toEqual([
      ['solo', false],
      ['studio', false],
      ['agency', false],
    ]);
  });

  it('signed out: "Get it free" signs in; each paid tier offers only "Sign in to buy"', () => {
    signedIn = false;
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(buyProps).toHaveLength(0);
    const personal = document.querySelector<HTMLElement>(
      '[data-edition="personal"]'
    )!;
    expect(
      within(personal)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Get it free']);
    const commercial = [
      ...document.querySelectorAll<HTMLElement>('[data-edition="commercial"]'),
    ];
    for (const card of commercial) {
      const buttons = within(card).getAllByRole('button');
      expect(buttons.map((b) => b.textContent)).toEqual(['Sign in to buy']);
      // Signing in is the card's primary action: there is no guest checkout.
      expect(buttons[0]).toHaveAttribute('data-variant', 'default');
      // Signed out, a paid card only signs in: its licence and terms box
      // is on the card once signed in, where the order is made (#565).
      expect(within(card).queryByRole('checkbox')).toBeNull();
    }
    tickFree(personal);
    fireEvent.click(within(personal).getByRole('button'));
    fireEvent.click(
      within(commercial[0]).getByRole('button', { name: 'Sign in to buy' })
    );
    expect(signIn).toHaveBeenCalledTimes(2);
  });

  it('orders by the item edition from metadata, not by price or title', () => {
    // An item marked Commercial stays Commercial even with a free price.
    const freeCommercial = personalItem({
      _id: 'promo',
      title: 'Promo',
      slug: 'promo',
      data: { edition: 'commercial' },
    } as Partial<PublicItemView>);
    state.items = [freeCommercial, commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(cardTitles()).toEqual([
      'Zeta: Noncommercial',
      'Promo: Noncommercial',
      'RenderWeld Commercial: Solo',
      'RenderWeld Commercial: Studio',
      'RenderWeld Commercial: Agency',
    ]);
    expect(document.querySelectorAll('[data-edition="personal"]')).toHaveLength(
      1
    );
  });

  it('never says "open source" or "locked image"', () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/open[\s-]?source/i);
    expect(text).not.toMatch(/locked\s+(docker\s+)?image/i);
  });
});

describe('PricingCatalog: no guest checkout (orders open only after sign-in)', () => {
  it('signed out, "Sign in to buy" signs in and comes back to /pricing', () => {
    signedIn = false;
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    expect(screen.queryByRole('button', { name: 'Buy now' })).toBeNull();
    expect(screen.queryByLabelText('Email')).toBeNull();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Sign in to buy' })[0]
    );
    expect(signIn).toHaveBeenCalledWith(`${window.location.origin}/pricing`);
  });

  it('an old ?buy= link opens no guest form', () => {
    signedIn = false;
    window.history.replaceState(null, '', '/pricing?buy=commercial%3Astudio');
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(screen.queryByLabelText('Email')).toBeNull();
    expect(screen.queryByLabelText('Name')).toBeNull();
  });

  it('shows the sign-in buttons while sign-in is still loading, or never loads', () => {
    authLoading = true;
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(buyProps).toHaveLength(0);
    expect(
      screen.getAllByRole('button', { name: 'Sign in to buy' })
    ).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Get it free' })).toBeVisible();
  });

  it("signed in: the SDK's Buy button", () => {
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    expect(screen.queryByRole('button', { name: 'Sign in to buy' })).toBeNull();
    expect(buyProps).toHaveLength(3);
  });

  it('turns on the coupon code field on paid offers only (issue #211)', () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(buyProps.map((p) => [p.variantId, p.coupons])).toEqual([
      ['noncommercial', false],
      ['solo', true],
      ['studio', true],
      ['agency', true],
    ]);
  });
});

describe('PricingCatalog with server-read items', () => {
  it('renders the server items without reading the store in the browser', () => {
    state.loading = true; // the browser read would only show a spinner
    render(<PricingCatalog serverItems={[item()]} />);
    expect(screen.getByText('RenderWeld: Solo')).toBeInTheDocument();
    expect(screen.getByText(/123\.45/)).toBeInTheDocument();
    expect(browserReads).toBe(0);
  });

  it('says the prices are not showing when the server read found nothing published', () => {
    render(<PricingCatalog serverItems={[]} />);
    expect(
      screen.getByText('Prices are not showing right now')
    ).toBeInTheDocument();
    expect(browserReads).toBe(0);
  });

  it('falls back to the browser read when the server could not read', () => {
    state.items = [item()];
    render(<PricingCatalog serverItems={null} />);
    expect(screen.getByText('RenderWeld: Solo')).toBeInTheDocument();
    expect(browserReads).toBeGreaterThan(0);
  });
});

describe('priceLabel', () => {
  it('formats from the price itself', () => {
    expect(
      priceLabel({ id: 'x', currency: 'usd', mode: 'fixed', amount: 4900 })
    ).toMatch(/\$49(\.00)? one-time/);
    expect(priceLabel({ id: 'x', currency: 'usd', mode: 'free' })).toBe('Free');
  });

  it('splits the term from the amount, so a card never breaks "one-time"', () => {
    expect(
      priceParts({ id: 'x', currency: 'usd', mode: 'fixed', amount: 4900 })
    ).toEqual({
      amount: expect.stringMatching(/^\$49(\.00)?$/),
      term: 'one-time',
    });
    expect(priceParts({ id: 'x', currency: 'usd', mode: 'free' })).toEqual({
      amount: 'Free',
      term: null,
    });
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    const term = screen.getAllByText('one-time')[0]!;
    expect(term.className).toContain('whitespace-nowrap');
  });
});

/**
 * There is no launch price (decision D4): a compare-at amount left on an
 * item never shows as a price rise, a date or a struck-through price.
 */
describe('no launch price', () => {
  it('shows only the price, even with a compare-at amount set', () => {
    state.items = [
      item({
        _id: 'commercial',
        slug: 'reelforge-commercial',
        variants: [
          {
            id: 'solo',
            label: 'Solo',
            prices: [
              {
                id: 'solo-usd',
                currency: 'usd',
                mode: 'fixed',
                amount: 900,
                compareAtAmount: 9900,
              },
            ],
            stock: { mode: 'none' },
          },
        ] as PublicItemView['variants'],
      }),
    ];
    const { container } = render(<PricingCatalog />);
    expect(container.textContent).toMatch(/\$9/);
    expect(container.textContent).not.toMatch(/\$99|Launch price|Goes up to/);
    expect(container.querySelector('.line-through')).toBeNull();
  });
});

describe('PricingCatalog: the free licence in one trip (studio issue #599)', () => {
  it('signed out, "Get it free" signs in and comes back to finish the claim', () => {
    signedIn = false;
    state.items = [personalItem()];
    render(<PricingCatalog />);
    tickFree();
    fireEvent.click(screen.getByRole('button', { name: 'Get it free' }));
    expect(signIn).toHaveBeenCalledWith(
      `${window.location.origin}${PERSONAL_CLAIM_RETURN}`
    );
  });

  it('with two free items listed, back from sign-in claims only the one asked for', async () => {
    window.history.replaceState(null, '', PERSONAL_CLAIM_RETURN);
    claim.checkout.mockResolvedValue({
      order: { _id: 'order_free' },
      url: null,
    });
    state.items = [
      personalItem({ _id: 'older-personal', slug: 'older', title: 'Older' }),
      personalItem(),
    ];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(claim.checkout).toHaveBeenCalledTimes(1);
    expect(claim.checkout).toHaveBeenCalledWith('personal', expect.anything());
  });

  it('back signed in with both ticks on the address, claims at once and goes to its order page', async () => {
    window.history.replaceState(null, '', CLAIM_RETURN);
    claim.checkout.mockResolvedValue({
      order: { _id: 'order_free' },
      url: null,
    });
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(claim.checkout).toHaveBeenCalledTimes(1);
    expect(claim.checkout).toHaveBeenCalledWith(
      'personal',
      expect.objectContaining({ variantId: 'noncommercial', priceId: 'free' })
    );
    expect(recallOrder()).toBe('order_free');
    // What was ticked is recorded against the new order (#565, #768).
    expect(consentPosts()).toEqual([
      {
        orderId: 'order_free',
        kind: 'free_claim',
        versions: { terms: '2026-12-01', licence: '1.0.0' },
        noncommercial: true,
      },
    ]);
    // Only the free card claims; the paid cards keep their Buy buttons.
    expect(
      buyProps.filter((p) => p.itemId === 'personal' && p.free)
    ).toHaveLength(0);
  });

  it('a refused claim says so and shows the usual button to try again', async () => {
    window.history.replaceState(null, '', CLAIM_RETURN);
    claim.checkout.mockResolvedValue(null);
    state.items = [personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Your free key didn't come through. Try again."
    );
    expect(buyProps.some((p) => p.itemId === 'personal')).toBe(true);
    // The button to try again still needs both ticks (#565, #768).
    expect(screen.getByRole('checkbox', { name: CONSENT })).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: TERMS_FREE })
    ).not.toBeChecked();
    // Nothing was ordered, so nothing is recorded.
    expect(consentPosts()).toEqual([]);
  });

  it('without ?claim=personal, a signed-in visitor still clicks to claim', () => {
    state.items = [personalItem()];
    render(<PricingCatalog />);
    expect(claim.checkout).not.toHaveBeenCalled();
    expect(buyProps.some((p) => p.itemId === 'personal')).toBe(true);
  });

  it('remembers the order across tabs (local storage)', () => {
    state.items = [personalItem()];
    render(<PricingCatalog />);
    const props = buyProps[0] as {
      onStarted: (start: { order: { _id: string } }) => void;
    };
    props.onStarted({ order: { _id: 'order_tab' } });
    expect(localStorage.getItem('renderweld:last-order')).toBe('order_tab');
  });
});

describe('PricingCatalog: the noncommercial promise (studio issue #768)', () => {
  it('signed out: "Get it free" stays disabled until both boxes are ticked', () => {
    signedIn = false;
    state.items = [personalItem()];
    render(<PricingCatalog />);
    const box = screen.getByRole('checkbox', { name: CONSENT });
    const terms = screen.getByRole('checkbox', { name: TERMS_FREE });
    const button = screen.getByRole('button', { name: 'Get it free' });
    expect(box).not.toBeChecked();
    expect(terms).not.toBeChecked();
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(signIn).not.toHaveBeenCalled();
    fireEvent.click(box);
    expect(button).toBeDisabled();
    fireEvent.click(terms);
    expect(button).toBeEnabled();
    fireEvent.click(box);
    expect(button).toBeDisabled();
  });

  it("signed in: the SDK's free Buy button is disabled until both boxes are ticked", () => {
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    const personal = document.querySelector<HTMLElement>(
      '[data-edition="personal"]'
    )!;
    const free = () => buyProps.filter((p) => p.itemId === 'personal').at(-1);
    expect(free()).toMatchObject({ free: true, disabled: true });
    fireEvent.click(within(personal).getByRole('checkbox', { name: CONSENT }));
    expect(free()).toMatchObject({ free: true, disabled: true });
    fireEvent.click(
      within(personal).getByRole('checkbox', { name: TERMS_FREE })
    );
    expect(free()).toMatchObject({ free: true, disabled: false });
  });

  it('back from sign-in without both ticks on the address, claims nothing', async () => {
    for (const search of [
      '?claim=personal',
      '?claim=personal&noncommercial=yes',
      '?claim=personal&terms=yes',
    ]) {
      window.history.replaceState(null, '', `/pricing${search}`);
      state.items = [personalItem()];
      const { unmount } = render(<PricingCatalog />);
      await act(async () => {});
      expect(claim.checkout).not.toHaveBeenCalled();
      expect(screen.getByRole('checkbox', { name: CONSENT })).not.toBeChecked();
      unmount();
    }
  });

  it('records the promise with a free claim made with the Buy button', async () => {
    state.items = [personalItem()];
    render(<PricingCatalog />);
    const props = buyProps.at(-1) as {
      onComplete: (order: { _id: string }) => void;
    };
    await act(async () => props.onComplete({ _id: 'order_click' }));
    expect(consentPosts()).toEqual([
      {
        orderId: 'order_click',
        kind: 'free_claim',
        versions: { terms: '2026-12-01', licence: '1.0.0' },
        noncommercial: true,
      },
    ]);
  });

  it('the boxes have visible labels tied to them', () => {
    signedIn = false;
    state.items = [personalItem()];
    render(<PricingCatalog />);
    const box = screen.getByRole('checkbox', { name: CONSENT });
    const label = document.querySelector(`label[for="${box.id}"]`);
    expect(label?.textContent).toBe(CONSENT);
    const terms = screen.getByRole('checkbox', { name: TERMS_FREE });
    expect(
      document.querySelector(`label[for="${terms.id}"]`)?.textContent
    ).toBe(TERMS_FREE);
  });
});

describe('PricingCatalog: the licence and terms box (studio issue #565)', () => {
  it('signed in: each paid Buy button stays disabled until its box is ticked', () => {
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    const cards = [
      ...document.querySelectorAll<HTMLElement>('[data-edition="commercial"]'),
    ];
    const last = (variantId: string) =>
      buyProps.filter((p) => p.variantId === variantId).at(-1);
    expect(['solo', 'studio', 'agency'].map((v) => last(v)?.disabled)).toEqual([
      true,
      true,
      true,
    ]);
    const box = within(cards[1]!).getByRole('checkbox', { name: TERMS_PAID });
    expect(box).not.toBeChecked();
    expect(box).toBeRequired();
    fireEvent.click(box);
    // Only that card's button: every offer is agreed to on its own.
    expect(['solo', 'studio', 'agency'].map((v) => last(v)?.disabled)).toEqual([
      true,
      false,
      true,
    ]);
    // A paid offer makes no noncommercial promise.
    expect(
      within(cards[1]!).queryByRole('checkbox', { name: CONSENT })
    ).toBeNull();
  });

  it('links the licence, the terms and the refund policy, and names the licence version', () => {
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    const card = document.querySelector<HTMLElement>(
      '[data-edition="commercial"]'
    )!;
    const label = card.querySelector('label')!;
    expect(label.textContent).toContain('(version 1.0)');
    expect(
      [...label.querySelectorAll('a')].map((a) => [
        a.textContent,
        a.getAttribute('href'),
        a.getAttribute('target'),
      ])
    ).toEqual([
      ['RenderWeld Commercial License', '/licence/commercial', '_blank'],
      ['terms of service', '/terms', '_blank'],
      ['refund policy', '/refund', '_blank'],
    ]);
  });

  it('the free card links the licence and the terms, not the refund policy', () => {
    state.items = [personalItem()];
    render(<PricingCatalog />);
    const label = screen
      .getByRole('checkbox', { name: TERMS_FREE })
      .closest('div')!
      .querySelector('label')!;
    expect(
      [...label.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    ).toEqual(['/licence/personal', '/terms']);
  });

  it('records the versions against a paid order before going on to Stripe', async () => {
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    const props = buyProps.at(-1) as {
      onStarted: (start: {
        order: { _id: string };
        url: string | null;
      }) => boolean | void;
    };
    let handled: boolean | void = undefined;
    await act(async () => {
      handled = props.onStarted({
        order: { _id: 'order_paid' },
        url: 'https://checkout.stripe.test/pay',
      });
    });
    // The page sends the buyer on itself, once the record is sent.
    expect(handled).toBe(false);
    expect(consentPosts()).toEqual([
      {
        orderId: 'order_paid',
        kind: 'checkout',
        versions: {
          terms: '2026-12-01',
          licence: '1.0',
          refund: '2026-12-01',
        },
        noncommercial: false,
      },
    ]);
  });

  it('a failed record does not stop the purchase', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    const props = buyProps.at(-1) as {
      onStarted: (start: {
        order: { _id: string };
        url: string | null;
      }) => boolean | void;
    };
    await act(async () => {
      expect(props.onStarted({ order: { _id: 'order_x' }, url: null })).toBe(
        false
      );
    });
    expect(recallOrder()).toBe('order_x');
  });
});

/** An order of `itemId` in the shape `useMyOrders` gives. */
function order(
  _id: string,
  itemId: string,
  paymentStatus = 'paid',
  checkout = 'complete'
) {
  return { _id, checkout, paymentStatus, lines: [{ itemId }] };
}

describe('PricingCatalog: one free key per account', () => {
  it('signed in with the free key already held: links to it, offers no second one', () => {
    myOrders.orders = [
      order('order_paid', 'commercial'),
      order('order_free', 'personal'),
    ];
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(
      screen.getByText('You already have your free Personal key.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See your key' })).toHaveAttribute(
      'href',
      '/dashboard/orders/order_free'
    );
    expect(buyProps.some((p) => p.itemId === 'personal')).toBe(false);
    expect(screen.queryByRole('checkbox', { name: CONSENT })).toBeNull();
    // The paid tiers are untouched.
    expect(buyProps.filter((p) => p.itemId === 'commercial')).toHaveLength(3);
  });

  it('back from "Get it free" with the key already held, claims nothing', async () => {
    window.history.replaceState(null, '', CLAIM_RETURN);
    myOrders.orders = [order('order_free', 'personal')];
    state.items = [personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(claim.checkout).not.toHaveBeenCalled();
    expect(
      screen.getByRole('link', { name: 'See your key' })
    ).toBeInTheDocument();
  });

  it('waits for the orders before claiming', async () => {
    window.history.replaceState(null, '', CLAIM_RETURN);
    myOrders.loading = true;
    state.items = [personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(claim.checkout).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Checking your keys…' })
    ).toBeDisabled();
  });

  it('claims as before when the orders could not be read', async () => {
    window.history.replaceState(null, '', CLAIM_RETURN);
    myOrders.error = 'down';
    claim.checkout.mockResolvedValue({
      order: { _id: 'order_new' },
      url: null,
    });
    state.items = [personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(claim.checkout).toHaveBeenCalledTimes(1);
  });

  it('a refunded or unfinished free order does not count as a key', () => {
    expect(
      freeKeyOrderId(
        [
          order('refunded', 'personal', 'refunded'),
          order('left', 'personal', 'unpaid', 'expired'),
          order('open', 'personal', 'unpaid', 'open'),
          order('other', 'commercial'),
        ] as never,
        'personal'
      )
    ).toBeNull();
    expect(
      freeKeyOrderId([order('kept', 'personal')] as never, 'personal')
    ).toBe('kept');
  });
});

describe('PricingCatalog: invoice details (#884)', () => {
  const FORM = 'Buying for a company? Add invoice details (optional)';

  it('hides the invoice form when nothing paid is on sale', () => {
    state.items = [personalItem()];
    render(<PricingCatalog />);
    expect(screen.queryByText(FORM)).not.toBeInTheDocument();
  });

  it('hides it when the store lists nothing, from the server too', () => {
    render(<PricingCatalog serverItems={[]} />);
    expect(screen.queryByText(FORM)).not.toBeInTheDocument();
  });

  it('shows it when a paid offer is listed', () => {
    state.items = [item()];
    render(<PricingCatalog />);
    expect(screen.getByText(FORM)).toBeInTheDocument();
  });

  it('shows it for a paid offer the server read', () => {
    render(<PricingCatalog serverItems={[item()]} />);
    expect(screen.getByText(FORM)).toBeInTheDocument();
  });
});
