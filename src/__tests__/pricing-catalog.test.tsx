import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicItemView } from '@buildbase/sdk';

/**
 * The pricing page shows only what the store's published items say: no
 * items, no prices (a "prices are not showing" state with a contact link); an item,
 * its own price and a Buy button that returns to /order. The free Personal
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
const guest = {
  checkout: vi.fn(),
  starting: false,
  error: null as string | null,
  reset: vi.fn(),
};
const claim = {
  checkout: vi.fn(),
  error: null as string | null,
};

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
  useGuestCheckout: () => ({ ...guest, problems: [] }),
  useCheckout: () => ({
    ...claim,
    starting: false,
    problems: [],
    reset: vi.fn(),
  }),
  BuyButton: (props: Record<string, unknown>) => {
    buyProps.push(props);
    return <button type="button">{String(props.label)}</button>;
  },
}));

vi.mock('@/i18n/link', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { PricingCatalog } from '@/components/store/pricing-catalog';
import { priceLabel, priceParts } from '@/components/store/price';
import { recallOrder } from '@/components/store/last-order';

function item(overrides: Partial<PublicItemView> = {}): PublicItemView {
  return {
    _id: 'item_1',
    title: 'ReelForge',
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
  guest.checkout.mockReset();
  guest.reset.mockReset();
  guest.error = null;
  claim.checkout.mockReset();
  claim.error = null;
  window.history.replaceState(null, '', '/pricing');
  // jsdom has no layout: the guest form scrolls itself into view.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** The two store items as the dev environment has them (test prices). */
function commercialItem(): PublicItemView {
  return item({
    _id: 'commercial',
    title: 'ReelForge Commercial',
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

  it('shows the item price and a Buy button returning to /order', () => {
    state.items = [item()];
    render(<PricingCatalog />);
    expect(screen.getByText('ReelForge: Solo')).toBeInTheDocument();
    expect(screen.getByText(/123\.45/)).toBeInTheDocument();
    expect(screen.getByText('Licence key')).toBeInTheDocument();
    expect(buyProps[0]).toMatchObject({
      itemId: 'item_1',
      variantId: 'solo',
      priceId: 'eur',
      successUrl: expect.stringMatching(/\/order\?ref=[a-z0-9]+$/),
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
    const ref = new URL(props.successUrl).searchParams.get('ref');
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
      'ReelForge Commercial: Solo',
      'ReelForge Commercial: Studio',
      'ReelForge Commercial: Agency',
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
      successUrl: expect.stringMatching(/\/order\?ref=[a-z0-9]+$/),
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

  it('signed out: "Get it free" signs in; each paid tier offers "Buy now" and "Sign in to buy"', () => {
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
      expect(buttons.map((b) => b.textContent)).toEqual([
        'Buy now',
        'Sign in to buy',
      ]);
      // "Buy now" is the card's primary action.
      expect(buttons[0]).toHaveAttribute('data-variant', 'default');
      expect(buttons[1]).toHaveAttribute('data-variant', 'outline');
    }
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
      'ReelForge Commercial: Solo',
      'ReelForge Commercial: Studio',
      'ReelForge Commercial: Agency',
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

describe('PricingCatalog: guest checkout (studio issue #257)', () => {
  function studioCard() {
    return [
      ...document.querySelectorAll<HTMLElement>('[data-edition="commercial"]'),
    ].find((c) => c.textContent?.includes('Studio'))!;
  }

  it('"Buy now" asks for a name and email, then opens Stripe with a return to /order', async () => {
    signedIn = false;
    state.items = [commercialItem(), personalItem()];
    const assign = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      origin: window.location.origin,
      search: '',
      assign,
    } as Location);
    guest.checkout.mockResolvedValue({
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
      token: 'tok',
      order: { _id: 'order_1' },
    });
    render(<PricingCatalog />);
    const card = studioCard();
    fireEvent.click(within(card).getByRole('button', { name: 'Buy now' }));
    fireEvent.change(within(card).getByLabelText('Name'), {
      target: { value: ' Ada Lovelace ' },
    });
    fireEvent.change(within(card).getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    });
    await act(async () => {
      fireEvent.click(
        within(card).getByRole('button', { name: 'Continue to payment' })
      );
    });
    expect(guest.checkout).toHaveBeenCalledWith('commercial', {
      variantId: 'studio',
      priceId: 'studio-usd',
      amount: undefined,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      successUrl: `${window.location.origin}/order`,
      cancelUrl: `${window.location.origin}/pricing?checkout=cancelled`,
    });
    expect(assign).toHaveBeenCalledWith(
      'https://checkout.stripe.com/c/pay/cs_test_1'
    );
  });

  it('shows why a guest checkout was refused, and stays on the page', async () => {
    signedIn = false;
    state.items = [commercialItem()];
    guest.error = 'Guests cannot buy here yet.';
    render(<PricingCatalog />);
    const card = studioCard();
    fireEvent.click(within(card).getByRole('button', { name: 'Buy now' }));
    expect(within(card).getByRole('alert')).toHaveTextContent(
      'Guests cannot buy here yet.'
    );
    fireEvent.click(within(card).getByRole('button', { name: 'Cancel' }));
    expect(guest.reset).toHaveBeenCalled();
    expect(within(card).getByRole('button', { name: 'Buy now' })).toBeVisible();
  });

  it('opens the card named by ?buy= (the home page\'s "Buy now")', () => {
    signedIn = false;
    window.history.replaceState(null, '', '/pricing?buy=commercial%3Astudio');
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(within(studioCard()).getByLabelText('Email')).toBeVisible();
    expect(document.activeElement).toBe(
      within(studioCard()).getByLabelText('Name')
    );
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    const others = [
      ...document.querySelectorAll<HTMLElement>('[data-edition="commercial"]'),
    ].filter((c) => c !== studioCard());
    for (const card of others) {
      expect(within(card).queryByLabelText('Email')).toBeNull();
    }
  });

  it('shows the guest buttons while sign-in is still loading, or never loads', () => {
    authLoading = true;
    state.items = [commercialItem(), personalItem()];
    render(<PricingCatalog />);
    expect(buyProps).toHaveLength(0);
    expect(screen.getAllByRole('button', { name: 'Buy now' })).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Get it free' })).toBeVisible();
  });

  it("signed in: no guest checkout, the SDK's Buy button", () => {
    state.items = [commercialItem()];
    render(<PricingCatalog />);
    expect(screen.queryByRole('button', { name: 'Buy now' })).toBeNull();
    expect(guest.checkout).not.toHaveBeenCalled();
    expect(buyProps).toHaveLength(3);
  });
});

describe('PricingCatalog with server-read items', () => {
  it('renders the server items without reading the store in the browser', () => {
    state.loading = true; // the browser read would only show a spinner
    render(<PricingCatalog serverItems={[item()]} />);
    expect(screen.getByText('ReelForge: Solo')).toBeInTheDocument();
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
    expect(screen.getByText('ReelForge: Solo')).toBeInTheDocument();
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
 * The higher price has never been charged, so it is a future rise, not a
 * struck-through "was" price (studio issue #558).
 */
describe('a launch price with a higher price set', () => {
  function launchItem(): PublicItemView {
    return item({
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
              amount: 4900,
              compareAtAmount: 9900,
            },
          ],
          stock: { mode: 'none' },
        },
      ] as PublicItemView['variants'],
    });
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says the price goes up on the end date, with no strikethrough', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    state.items = [launchItem()];
    const { container } = render(<PricingCatalog />);
    expect(container.querySelector('[data-price-rise]')).toHaveTextContent(
      /^Launch price\. Goes up to \$99(\.00)? on 16 December 2026\.$/
    );
    expect(container.querySelector('.line-through')).toBeNull();
  });

  it('shows no higher price after the launch window', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T00:00:00Z'));
    state.items = [launchItem()];
    const { container } = render(<PricingCatalog />);
    expect(container.querySelector('[data-price-rise]')).toBeNull();
    expect(container.textContent).not.toMatch(/\$99/);
  });
});

describe('PricingCatalog: the free licence in one trip (studio issue #599)', () => {
  it('signed out, "Get it free" signs in and comes back to finish the claim', () => {
    signedIn = false;
    state.items = [personalItem()];
    render(<PricingCatalog />);
    fireEvent.click(screen.getByRole('button', { name: 'Get it free' }));
    expect(signIn).toHaveBeenCalledWith(
      `${window.location.origin}/pricing?claim=personal`
    );
  });

  it('back signed in with ?claim=personal, claims at once and goes to /order', async () => {
    window.history.replaceState(null, '', '/pricing?claim=personal');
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
    // Only the free card claims; the paid cards keep their Buy buttons.
    expect(
      buyProps.filter((p) => p.itemId === 'personal' && p.free)
    ).toHaveLength(0);
  });

  it('a refused claim says so and shows the usual button to try again', async () => {
    window.history.replaceState(null, '', '/pricing?claim=personal');
    claim.checkout.mockResolvedValue(null);
    state.items = [personalItem()];
    render(<PricingCatalog />);
    await act(async () => {});
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Your free key didn't come through. Try again."
    );
    expect(buyProps.some((p) => p.itemId === 'personal')).toBe(true);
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
