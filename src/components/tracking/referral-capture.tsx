'use client';

import { useEffect } from 'react';
import { TRACKING_APP } from '@/lib/tracking-config';

/** The query parameter an affiliate link carries (`REFERRAL_PARAM` in the SDK). */
export const REFERRAL_QUERY = 'ref';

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
    if (!new URLSearchParams(window.location.search).has(REFERRAL_QUERY)) {
      return;
    }
    void import('@buildbase/sdk/tracking')
      .then(({ captureReferral }) =>
        captureReferral({
          serverUrl: TRACKING_APP.serverUrl,
          orgId: TRACKING_APP.orgId,
        })
      )
      .catch(() => {});
  }, []);
  return null;
}
