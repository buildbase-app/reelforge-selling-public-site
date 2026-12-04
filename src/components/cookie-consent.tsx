'use client';

import '@/lib/zod-jitless';
import { useEffect } from 'react';
import { CookieBanner, openCookieBanner } from '@buildbase/sdk/react';
import { COOKIE_SETTINGS_EVENT } from '@/components/tracking/cookie-settings-button';

/**
 * One consent system for the whole app: the SDK's own `CookieBanner`.
 *
 * It asks once (Accept all, Reject all, or Choose between analytics and
 * marketing), in the visitor's locale, and keeps the answer in the
 * `bb_consent` cookie. `BuildBaseTracking` (mounted by `SaaSOSProvider`'s
 * `tracking` option) restores it on later pages and decides from it which
 * analytics and ad tags load, so nothing here stores consent itself.
 * `useTracking().consent` reads the same answer anywhere in the app.
 *
 * The footer's "Cookie settings" (`CookieSettingsButton`) sends
 * `COOKIE_SETTINGS_EVENT` rather than importing the SDK. On the public
 * pages `LiteCookieBanner` answers it; on the store pages (/pricing,
 * /signin), where affiliate links land, this banner is the one mounted, so
 * it answers it too, or the button would do nothing there.
 */

/** Reopen the banner on the visitor's current answer, e.g. from a settings page. */
export const openCookieChoices = openCookieBanner;

export function CookieConsent({
  privacyPolicyUrl = '/privacy',
}: {
  /** Path to the privacy policy page. Defaults to "/privacy". */
  privacyPolicyUrl?: string;
}) {
  useEffect(() => {
    const reopen = () => openCookieBanner();
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, []);
  return <CookieBanner privacyHref={privacyPolicyUrl} className="rf-consent" />;
}
