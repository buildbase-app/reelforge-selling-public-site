import { test, expect } from '@playwright/test';
import { fakeSignIn } from './fake-sign-in';

/**
 * Licences > Orders and receipts lists a one-time buyer's orders with a
 * link to each receipt, the order page (studio issue #258). The orders come
 * from a made-up BuildBase answer, as the rest of the signed-in pages do.
 */
const sampleOrder = {
  _id: 'order_e2e',
  checkout: 'complete',
  paymentStatus: 'paid',
  buyer: { type: 'user', id: 'u_e2e', email: 'buyer@example.com' },
  seller: { id: null, subject: { type: 'org', id: 'store' }, displayName: '' },
  shape: 'storefront',
  currency: 'usd',
  subtotal: 14900,
  total: 14900,
  refunded: 0,
  refunds: [],
  dispute: null,
  expiresAt: null,
  paidAt: '2026-11-23T06:40:00.000Z',
  createdAt: '2026-11-23T06:38:00.000Z',
  updatedAt: '2026-11-23T06:40:00.000Z',
  lines: [
    {
      lineKey: 'l1',
      itemId: 'commercial',
      itemTitle: 'ReelForge Commercial',
      typeKey: 'software',
      typeVersion: 1,
      variantId: 'studio',
      variantLabel: 'Studio',
      priceId: 'studio-usd',
      priceMode: 'fixed',
      unitAmount: 14900,
      quantity: 1,
      subtotal: 14900,
      total: 14900,
      fulfilment: 'none',
      refunded: 0,
      fulfilledAt: null,
      fulfilmentNote: null,
    },
  ],
};

test('one-time orders are listed with a link to their receipt', async ({
  page,
}) => {
  await fakeSignIn(page);
  // Registered after fakeSignIn, so it answers the orders read first.
  await page.route(/\/api\/v1\/public\/.*\/orders(\?|$)/, (route) =>
    route.fulfill({
      json: {
        docs: [sampleOrder],
        page: 1,
        totalDocs: 1,
        totalPages: 1,
        hasNextPage: false,
      },
      headers: {
        'access-control-allow-origin':
          route.request().headers()['origin'] ?? '*',
        'access-control-allow-credentials': 'true',
      },
    })
  );
  await page.goto('/dashboard/licences');
  await expect(page.locator('#orders')).toContainText('Orders and receipts');
  const row = page.locator('[data-order="order_e2e"]');
  await expect(row).toContainText('ReelForge Commercial: Studio');
  await expect(row).toContainText('$149.00');
  await expect(row).toContainText('Paid');
  await expect(row.getByRole('link', { name: 'View receipt' })).toHaveAttribute(
    'href',
    '/dashboard/orders/order_e2e'
  );
  await expect(page.locator('main')).not.toContainText(/paid plan/i);
});

test('order pages open only after sign-in, under /dashboard', async ({
  page,
}) => {
  // Signed out: the server sends the visitor to sign in first, and the
  // order page comes back after it.
  const signedOut = await page.request.get('/dashboard/orders/order_e2e', {
    maxRedirects: 0,
  });
  expect(signedOut.status()).toBe(307);
  expect(signedOut.headers()['location']).toBe(
    '/signin?next=%2Fdashboard%2Forders%2Forder_e2e'
  );
  // An old order address moves to the dashboard and drops a guest token.
  const old = await page.request.get('/order?order=order_e2e&token=secret', {
    maxRedirects: 0,
  });
  expect(old.status()).toBe(308);
  expect(old.headers()['location']).toMatch(/\/dashboard\/orders\/order_e2e$/);
});
