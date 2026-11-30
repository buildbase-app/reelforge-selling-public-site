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
  useEffect(() => {
    let live = true;
    fetchOrderBilling(orderId)
      .then((d) => live && setDetails(d))
      .catch(() => live && setDetails(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [orderId]);
  const save = useCallback(
    async (next: BillingDetails) => {
      const saved = await saveOrderBilling(orderId, next);
      setDetails(saved);
      return saved;
    },
    [orderId]
  );
  return { details, loading, save };
}

/*
 * What the buyer typed on /pricing, shared by every Buy button there. Kept
 * in this tab's session storage too, so it survives a reload.
 */
const PENDING_KEY = 'renderweld:invoice-details';
let pending: BillingDetails = readPending();
const listeners = new Set<() => void>();

function readPending(): BillingDetails {
  try {
    const raw =
      typeof sessionStorage === 'undefined'
        ? null
        : sessionStorage.getItem(PENDING_KEY);
    return raw ? { ...EMPTY_BILLING, ...JSON.parse(raw) } : EMPTY_BILLING;
  } catch {
    return EMPTY_BILLING;
  }
}

export function setPendingBilling(next: BillingDetails) {
  pending = next;
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: kept in memory for this page */
  }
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
