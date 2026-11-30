'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  EMPTY_BILLING,
  hasBillingDetails,
  type BillingDetails,
} from '@/lib/store/billing-details';

/**
 * The browser side of an order's optional company details (studio issue
 * #568): read and save them through /api/orders/<id>/billing, and hold what
 * the buyer types on /pricing until a checkout starts and has an order id.
 */

function billingUrl(orderId: string): string {
  return `/api/orders/${encodeURIComponent(orderId)}/billing`;
}

/** The order's saved details, or null when it has none. */
export async function fetchOrderBilling(
  orderId: string
): Promise<BillingDetails | null> {
  const res = await fetch(billingUrl(orderId), { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Invoice details could not be read.`);
  const body = (await res.json()) as { details: BillingDetails | null };
  return body.details;
}

/**
 * Saves the order's details; all fields empty removes them. `keepalive`
 * lets the request finish while the page leaves for Stripe.
 */
export async function saveOrderBilling(
  orderId: string,
  details: BillingDetails,
  { keepalive = false }: { keepalive?: boolean } = {}
): Promise<BillingDetails | null> {
  const res = await fetch(billingUrl(orderId), {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(details),
    keepalive,
  });
  const body = (await res.json().catch(() => ({}))) as {
    details?: BillingDetails | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(body.error ?? 'Invoice details could not be saved.');
  }
  return body.details ?? null;
}

/** One order's details on its page: what is saved, and a way to change it. */
export function useOrderBilling(orderId: string) {
  const [details, setDetails] = useState<BillingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  // A failed read is said, with a retry (issue #133), not shown as "none".
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    fetchOrderBilling(orderId)
      .then((d) => live && setDetails(d))
      .catch(() => {
        if (!live) return;
        setDetails(null);
        setLoadFailed(true);
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [orderId, attempt]);
  const retry = useCallback(() => {
    setLoading(true);
    setLoadFailed(false);
    setAttempt((n) => n + 1);
  }, []);
  const save = useCallback(
    async (next: BillingDetails) => {
      const saved = await saveOrderBilling(orderId, next);
      setDetails(saved);
      return saved;
    },
    [orderId]
  );
  return { details, loading, loadFailed, retry, save };
}

/*
 * What the buyer typed on /pricing, shared by every Buy button there. Kept
 * in this tab's session storage too, so it survives a reload.
 */
/**
 * What the buyer typed at checkout, kept in memory only (never in browser
 * storage), and sent with the order when the checkout starts.
 */
let pending: BillingDetails = EMPTY_BILLING;
const listeners = new Set<() => void>();

export function setPendingBilling(next: BillingDetails) {
  pending = next;
  listeners.forEach((l) => l());
}

export function getPendingBilling(): BillingDetails {
  return pending;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePendingBilling(): BillingDetails {
  return useSyncExternalStore(
    subscribe,
    getPendingBilling,
    () => EMPTY_BILLING
  );
}

/**
 * A checkout started: attach what the buyer typed to its order. Best
 * effort; a buyer whose save is lost adds the details on the order page.
 */
export function attachPendingBilling(orderId: string) {
  const details = getPendingBilling();
  if (!hasBillingDetails(details)) return;
  void saveOrderBilling(orderId, details, { keepalive: true }).catch(() => {});
}
