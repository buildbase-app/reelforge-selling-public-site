import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicItemView } from '@buildbase/sdk';

/**
 * The provider-free public pages (studio issue #79): the cookie banner's
 * first view answers exactly as the SDK's banner does, and the home page's
 * offer cards sign in (signed out) or link to /pricing (signed in) without
 * loading the BuildBase provider.
 */

const consent = {
  state: null as null | { analytics: boolean; marketing: boolean },
  set: vi.fn(),
};
let stored: null | { analytics: boolean; marketing: boolean } = null;
const setAnalyticsConsent = vi.fn();

vi.mock('@buildbase/sdk/tracking', () => ({
  useTracking: () => ({ consent }),
  getAnalyticsConsent: () => stored,
  setAnalyticsConsent: (...args: unknown[]) => setAnalyticsConsent(...args),
}));

// A started sign-in leaves the page, so its promise never settles.
const requestSignIn = vi.fn(
  (..._args: unknown[]) => new Promise<never>(() => {})
);
vi.mock('@/components/auth/auth-island', () => ({
  requestSignIn: (...args: unknown[]) => requestSignIn(...args),
  preloadAuth: vi.fn(),
  reportSignInFailure: vi.fn(),
  SIGN_IN_TIMEOUT_MS: 10_000,
}));

vi.mock('@/i18n/link', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { LiteCookieBanner } from '@/components/tracking/lite-cookie-banner';
import { LitePricingCatalog } from '@/components/store/pricing-catalog-lite';
import { SessionHintProvider } from '@/components/auth/session-hint';

const TERMS_FREE =
  'I agree to the Personal licence (PolyForm Noncommercial 1.0.0) and the terms of service.';

beforeEach(() => {
  consent.state = null;
  consent.set.mockReset();
  setAnalyticsConsent.mockReset();
  requestSignIn.mockClear();
  stored = null;
});

describe('LiteCookieBanner', () => {
  it('asks once, with the SDK banner copy and buttons', () => {
    render(<LiteCookieBanner privacyHref="/privacy" />);
    expect(
      screen.getByRole('region', { name: 'Cookie consent' })
    ).toBeInTheDocument();
    expect(screen.getByText('Cookies on this site')).toBeInTheDocument();
    // The site runs no ads (studio issue #655).
    expect(
      screen.getByText(
        /We'd like to use cookies to see how people find and use this site\. You choose which ones\./
      )
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\bads\b/);
    expect(
      screen.getByRole('link', { name: 'Privacy policy' })
    ).toHaveAttribute('href', '/privacy');
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Reject all',
      'Choose',
      'Accept all',
    ]);
  });

  it('has a solid background in both themes (studio issue #744)', () => {
    render(<LiteCookieBanner privacyHref="/privacy" />);
    const banner = screen.getByRole('region', { name: 'Cookie consent' });
    // `--background` is an HSL triplet inside `rf-consent` (globals.css), in
    // light and dark, so only `hsl(var(--background))` makes a colour.
    expect(banner).toHaveClass('rf-consent', 'bg-[hsl(var(--background))]');
    expect(banner).not.toHaveClass('bg-background');
    const css = readFileSync(
      join(process.cwd(), 'src/app/globals.css'),
      'utf8'
    );
    expect(css).toMatch(/\.rf-consent \{\s*--background: 48 18\.5% 94\.7%;/);
    expect(css).toMatch(
      /\.dark \.rf-consent \{\s*--background: 220 10\.7% 11%;/
    );
  });

  it('records "Accept all" on the tracker and in the bb_consent cookie, then hides', () => {
    render(<LiteCookieBanner privacyHref="/privacy" />);
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    const all = { analytics: true, marketing: true };
    expect(consent.set).toHaveBeenCalledWith(all, { source: 'banner' });
    expect(setAnalyticsConsent).toHaveBeenCalledWith(all, { source: 'banner' });
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('records "Reject all" as a refusal of both', () => {
    render(<LiteCookieBanner privacyHref="/privacy" />);
    fireEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    expect(setAnalyticsConsent).toHaveBeenCalledWith(
      { analytics: false, marketing: false },
      { source: 'banner' }
    );
  });

  it('stays hidden for a visitor who already answered', () => {
    stored = { analytics: true, marketing: false };
    render(<LiteCookieBanner privacyHref="/privacy" />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});

function items(): PublicItemView[] {
  const variant = (id: string, mode: 'free' | 'fixed', amount?: number) => ({
    id,
    label: id,
    prices: [{ id: `${id}-usd`, currency: 'usd', mode, amount }],
    stock: { mode: 'none' },
  });
  return [
    {
      _id: 'personal',
      title: 'Personal',
      slug: 'reelforge-personal',
      variants: [variant('noncommercial', 'free')],
      benefits: [],
    },
    {
      _id: 'commercial',
      title: 'Commercial',
      slug: 'reelforge-commercial',
      variants: [variant('solo', 'fixed', 4900)],
      benefits: [],
    },
  ] as unknown as PublicItemView[];
}

describe('LitePricingCatalog (home page, no provider)', () => {
  it('signed out: the server prices, and buttons that sign in and return to /pricing', () => {
    render(
      <SessionHintProvider hasSession={false}>
        <LitePricingCatalog serverItems={items()} />
      </SessionHintProvider>
    );
    expect(screen.getByText('Free')).toBeInTheDocument();
    // The amount, then its term in a smaller element of its own.
    const amount = screen.getByText(/^\$49(\.00)?$/);
    expect(amount.parentElement!.textContent).toMatch(/^\$49(\.00)? one-time$/);
    // Tax beside a paid price, not beside the free one (owner decision D13).
    expect(
      screen.getAllByText('plus VAT or sales tax where applicable')
    ).toHaveLength(1);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Get it free',
      'Sign in to buy',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to buy' }));
    expect(requestSignIn).toHaveBeenCalledWith(
      `${window.location.origin}/pricing`
    );
    // The free licence comes back to finish its claim (studio issue #599),
    // once its licence and terms box (#565) and its noncommercial box
    // (#768) are ticked.
    const getFree = screen.getByRole('button', { name: 'Get it free' });
    expect(getFree).toBeDisabled();
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: "I'll use this key only for purposes the Personal licence allows (noncommercial use).",
      })
    );
    expect(getFree).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: TERMS_FREE }));
    expect(getFree).toBeEnabled();
    fireEvent.click(getFree);
    expect(requestSignIn).toHaveBeenLastCalledWith(
      `${window.location.origin}/pricing?claim=personal&terms=yes&noncommercial=yes&item=personal`
    );
  });

  it('signed out: an unticked "Get it free" does not sign in (studio issue #768)', () => {
    render(
      <SessionHintProvider hasSession={false}>
        <LitePricingCatalog serverItems={items()} />
      </SessionHintProvider>
    );
    const box = screen.getByRole('checkbox', {
      name: "I'll use this key only for purposes the Personal licence allows (noncommercial use).",
    });
    expect(box).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Get it free' }));
    expect(requestSignIn).not.toHaveBeenCalled();
    // Only the free card has boxes: a paid offer's box is on /pricing,
    // where the order is made.
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(
      screen.getByRole('checkbox', { name: TERMS_FREE })
    ).not.toBeChecked();
  });

  it('signed out: no guest "Buy now": every card needs sign-in first', () => {
    render(
      <SessionHintProvider hasSession={false}>
        <LitePricingCatalog serverItems={items()} />
      </SessionHintProvider>
    );
    expect(screen.queryByRole('link', { name: 'Buy now' })).toBeNull();
    expect(document.querySelector('a[href*="buy="]')).toBeNull();
    expect(requestSignIn).not.toHaveBeenCalled();
  });

  it('signed in: each card links to /pricing, where checkout is', () => {
    render(
      <SessionHintProvider hasSession>
        <LitePricingCatalog serverItems={items()} />
      </SessionHintProvider>
    );
    const links = screen.getAllByRole('link');
    expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Get it free', '/pricing'],
      ['Buy', '/pricing'],
    ]);
    expect(requestSignIn).not.toHaveBeenCalled();
  });
});
