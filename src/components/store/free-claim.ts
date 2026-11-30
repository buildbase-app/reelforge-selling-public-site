'use client';

/**
 * The free Personal licence in one trip (studio issue #599): "Get it free"
 * signs in and comes back to /pricing with `?claim=personal`, and /pricing
 * then claims the free licence at once and goes on to its order page. Kept apart
 * from the catalog so the provider-free cards can import it cheaply.
 *
 * "Get it free" works only once the visitor ticks "I'll use this key for
 * noncommercial purposes only." (studio issue #768). The tick travels
 * through sign-in as `noncommercial=yes` on the return address, and the
 * claim runs at once only when it is there.
 */
export const FREE_CLAIM_PARAM = 'claim';
export const FREE_CLAIM_VALUE = 'personal';
export const NONCOMMERCIAL_PARAM = 'noncommercial';
export const NONCOMMERCIAL_VALUE = 'yes';

/** The tick box's label on the free Personal card. */
export const NONCOMMERCIAL_CONSENT =
  "I'll use this key for noncommercial purposes only.";

/** Where sign-in from "Get it free" comes back to, once the box is ticked. */
export const FREE_CLAIM_RETURN = `/pricing?${FREE_CLAIM_PARAM}=${FREE_CLAIM_VALUE}&${NONCOMMERCIAL_PARAM}=${NONCOMMERCIAL_VALUE}`;

/**
 * True when this address asks to finish the free claim and carries the
 * noncommercial promise. `?claim=personal` alone (an old or hand-made
 * link) shows the card with its tick box instead.
 */
export function wantsFreeClaim(search: string): boolean {
  const params = new URLSearchParams(search);
  return (
    params.get(FREE_CLAIM_PARAM) === FREE_CLAIM_VALUE &&
    params.get(NONCOMMERCIAL_PARAM) === NONCOMMERCIAL_VALUE
  );
}
