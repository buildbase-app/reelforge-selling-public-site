'use client';

import { ORDERS_PATH } from '@/lib/security/private-routes';

/**
 * The order a checkout just started, kept in this browser so
 * /dashboard/orders can
 * show it when Stripe sends the buyer back. Local storage, not session
 * storage: the BuildBase sign-in round trip can come back in a new tab
 * (studio issue #599). A signed-in buyer's return
 * URL can't carry the order id (the order doesn't exist when the URL is
 * set), so it carries a checkout reference (`?ref=`) instead, and the
 * checkout's start records which order that reference became. Losing it is
 * harmless: the orders page then shows the newest order.
 *
 * The browser may be shared by more than one account, so sign-out forgets
 * it all (`forgetOrders`), and an order remembered here that the signed-in
 * account can't read gives way to that account's newest order.
 */
const KEY = 'renderweld:last-order';
const REF_KEY = 'renderweld:checkout-ref:';

/** A fresh reference for one checkout's return URL. */
export function newCheckoutRef(): string {
  try {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  } catch {
    return Math.random().toString(36).slice(2, 18);
  }
}

/**
 * The address a checkout returns to, naming its reference: the dashboard's
 * orders page, which needs sign-in.
 */
export function orderReturnUrl(origin: string, ref: string): string {
  return `${origin}${ORDERS_PATH}?ref=${encodeURIComponent(ref)}`;
}

export function rememberOrder(orderId: string, ref?: string | null) {
  try {
    localStorage.setItem(KEY, orderId);
    if (ref) localStorage.setItem(REF_KEY + ref, orderId);
  } catch {
    /* storage blocked: the orders page falls back to the newest order */
  }
}

/**
 * The order to show: the one the return URL's reference became, else the
 * last one this tab started.
 */
export function recallOrder(ref?: string | null): string | null {
  try {
    return (
      (ref ? localStorage.getItem(REF_KEY + ref) : null) ??
      localStorage.getItem(KEY)
    );
  } catch {
    return null;
  }
}

/**
 * Forget every order this browser remembers, so the next account to sign in
 * here isn't sent to the last one's order. Called on sign-out.
 */
export function forgetOrders() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key === KEY || key?.startsWith(REF_KEY)) localStorage.removeItem(key);
    }
  } catch {
    /* storage blocked: nothing was remembered */
  }
}
