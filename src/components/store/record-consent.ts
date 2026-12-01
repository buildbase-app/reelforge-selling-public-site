'use client';

import { LEGAL_VERSIONS } from '@/content/legal-versions';

/**
 * Records with the order what the buyer ticked (studio issues #565, #768):
 * the version of each legal document, and on a free claim the
 * noncommercial promise. The licence version is the licence the box names:
 * the Commercial License on a paid order, the Personal licence (PolyForm
 * Noncommercial) on a free claim. The server adds the time and keeps it against the
 * BuildBase order id (`OrderConsent`), as evidence for a dispute (#588).
 */
export const CONSENT_ENDPOINT = '/api/store/consent';

/** How long checkout waits for the record before going on to Stripe. */
export const CONSENT_TIMEOUT_MS = 4000;

export type ConsentKind = 'checkout' | 'free_claim';

export interface ConsentRecord {
  orderId: string;
  kind: ConsentKind;
  versions: { terms: string; licence: string; refund?: string };
  noncommercial: boolean;
}

/** What is sent for one order: a free claim agrees to no refund policy. */
export function consentRecord(
  orderId: string,
  kind: ConsentKind
): ConsentRecord {
  const { terms, refund, commercial, personal } = LEGAL_VERSIONS;
  return kind === 'free_claim'
    ? {
        orderId,
        kind,
        versions: { terms, licence: personal },
        noncommercial: true,
      }
    : {
        orderId,
        kind,
        versions: { terms, licence: commercial, refund },
        noncommercial: false,
      };
}

/**
 * Sends the record and answers whether it was kept. Never throws and never
 * waits longer than `timeoutMs`, so a slow or failed record does not stop
 * the purchase. The request is not cancelled at the timeout: `keepalive`
 * lets it finish while the page moves on to Stripe.
 */
export async function recordConsent(
  orderId: string,
  kind: ConsentKind,
  timeoutMs = CONSENT_TIMEOUT_MS
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  const sent = fetch(CONSENT_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    keepalive: true,
    body: JSON.stringify(consentRecord(orderId, kind)),
  }).then(
    (res) => res.ok,
    () => false
  );
  try {
    return await Promise.race([sent, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
