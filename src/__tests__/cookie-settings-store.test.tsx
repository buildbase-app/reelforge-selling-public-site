import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The footer's "Cookie settings" on the store pages (/pricing, /signin):
 * they mount the SDK's banner (`CookieConsent`), not `LiteCookieBanner`, so
 * `CookieConsent` must answer the button's event or the button does
 * nothing on the page affiliate links land on.
 */

const { openCookieBanner } = vi.hoisted(() => ({ openCookieBanner: vi.fn() }));
vi.mock('@buildbase/sdk/react', () => ({
  CookieBanner: () => null,
  openCookieBanner,
}));

import { CookieConsent } from '@/components/cookie-consent';
import { COOKIE_SETTINGS_EVENT } from '@/components/tracking/cookie-settings-button';

describe('Cookie settings on the store pages', () => {
  afterEach(() => openCookieBanner.mockClear());

  it('reopens the banner when the footer button is pressed', () => {
    render(<CookieConsent />);
    window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
    expect(openCookieBanner).toHaveBeenCalledTimes(1);
  });

  it('stops listening once the banner is gone', () => {
    const { unmount } = render(<CookieConsent />);
    unmount();
    window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
    expect(openCookieBanner).not.toHaveBeenCalled();
  });
});
