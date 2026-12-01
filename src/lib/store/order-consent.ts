import 'server-only';
import { z } from 'zod';
import { prisma } from '@/lib/db';

/**
 * What a buyer agreed to for one order (studio issues #565, #588, #768),
 * kept in the site's own database against the BuildBase order id, since a
 * BuildBase order has no field for it. docs/DISPUTE_EVIDENCE.md says how
 * the owner reads it when a dispute arrives (#588).
 */

const VERSION = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/**
 * A licence's own version number (`1.0` for the Commercial License,
 * `1.0.0` for PolyForm Noncommercial), or the licence summary's date that
 * the checkout recorded before it named the licences themselves.
 */
const LICENCE_VERSION = z
  .string()
  .regex(/^(\d+\.\d+(\.\d+)?|\d{4}-\d{2}-\d{2})$/);

export const orderConsentSchema = z
  .object({
    orderId: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/),
    kind: z.enum(['checkout', 'free_claim']),
    versions: z.object({
      terms: VERSION,
      licence: LICENCE_VERSION,
      refund: VERSION.optional(),
    }),
    noncommercial: z.boolean(),
  })
  // A paid order agrees to the refund policy too; a free Personal claim
  // needs the noncommercial promise (#768), which the server will not
  // record as missing.
  .refine((r) => r.kind !== 'checkout' || r.versions.refund !== undefined, {
    path: ['versions', 'refund'],
    message: 'A paid order records the refund policy version',
  })
  .refine((r) => r.kind !== 'free_claim' || r.noncommercial, {
    path: ['noncommercial'],
    message: 'A free Personal claim needs the noncommercial promise',
  });

export type OrderConsentInput = z.infer<typeof orderConsentSchema>;

/**
 * Keeps the record. The first acceptance for an order stands: a second
 * one (the same tab twice, a retry) changes nothing.
 */
export async function saveOrderConsent(input: OrderConsentInput) {
  return prisma.orderConsent.upsert({
    where: { orderId: input.orderId },
    create: {
      orderId: input.orderId,
      kind: input.kind,
      termsVersion: input.versions.terms,
      licenceVersion: input.versions.licence,
      refundVersion: input.versions.refund ?? null,
      noncommercial: input.noncommercial,
    },
    update: {},
  });
}
