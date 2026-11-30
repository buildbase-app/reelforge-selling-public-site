import { test, expect } from '@playwright/test';

/**
 * There is no launch price (decision D4): neither the home page nor
 * /pricing states a launch-price end date or a "Goes up to" price rise,
 * in the server HTML or after hydration.
 */
for (const path of ['/', '/pricing']) {
  test(`${path} shows no launch price`, async ({ page }) => {
    const res = await page.request.get(path);
    const html = await res.text();
    expect(html).not.toMatch(/Launch price|Goes up to|16 December 2026/);
    await page.goto(path);
    await expect(page.getByText(/Launch price|Goes up to/)).toHaveCount(0);
  });
}
