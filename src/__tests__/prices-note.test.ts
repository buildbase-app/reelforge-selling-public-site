import { describe, expect, it, vi } from 'vitest';

vi.mock('@/i18n/link', () => ({ Link: () => null }));

import { pricesNote } from '@/components/store/offer-grid';

/** One line under the cards: currency and tax (studio issue #574). */
describe('pricesNote', () => {
  it('names the currency the store sells in and how tax is added', () => {
    expect(
      pricesNote([
        { id: 'a', currency: 'usd', mode: 'fixed', amount: 900 },
        { id: 'b', currency: 'usd', mode: 'fixed', amount: 2900 },
      ])
    ).toBe(
      'Prices are in US dollars. VAT or sales tax is added at checkout where it applies.'
    );
  });

  it('takes the currency from the store, not a default', () => {
    expect(
      pricesNote([{ id: 'a', currency: 'eur', mode: 'fixed', amount: 900 }])
    ).toContain('Prices are in euros.');
  });

  it('says nothing when every price is free', () => {
    expect(pricesNote([{ id: 'f', currency: 'usd', mode: 'free' }])).toBeNull();
  });
});
