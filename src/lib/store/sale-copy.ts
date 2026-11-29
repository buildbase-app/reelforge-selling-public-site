/**
 * The buy-related sentences on the home and pricing pages, one set per sale
 * state, so they switch at the same moment as the buttons (`saleState` in
 * store-ctas.tsx; studio issue #553). Nothing says "buy" or "claim" until
 * the store lists something to buy or claim.
 *
 * - `paid`: a paid Commercial price is on sale.
 * - `free`: only the free Personal key can be claimed.
 * - `none`: the store lists nothing, or the store read failed.
 */
export type SaleState = 'paid' | 'free' | 'none';

/** Step 2 of "Three steps to your first reel". */
export const LICENCE_STEP: Record<SaleState, string> = {
  paid: 'Claim the free Personal key, or buy a Commercial key, on this site. The server checks it once a day and keeps rendering for 14 days without a connection.',
  free: 'Claim the free Personal key on this site; Commercial keys go on sale soon. The server checks the key once a day and keeps rendering for 14 days without a connection.',
  none: 'Get your licence key on the pricing page of this site. The server checks the key once a day and keeps rendering for 14 days without a connection.',
};

/** The sentence under "Give your agent a render server". */
export const FINAL_CTA: Record<SaleState, string> = {
  paid: 'Start with the free Personal licence. Move to Commercial when it starts earning.',
  free: 'Start with the free Personal licence. Commercial licences go on sale soon.',
  none: 'Free for personal use, one-time Commercial licence for anything that earns money. See the prices to get your key.',
};

/** The `pricing` message key for the subtitle above the prices. */
export const PRICING_SUBTITLE_KEY: Record<
  SaleState,
  'subtitle' | 'subtitleFree' | 'subtitleNoPrices'
> = {
  paid: 'subtitle',
  free: 'subtitleFree',
  none: 'subtitleNoPrices',
};
