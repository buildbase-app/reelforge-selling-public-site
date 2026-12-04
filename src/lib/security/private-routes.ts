import { isAuthCallback } from '@/lib/auth-callback';

/**
 * Private pages live under /dashboard and need a signed-in visitor, checked
 * on the server before anything renders. Orders, receipts and licence keys
 * are read from BuildBase with the visitor's own session (`me/orders/:id`),
 * so an order id alone shows nothing to someone else; this guard also keeps
 * the pages themselves, and the ids in their addresses, behind sign-in.
 *
 * No server imports: the proxy (src/proxy.ts) runs this on every request.
 */

/** The httpOnly session cookie set by /api/auth/token. */
export const SESSION_COOKIE_NAME = 'bb-session-id';

/** Where a buyer's orders are, and where checkout comes back to. */
export const ORDERS_PATH = '/dashboard/orders';

/** One order's page: /dashboard/orders/<id>. */
export function orderPath(id: string): string {
  return `${ORDERS_PATH}/${encodeURIComponent(id)}`;
}

/** BuildBase ids and checkout references: letters, digits, `_` and `-`. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

function safeId(value: string | null): string | null {
  return value && SAFE_ID.test(value) ? value : null;
}

/** `/dashboard`, `/dashboard/...`, with or without a locale prefix. */
const DASHBOARD = /^(?:\/[a-z]{2})?\/dashboard(?:\/|$)/;

/** `/order` (the old order page), with or without a locale prefix. */
const OLD_ORDER = /^(?:\/[a-z]{2})?\/order\/?$/;

/**
 * Where an old /order address now goes, or null when `pathname` is not one.
 * `?id=` and a guest link's `?order=` go to that order's dashboard page;
 * `?ref=` (an old checkout's return) goes to the orders page as
 * `?checkout=`, which finds the
 * order it became. A guest link's `?token=` is dropped: order pages need
 * sign-in now, and the token must not travel on in an address.
 */
export function oldOrderRedirect(
  pathname: string,
  search: string
): string | null {
  if (!OLD_ORDER.test(pathname)) return null;
  const params = new URLSearchParams(search);
  const id = safeId(params.get('id')) ?? safeId(params.get('order'));
  if (id) return orderPath(id);
  const ref = safeId(params.get('ref'));
  return ref ? `${ORDERS_PATH}?checkout=${ref}` : ORDERS_PATH;
}

/**
 * The /signin address for a signed-out visitor on a private page, or null
 * when the page may render: not under /dashboard, a session cookie is
 * present, or the address is BuildBase's sign-in return (the SDK on the page
 * exchanges its code and sets the cookie).
 */
export function signInRedirect(
  pathname: string,
  search: string,
  hasSessionCookie: boolean
): string | null {
  if (!DASHBOARD.test(pathname)) return null;
  if (hasSessionCookie || isAuthCallback(search)) return null;
  return `/signin?next=${encodeURIComponent(pathname + search)}`;
}
