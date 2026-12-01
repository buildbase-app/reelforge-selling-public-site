// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  FREE_CLAIM,
  ORDER_STATUS,
  orderStatus,
} from '@/components/store/order-status';

const read = (p: string) =>
  readFileSync(join(__dirname, '..', '..', p), 'utf8').replace(/\s+/g, ' ');

describe('order page copy (Content C42, C43, C44)', () => {
  it('C42: a partly paid order says the rest will be emailed', () => {
    expect(ORDER_STATUS.partly_paid.label).toBe('Partly paid');
    expect(ORDER_STATUS.partly_paid.hint).toBe(
      "Part of the payment has arrived. We'll email you when the rest does."
    );
  });

  it('a checkout left on the payment page does not read as a payment on its way', () => {
    const open = ORDER_STATUS.checkout_open;
    expect(open.label).toBe('Not paid yet');
    expect(open.label).not.toMatch(/waiting/i);
    expect(open.hint).toContain('Nothing has been charged.');
    expect(open.hint).toContain('If you left the payment page');
    // A bank debit still on its way reads the same, so it keeps its line.
    expect(open.hint).toContain('bank debit');
  });

  it('C43: the order page promises an order and a licence key, not downloads', () => {
    const page = read('src/app/[locale]/(app)/dashboard/orders/order-page.tsx');
    expect(page).toContain(
      "description: 'Your RenderWeld order, receipt and licence key.'"
    );
    const view = read('src/components/store/order-view.tsx');
    expect(view).toContain(
      'When you buy RenderWeld, your order and licence key appear here'
    );
    expect(view).not.toContain('downloads and licence keys appear');
  });

  it('C44: a signed-out buyer is sent to sign in, with no link-only way in', () => {
    const view = read('src/components/store/order-view.tsx');
    expect(view).toContain('Sign in with the account you used to buy.');
    expect(view).not.toMatch(/useOrderByToken|link in your receipt/);
    expect(view).not.toContain(
      'Your order is in the account you bought it with.'
    );
  });

  it('a free claim reads as claimed, not as a payment', () => {
    const claim = {
      checkout: 'complete',
      paymentStatus: 'paid',
      total: 0,
    } as const;
    expect(orderStatus(claim)).toBe(FREE_CLAIM);
    expect(FREE_CLAIM.label).toBe('Claimed');
    expect(FREE_CLAIM.hint).not.toMatch(/paid|payment/i);
    expect(orderStatus({ ...claim, total: 2900 })).toBe(ORDER_STATUS.paid);
  });

  it('no order status or heading promises downloads', () => {
    expect(JSON.stringify(ORDER_STATUS)).not.toMatch(/download/i);
    expect(FREE_CLAIM.hint).not.toMatch(/download/i);
    const view = read('src/components/store/order-view.tsx');
    expect(view).not.toContain('Your downloads and keys');
    const licences = read(
      'src/app/[locale]/(app)/dashboard/licences/page.tsx'
    );
    expect(licences).not.toMatch(/downloads and (licence )?keys/);
  });
});
