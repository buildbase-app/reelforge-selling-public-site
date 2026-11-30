'use client';

import { CONSENT_COPY } from './consent-copy';

/**
 * The free Personal licence in one trip (studio issue #599): "Get it free"
 * signs in and comes back to /pricing with `?claim=personal`, and /pricing
 * then claims the free licence at once and goes on to its order page. Kept apart
 * from the catalog so the provider-free cards can import it cheaply.
 *
 * "Get it free" works only once the visitor ticks both of the card's boxes
 * (`PurchaseConsent`): the licence and terms (studio issue #565) and "I'll
 * use this key for noncommercial purposes only." (#768). The ticks travel
 * through sign-in as `terms=yes&noncommercial=yes` on the return address,
 * and the claim runs at once only when both are there.
 */
export const FREE_CLAIM_PARAM = 'claim';
export const FREE_CLAIM_VALUE = 'personal';
export const NONCOMMERCIAL_PARAM = 'noncommercial';
export const NONCOMMERCIAL_VALUE = 'yes';
export const TERMS_PARAM = 'terms';
export const TERMS_VALUE = 'yes';

/** The noncommercial box's label on the free Personal card. */
export const NONCOMMERCIAL_CONSENT = CONSENT_COPY.noncommercial;

/** Where sign-in from "Get it free" comes back to, once the boxes are ticked. */
export const FREE_CLAIM_RETURN = `/pricing?${FREE_CLAIM_PARAM}=${FREE_CLAIM_VALUE}&${TERMS_PARAM}=${TERMS_VALUE}&${NONCOMMERCIAL_PARAM}=${NONCOMMERCIAL_VALUE}`;

/**
 * True when this address asks to finish the free claim and carries both
 * ticks. `?claim=personal` without them (an old or hand-made link) shows
 * the card with its boxes instead.
 */
export function wantsFreeClaim(search: string): boolean {
  const params = new URLSearchParams(search);
  return (
    params.get(FREE_CLAIM_PARAM) === FREE_CLAIM_VALUE &&
    params.get(TERMS_PARAM) === TERMS_VALUE &&
    params.get(NONCOMMERCIAL_PARAM) === NONCOMMERCIAL_VALUE
  );
}
