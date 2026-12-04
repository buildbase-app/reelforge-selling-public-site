'use client';

import { useEffect } from 'react';
import { TRACKING_APP } from '@/lib/tracking-config';

/** The query parameter an affiliate link carries (`REFERRAL_PARAM` in the SDK). */
export const REFERRAL_QUERY = 'ref';

/**
 * The signed-in dashboard, in any locale. An affiliate link never points
 * there, so a `ref` in its address is something else (an old checkout
 * return) and is not a referral.
 */
const DASHBOARD_PATH = /^(?:\/[a-z]{2})?\/dashboard(?:\/|$)/;

/**
 * The id BuildBase knows this site's environment by, as `SaaSOSProvider`
 * composes it (`environmentId` in the SDK): the org id in production,
 * `<orgId>-<key>` in another environment such as the test site. The
 * referral must be captured under the same id, or the click goes to the
 * wrong environment and checkout, which reads `bb_referral:<that id>`,
 * never finds it. Written out here so the public pages don't load the SDK's
 * main bundle for one line.
 */
export function referralOrgId(
  orgId: string,
  environment: string | undefined
): string {
  return environment && environment !== 'production'
    ? `${orgId}-${environment}`
    : orgId;
}

/**
 * Keeps an affiliate's referral when a visitor lands on a public page from
 * their link (`?ref=CODE`, issue #185). `captureReferral` asks BuildBase for
 * a signed token and keeps it in this browser for the program's window;
 * `BuyButton` and `useCheckout` on /pricing send it at checkout, so the
 * affiliate earns the commission. The tracking module is loaded only when
 * the address carries a code, so a page without one pays nothing for it.
 * The SDK stores nothing once the visitor refused marketing storage. Reads
 * `TRACKING_APP`, not `@/env`, so zod stays out of the public pages' bundle.
 */
export function ReferralCapture() {
  useEffect(() => {
    if (
      DASHBOARD_PATH.test(window.location.pathname) ||
      !new URLSearchParams(window.location.search).has(REFERRAL_QUERY)
    ) {
      return;
    }
    void import('@buildbase/sdk/tracking')
      .then(({ captureReferral }) =>
        captureReferral({
          serverUrl: TRACKING_APP.serverUrl,
          orgId: referralOrgId(TRACKING_APP.orgId, TRACKING_APP.environment),
        })
      )
      .catch(() => {});
  }, []);
  return null;
}
