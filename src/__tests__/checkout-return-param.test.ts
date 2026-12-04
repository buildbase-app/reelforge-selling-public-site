import { describe, expect, it } from 'vitest';
import {
  CHECKOUT_QUERY,
  checkoutRefOf,
  orderReturnUrl,
} from '@/components/store/last-order';
import { REFERRAL_QUERY } from '@/components/tracking/referral-capture';

/**
 * A checkout's return address names its checkout reference. It used `?ref=`,
 * the affiliate link's parameter, so every visit to a receipt sent a
 * referral click for a code nobody had (affiliate end-to-end run, 4
 * December). It uses `?checkout=` now, and still reads `?ref=` from a
 * return URL set before the change.
 */
describe('the checkout return parameter', () => {
  it('is not the affiliate parameter', () => {
    expect(CHECKOUT_QUERY).not.toBe(REFERRAL_QUERY);
    const url = new URL(orderReturnUrl('https://renderweld.com', 'abc123'));
    expect(url.pathname).toBe('/dashboard/orders');
    expect(url.searchParams.get(CHECKOUT_QUERY)).toBe('abc123');
    expect(url.searchParams.has(REFERRAL_QUERY)).toBe(false);
  });

  it('reads the new name first, and the old one from a checkout in flight', () => {
    expect(checkoutRefOf(new URLSearchParams('checkout=new1'))).toBe('new1');
    expect(checkoutRefOf(new URLSearchParams('ref=old1'))).toBe('old1');
    expect(checkoutRefOf(new URLSearchParams('checkout=new1&ref=old1'))).toBe(
      'new1'
    );
    expect(checkoutRefOf(new URLSearchParams(''))).toBeNull();
  });
});
