import type { OrderDisplayStatus } from '@buildbase/sdk';

/**
 * Where an order stands, as a buyer reads it: on its order page and in the
 * dashboard's order list (`orderDisplayStatus(order)` picks the entry).
 */
// English only for now (src/i18n/config.ts); kept together for translation.
export const ORDER_STATUS: Record<
  OrderDisplayStatus,
  { label: string; hint: string; tone: 'ok' | 'wait' | 'bad' }
> = {
  paid: {
    label: 'Paid',
    hint: 'Thank you. Your downloads and licence keys are below.',
    tone: 'ok',
  },
  partly_paid: {
    label: 'Partly paid',
    hint: "Part of the payment has arrived. We'll email you when the rest does.",
    tone: 'ok',
  },
  // Both a checkout left on the payment page and a bank debit still on its
  // way read as `checkout_open`, so this says what is true of both.
  checkout_open: {
    label: 'Not paid yet',
    hint: 'Nothing has been charged. If you left the payment page, this order closes by itself and you can start again from Pricing. If you paid by bank debit, this page updates when the money arrives, which can take a few business days.',
    tone: 'wait',
  },
  not_completed: {
    label: 'Not completed',
    hint: 'The checkout ended without a payment. Nothing was charged.',
    tone: 'bad',
  },
  refunded: {
    label: 'Refunded',
    hint: 'This order was refunded; its downloads and keys no longer work.',
    tone: 'bad',
  },
  partially_refunded: {
    label: 'Partly refunded',
    hint: 'Part of this order was refunded.',
    tone: 'ok',
  },
  disputed: {
    label: 'Disputed',
    hint: 'The payment is disputed with the card issuer.',
    tone: 'bad',
  },
};
