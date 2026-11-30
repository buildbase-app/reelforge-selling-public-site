// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

/**
 * The refund page says how to ask, when we reply, how the money returns
 * and that the key stops working, and how long that takes (studio issues
 * #587 and #584).
 */
const REFUND = (await import('@/content/pages/refund/en')).default.body;

describe('refund page', () => {
  it('says how to ask and when we reply', () => {
    expect(REFUND).toContain('## How to ask');
    expect(REFUND).toMatch(/with your order number/);
    expect(REFUND).toMatch(/We reply within/);
  });

  it('says how the money returns and that the key is revoked', () => {
    expect(REFUND).toMatch(/goes back to the payment method you used/);
    expect(REFUND).toMatch(/licence keys stop working/);
  });

  it('says a refunded key stops working within about two weeks', () => {
    expect(REFUND).toContain(
      'A refunded key stops working within about two weeks'
    );
  });

  it('refunds any purchase within 14 days, no questions asked (D3)', () => {
    expect(REFUND).toContain(
      'within **14 days** of your purchase, for any reason, with no questions asked'
    );
    expect(REFUND).not.toMatch(/supported system|Optional services/);
  });

  it('explains upgrading to a higher tier (D6)', () => {
    expect(REFUND).toContain('## Upgrading to a higher tier');
    expect(REFUND).toMatch(/We refund the lower tier in full/);
  });
});
