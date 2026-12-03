// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { PublicItemView } from '@buildbase/sdk';
import { AFFILIATE, commissionFor } from '@/content/affiliate-facts';
import { affiliateFaq, referralValues } from '@/lib/store/affiliate-page';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const affiliateTermsEn = (await import('@/content/pages/affiliate-terms/en'))
  .default;

/** The affiliate page and terms (issue #185) say the program's one set of numbers. */

function item(
  title: string,
  variants: { label?: string; prices: Record<string, unknown>[] }[]
): PublicItemView {
  return { title, variants } as unknown as PublicItemView;
}

describe('commissionFor', () => {
  it('is the rate of the price, rounded down to the minor unit', () => {
    expect(commissionFor(9900)).toBe(2970);
    expect(commissionFor(999)).toBe(
      Math.floor((999 * AFFILIATE.ratePercent) / 100)
    );
  });
});

describe('referralValues', () => {
  it('lists each paid fixed price with what it earns', () => {
    const values = referralValues([
      item('RenderWeld 1 Commercial', [
        {
          label: 'Solo',
          prices: [{ mode: 'fixed', amount: 9900, currency: 'usd' }],
        },
      ]),
    ]);
    expect(values).toEqual([
      {
        name: 'RenderWeld 1 Commercial: Solo',
        price: '$99.00',
        commission: '$29.70',
      },
    ]);
  });

  it('leaves out free, pay-what-you-want and retired prices', () => {
    const values = referralValues([
      item('Personal', [{ prices: [{ mode: 'free', currency: 'usd' }] }]),
      item('Tip jar', [
        { prices: [{ mode: 'pwyw', minimum: 100, currency: 'usd' }] },
      ]),
      item('Old', [
        {
          prices: [
            { mode: 'fixed', amount: 5000, currency: 'usd', retired: true },
          ],
        },
      ]),
    ]);
    expect(values).toEqual([]);
  });
});

describe('affiliate copy', () => {
  it('the FAQ and the terms state the same numbers', () => {
    const faq = affiliateFaq()
      .map((f) => f.text)
      .join(' ');
    const terms = affiliateTermsEn.body;
    for (const text of [faq, terms]) {
      expect(text).toContain(`${AFFILIATE.ratePercent}%`);
      expect(text).toContain(`${AFFILIATE.windowDays} days`);
      expect(text).toContain(`US$${AFFILIATE.minPayoutUsd}`);
      expect(text).not.toMatch(/stripe/i);
    }
    expect(terms).toContain(`${AFFILIATE.holdDays} days`);
  });

  it('escapes FAQ answers', () => {
    for (const f of affiliateFaq()) {
      const inner = f.html.replace(/^<p>/, '').replace(/<\/p>$/, '');
      expect(inner).not.toContain('<');
    }
  });
});
