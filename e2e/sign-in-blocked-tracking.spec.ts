import { test, expect, type BrowserContext } from '@playwright/test';

/**
 * Sign-in works whatever happens to analytics (studio issue #596). Two
 * ways a blocker (uBlock Origin, Brave shields) or a bad network stops
 * tracking: its requests are dropped, or its script never loads. Either
 * way the page stays and the header's Sign in still leaves for BuildBase's
 * hosted sign-in page, which is stubbed here so the test stays offline.
 */

const AUTH_HOST = /\.auth\.buildbase\.app\//;

async function stubHostedSignIn(context: BrowserContext) {
  await context.route(AUTH_HOST, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>hosted sign-in</p>' })
  );
}

/** A blocker's usual rule: drop anything named tracking or analytics. */
async function blockTrackingRequests(context: BrowserContext) {
  const blocked: string[] = [];
  await context.route(/track|analytic|telemetry|beacon|\/collect/i, (route) => {
    blocked.push(route.request().url());
    return route.abort('blockedbyclient');
  });
  return blocked;
}

/**
 * The tracker's own chunks never load: every script the page fetches for
 * tracking as it opens. Chunk names are hashes, so this finds them by
 * their content. Chunks fetched later, for sign-in, still load: the SDK
 * shares some code between the two, and a blocker matches addresses, not
 * content, so it cannot single those out.
 */
async function blockTrackingChunk(context: BrowserContext) {
  const blocked: string[] = [];
  const state = { on: true };
  await context.route(/\/_next\/static\/.+\.js(\?|$)/, async (route) => {
    if (!state.on) return route.continue();
    const response = await route.fetch();
    const body = await response.text();
    if (/BuildBaseTracking/.test(body) && !/signIn/.test(body)) {
      blocked.push(route.request().url());
      return route.abort('blockedbyclient');
    }
    return route.fulfill({ response, body });
  });
  return { blocked, stop: () => (state.on = false) };
}

for (const path of ['/', '/pricing'] as const) {
  test(`sign-in starts with tracking requests blocked (${path})`, async ({
    context,
    page,
  }) => {
    await stubHostedSignIn(context);
    await blockTrackingRequests(context);
    await page.goto(path);
    await page
      .locator('header')
      .getByRole('button', { name: 'Sign in' })
      .first()
      .click();
    await page.waitForURL(AUTH_HOST);
  });
}

test('a blocked tracking chunk leaves the page and sign-in working', async ({
  context,
  page,
}) => {
  await stubHostedSignIn(context);
  const { blocked, stop } = await blockTrackingChunk(context);
  // Wait until the tracker has tried to load and failed: a page that
  // breaks does so after hydration, not on the first paint.
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect.poll(() => blocked.length).toBeGreaterThan(0);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
  const signIn = page
    .locator('header')
    .getByRole('button', { name: 'Sign in' })
    .first();
  await expect(signIn).toBeVisible();
  stop();
  await signIn.click();
  await page.waitForURL(AUTH_HOST);
});
