/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node CommonJS script */
// Free Personal licence on the TEST site, end to end, with no person involved:
// sign up a fresh +test account on the BuildBase development environment
// (test mode: no mail is sent and the code is always 424242) from the
// Personal card's "Get it free" button (after ticking its noncommercial box,
// studio issue #768), dismiss the optional sign-in prompts, and check the
// site claims the free Personal licence on its own when sign-in comes back
// (no payment page, no second click), then check the order page and
// Dashboard > Licences show the key labelled Personal, with the
// "noncommercial use only" reminder. Same pattern as e2e-buyer-journey.cjs.
//
//   node scripts/e2e-personal-claim.cjs            # against https://dev.renderweld.com
//   SITE=https://dev.renderweld.com node scripts/e2e-personal-claim.cjs
//
// Needs Playwright's Chromium (or CHROMIUM_PATH). Behind an HTTPS proxy it uses HTTPS_PROXY.
// Never point it at production: it relies on test mode.
const { chromium } = require('playwright');
const SITE = (process.env.SITE || 'https://dev.renderweld.com').replace(
  /\/$/,
  ''
);
if (
  !/reelforge-dev\.|\/\/dev\.renderweld\.com/.test(SITE) &&
  !process.env.ALLOW_NON_TEST_SITE
) {
  console.error('Refusing: SITE must be the test site');
  process.exit(2);
}
const crypto = require('crypto');
const EMAIL = `e2e-free-${Date.now().toString(36)}+test@reelforge.dev`;
const PW = crypto.randomBytes(12).toString('base64url') + 'A1!';
const {
  MASKED_KEY: KEY,
  maskText,
  screenshotMasked,
  assertNoKeysInDir,
} = require('./lib/licence-keys.cjs');
const SHOTS = process.env.SHOTS || '/tmp';
// Every log line and every screenshot masks licence keys to their first
// group (studio issue #261); the run fails if a whole key was saved.
const out = (s) => console.log(maskText(s));
const clean = (t) => maskText(t.replace(/\s+/g, ' '));
const REMINDER = /noncommercial use only/i;
// The noncommercial box's label, as src/components/store/consent-copy.ts
// words it.
const CONSENT =
  "I'll use this key only for purposes the Personal licence allows (noncommercial use).";
function expect(ok, what) {
  if (!ok) throw new Error(what);
}
// On a failure, say what the browser was looking at: a challenge page from
// the CDN, an error page and a slow page all fail the same way otherwise.
const seen = { page: null, status: null, mitigated: null };
async function describePage() {
  const page = seen.page;
  if (!page) return 'no page opened';
  const title = await page.title().catch(() => '?');
  const text = clean(
    await page.innerText('body', { timeout: 2000 }).catch(() => '')
  ).slice(0, 200);
  return (
    `at ${page.url()} | first response ${seen.status ?? '?'}` +
    (seen.mitigated ? ` (cf-mitigated: ${seen.mitigated})` : '') +
    ` | title "${title}" | text "${text}"`
  );
}
(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
    ...(process.env.HTTPS_PROXY
      ? { proxy: { server: process.env.HTTPS_PROXY } }
      : {}),
  });
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 1000 },
  });
  await ctx.addCookies([
    { name: 'bb_consent', value: '1', domain: new URL(SITE).host, path: '/' },
  ]);
  const page = await ctx.newPage();
  seen.page = page;
  const first = await page.goto(SITE + '/pricing', {
    waitUntil: 'load',
    timeout: 60000,
  });
  seen.status = first ? first.status() : null;
  seen.mitigated = first ? first.headers()['cf-mitigated'] || null : null;
  await page.waitForTimeout(5000);

  // Personal first: the first card is the free Personal licence.
  const firstCard = page.locator('[data-edition]').first();
  expect(
    (await firstCard.getAttribute('data-edition')) === 'personal',
    'the first pricing card is not Personal'
  );
  const cardText = clean(await firstCard.innerText());
  expect(/Free for personal use/.test(cardText), 'no "Free for personal use"');
  expect(/\bFree\b/.test(cardText), 'the Personal card shows no "Free" price');
  out('0. pricing: Personal first | ' + cardText.slice(0, 120));

  // "Get it free" works only once the licence and terms box (#565) and the
  // noncommercial box (#768) are ticked.
  const consent = firstCard.getByRole('checkbox', { name: CONSENT });
  const terms = firstCard.locator('input[data-terms-consent]');
  const getFree = firstCard.getByRole('button', { name: 'Get it free' });
  expect(!(await consent.isChecked()), 'the noncommercial box starts ticked');
  expect(!(await terms.isChecked()), 'the terms box starts ticked');
  expect(await getFree.isDisabled(), '"Get it free" works without the ticks');
  await consent.check();
  expect(await getFree.isDisabled(), '"Get it free" works without the terms');
  await terms.check();
  expect(await getFree.isEnabled(), '"Get it free" stays off after the ticks');
  out('0b. both boxes ticked, "Get it free" enabled');
  await getFree.click();
  await page.waitForURL(/auth\.buildbase\.app/, { timeout: 30000 });
  out('1. signed out: "Get it free" sent us to sign in first');
  await page.waitForTimeout(3000);
  await page.getByText('Create account').click();
  await page.waitForTimeout(3000);
  await page.fill('input[name=name]', 'E2E Free');
  await page.fill('input[type=email]', EMAIL);
  // The test environment may offer sign-up without a password (email code
  // or link only): fill the password box only when the form has one.
  const password = page.locator('input[type=password]');
  if (await password.count()) await password.first().fill(PW);
  await page
    .getByRole('button', { name: /Create account/ })
    .last()
    .click();
  await page.waitForTimeout(8000);
  out(
    '2. sign-up submitted → ' +
      new URL(page.url()).host +
      new URL(page.url()).pathname
  );
  const codes = page.locator(
    'input[autocomplete=one-time-code], input[name*=code i], input[inputmode=numeric]'
  );
  const n = await codes.count();
  if (n) {
    if (n === 1) await codes.first().fill('424242');
    else for (let i = 0; i < 6; i++) await codes.nth(i).fill('424242'[i]);
    await page
      .getByRole('button', { name: /Verify|Continue|Confirm/ })
      .first()
      .click({ timeout: 3000 })
      .catch(() => page.keyboard.press('Enter'));
    await page.waitForTimeout(8000);
    out('3. entered test code 424242 → ' + new URL(page.url()).host);
  } else out('3. no code step shown');
  for (let i = 0; i < 5 && /auth\.buildbase\.app/.test(page.url()); i++) {
    const heading = (
      await page
        .locator('h1, h2')
        .first()
        .innerText()
        .catch(() => '')
    ).trim();
    const skip = page
      .getByRole('button', { name: /^(Not now|Skip|Maybe later|Continue)$/ })
      .first();
    if (!(await skip.count())) break;
    await skip.click();
    await page.waitForTimeout(5000);
    out('3b. prompt "' + heading + '" → dismissed');
  }
  await page.waitForURL(/dev\.renderweld\.com/, { timeout: 45000 });
  out('4. signed in on the site → ' + new URL(page.url()).pathname);

  // Back on /pricing with the ticks on the return address, the site claims
  // the free licence at once and opens its order (studio issues #599, #565,
  // #768).
  await page.waitForURL(/\/dashboard\/orders/, { timeout: 60000 }).catch(() => {
    throw new Error(
      'the free claim did not run on return from sign-in (' +
        new URL(page.url()).pathname +
        ')'
    );
  });
  expect(
    !/checkout\.stripe\.com/.test(page.url()),
    'a payment page opened for a free claim'
  );
  out('5. claimed with no payment page → ' + new URL(page.url()).pathname);
  await page.waitForTimeout(15000);
  const ot = clean(await page.innerText('main'));
  out(
    '6. order page shows: paid=' +
      /paid/i.test(ot) +
      ' personalLabel=' +
      /Personal licence/.test(ot) +
      ' reminder=' +
      REMINDER.test(ot) +
      ' key=' +
      KEY.test(ot) +
      ' | ' +
      ot.slice(0, 260)
  );
  await screenshotMasked(page, {
    path: SHOTS + '/p-6-order.png',
    fullPage: true,
  });
  expect(/Personal licence/.test(ot), 'order page: no "Personal licence"');
  expect(REMINDER.test(ot), 'order page: no noncommercial reminder');
  expect(KEY.test(ot), 'order page: no licence key');
  // The key's own label (the seller's message may mention Commercial).
  expect(
    (await page.locator('main [data-edition="personal"]').count()) > 0 &&
      (await page.locator('main [data-edition="commercial"]').count()) === 0,
    'order page: the key is not labelled Personal only'
  );
  const upgrade = page.getByRole('link', { name: /Commercial licences/ });
  expect(
    (await upgrade.first().getAttribute('href'))?.endsWith('/pricing'),
    'order page: the reminder does not link to pricing'
  );

  await page.goto(SITE + '/dashboard/licences', { waitUntil: 'load' });
  await page.waitForTimeout(10000);
  const lt = clean(await page.innerText('main').catch(() => ''));
  out(
    '7. dashboard licences: personalLabel=' +
      /Personal licence/.test(lt) +
      ' reminder=' +
      REMINDER.test(lt) +
      ' key=' +
      KEY.test(lt) +
      ' | ' +
      lt.slice(0, 200)
  );
  await screenshotMasked(page, {
    path: SHOTS + '/p-7-licences.png',
    fullPage: true,
  });
  expect(
    /Personal licence/.test(lt) && REMINDER.test(lt) && KEY.test(lt),
    'Dashboard > Licences does not show the Personal key with its reminder'
  );
  if (process.env.SHOTS) assertNoKeysInDir(SHOTS);
  out('PASSED: free Personal claim (' + EMAIL + ')');
  await browser.close();
})().catch(async (e) => {
  console.error('FAILED:', maskText(e.message.split('\n')[0]));
  console.error('PAGE:', await describePage());
  process.exit(1);
});
