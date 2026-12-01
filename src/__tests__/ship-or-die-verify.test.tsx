import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SHIP_OR_DIE_SITE,
  SHIP_OR_DIE_SRC,
  SHIP_OR_DIE_ENDS_AT,
  ShipOrDieVerify,
  analyticsAccepted,
  loadShipOrDieIfAccepted,
} from '@/components/tracking/ship-or-die-verify';

/**
 * The Ship or Die script loads only after the visitor accepts analytics
 * cookies (decision D12), read from the `bb_consent` cookie that the
 * cookie banner writes.
 */
const scripts = () =>
  document.querySelectorAll(`script[src="${SHIP_OR_DIE_SRC}"]`);

function setConsent(value: string | null) {
  document.cookie =
    value === null
      ? 'bb_consent=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
      : `bb_consent=${encodeURIComponent(value)}; path=/`;
}

afterEach(() => {
  setConsent(null);
  scripts().forEach((s) => s.remove());
  vi.useRealTimers();
});

describe('analyticsAccepted', () => {
  it('is true only when analytics are accepted', () => {
    expect(analyticsAccepted('bb_consent=v1.a1.m0')).toBe(true);
    expect(analyticsAccepted('x=1; bb_consent=v1.a1.m1')).toBe(true);
    expect(analyticsAccepted('bb_consent=v1.a0.m1')).toBe(false);
    expect(analyticsAccepted('bb_consent=v1.a0.m0')).toBe(false);
    expect(analyticsAccepted('')).toBe(false);
    expect(analyticsAccepted('other_bb_consent=v1.a1.m0')).toBe(false);
    expect(analyticsAccepted('bb_consent=v2.a1.m0')).toBe(false);
    expect(analyticsAccepted('bb_consent=%E0%A4%A')).toBe(false);
  });
});

describe('ShipOrDieVerify', () => {
  it('loads nothing before the visitor answers', () => {
    render(<ShipOrDieVerify />);
    expect(scripts()).toHaveLength(0);
  });

  it('loads nothing when analytics are declined', () => {
    setConsent('v1.a0.m0');
    render(<ShipOrDieVerify />);
    expect(scripts()).toHaveLength(0);
  });

  it('loads the script once when analytics are accepted', () => {
    setConsent('v1.a1.m0');
    render(<ShipOrDieVerify />);
    render(<ShipOrDieVerify />);
    const found = scripts();
    expect(found).toHaveLength(1);
    expect((found[0] as HTMLScriptElement).dataset.site).toBe(SHIP_OR_DIE_SITE);
  });

  it('loads the script after the visitor accepts on the page', () => {
    vi.useFakeTimers();
    render(<ShipOrDieVerify />);
    vi.advanceTimersByTime(2000);
    expect(scripts()).toHaveLength(0);
    setConsent('v1.a1.m0');
    vi.advanceTimersByTime(1000);
    expect(scripts()).toHaveLength(1);
  });

  it('never loads the script after 31 December 2026', () => {
    setConsent('v1.a1.m0');
    expect(loadShipOrDieIfAccepted(document, SHIP_OR_DIE_ENDS_AT)).toBe(true);
    expect(scripts()).toHaveLength(0);
    expect(SHIP_OR_DIE_ENDS_AT).toBe(Date.parse('2027-01-01T00:00:00Z'));
  });
});
