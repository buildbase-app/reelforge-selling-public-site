'use client';

import { useEffect } from 'react';

/**
 * The Ship or Die hackathon's traffic verification script, loaded only
 * after the visitor accepts analytics cookies (decision D12).
 * Disclosed in section 4 of src/content/pages/privacy/en.ts and under
 * "Other scripts" in the cookie page. The root layout mounts this on public
 * pages only, never on order or account pages, which show licence keys. The
 * URL is not versioned, so it cannot carry an integrity hash.
 *
 * The answer is read from the `bb_consent` cookie that the cookie banner
 * writes (`v1.a1.m0`: analytics yes, marketing no), not from the tracking
 * SDK, so this stays out of the SDK's bundle. Until the visitor accepts,
 * it checks once a second, so an answer given on this page counts at once;
 * it stops after loading the script.
 */
export const SHIP_OR_DIE_SRC =
  'https://www.ship-or-die.com/hackathon/verify.js';
export const SHIP_OR_DIE_SITE = 'acd9464b4008fa9c064ce0868a60633db7128deb';

const CONSENT_COOKIE = 'bb_consent';

/**
 * The pages promise the script runs "until 31 December 2026 at the latest"
 * (decision D9), so it stops loading at the end of that day in UTC even if
 * the removal (studio #892) has not been deployed yet.
 */
export const SHIP_OR_DIE_ENDS_AT = Date.UTC(2027, 0, 1);

/** True when the `bb_consent` cookie in `cookie` accepts analytics. */
export function analyticsAccepted(cookie: string): boolean {
  const entry = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`));
  if (!entry) return false;
  let value: string;
  try {
    value = decodeURIComponent(entry.slice(CONSENT_COOKIE.length + 1));
  } catch {
    return false;
  }
  return /^v1\.a1\.m[01]$/.test(value);
}

/**
 * Adds the script once, if analytics are accepted and the end date has not
 * passed. True when there is nothing left to wait for.
 */
export function loadShipOrDieIfAccepted(
  doc: Document,
  now: number = Date.now()
): boolean {
  if (now >= SHIP_OR_DIE_ENDS_AT) return true;
  if (!analyticsAccepted(doc.cookie)) return false;
  if (!doc.querySelector(`script[src="${SHIP_OR_DIE_SRC}"]`)) {
    const script = doc.createElement('script');
    script.src = SHIP_OR_DIE_SRC;
    script.defer = true;
    script.dataset.site = SHIP_OR_DIE_SITE;
    doc.head.appendChild(script);
  }
  return true;
}

export function ShipOrDieVerify() {
  useEffect(() => {
    if (loadShipOrDieIfAccepted(document)) return;
    const timer = setInterval(() => {
      if (loadShipOrDieIfAccepted(document)) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
