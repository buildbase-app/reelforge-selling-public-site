/**
 * The affiliate program's numbers, written once (issue #185), so the
 * /affiliate page, its FAQ and /affiliate/terms can't drift apart.
 *
 * OWNER: these must match the program in the BuildBase console (Selling →
 * Affiliates): rate, click window, hold days, minimum payout and payout
 * methods. Change the console and this file together.
 */
export const AFFILIATE = {
  /** Percent of what the buyer pays, after discounts, before tax. */
  ratePercent: 30,
  /** How long a click counts. */
  windowDays: 30,
  /** How long a commission is held before it can be paid (refunds take 14 days). */
  holdDays: 30,
  /** The smallest balance paid out, in US dollars. */
  minPayoutUsd: 50,
  /** How affiliates are paid, in the order offered. */
  payoutMethods: ['PayPal', 'Wise (bank transfer)'] as const,
  /** The query parameter on an affiliate link. */
  param: 'ref',
} as const;

/** "PayPal or Wise (bank transfer)". */
export const PAYOUT_METHODS_TEXT = AFFILIATE.payoutMethods.join(' or ');

/** Where people join and see their earnings (sign-in first). */
export const AFFILIATE_JOIN_PATH = '/dashboard/affiliate';
export const AFFILIATE_TERMS_PATH = '/affiliate/terms';

/** What one sale of `priceMinor` (in minor units) earns, in minor units. */
export function commissionFor(priceMinor: number): number {
  return Math.floor((priceMinor * AFFILIATE.ratePercent) / 100);
}
