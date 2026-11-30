'use client';

import '@/lib/zod-jitless';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  orderDisplayStatus,
  type BuyerOrderView,
  type OrderDisplayStatus,
} from '@buildbase/sdk';
import { useMyOrders } from '@buildbase/sdk/react';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/link';
import { orderPath } from '@/lib/security/private-routes';

/**
 * One free Personal key per account. A signed-in visitor who already holds
 * the free licence sees a link to it on the Personal card instead of a
 * second "Get it free", and coming back from sign-in with
 * `?claim=personal&noncommercial=yes` goes to that order instead of
 * claiming again.
 *
 * This is the site's side only. The store itself limits it once the free
 * variant's per-buyer limit is set in the catalog; until then, a reload
 * that fails to read the orders still lets the claim through (fails open),
 * so nobody is locked out of their first key by a slow API.
 */

/** Orders that still hold a working key. */
const HOLDS_KEY: ReadonlySet<OrderDisplayStatus> = new Set([
  'paid',
  'partly_paid',
  'partially_refunded',
  'disputed',
]);

/**
 * The newest orders, in one read. An account with more orders than this
 * after its free one is left to the catalog's per-buyer limit.
 */
const ORDERS_READ = 50;

export const FREE_KEY_HELD = 'You already have your free Personal key.';
export const SEE_FREE_KEY = 'See your key';
export const CHECKING_KEYS = 'Checking your keys…';

/** The order that holds this item's free key, if the buyer has one. */
export function freeKeyOrderId(
  orders: readonly BuyerOrderView[],
  itemId: string
): string | null {
  const held = orders.find(
    (order) =>
      order.lines.some((line) => line.itemId === itemId) &&
      HOLDS_KEY.has(orderDisplayStatus(order))
  );
  return held?._id ?? null;
}

export function FreeKeyOnce({
  itemId,
  claimRequested,
  children,
}: {
  itemId: string;
  /** Back from "Get it free": go straight to the key already held. */
  claimRequested: boolean;
  children: React.ReactNode;
}) {
  const { orders, loading, error } = useMyOrders({ limit: ORDERS_READ });
  const heldId = loading || error ? null : freeKeyOrderId(orders, itemId);

  useEffect(() => {
    if (claimRequested && heldId) window.location.replace(orderPath(heldId));
  }, [claimRequested, heldId]);

  if (heldId) {
    return (
      <div className="space-y-2" data-free-key="held">
        <p className="text-muted-foreground text-sm">{FREE_KEY_HELD}</p>
        <Button className="w-full" asChild>
          <Link href={orderPath(heldId)}>{SEE_FREE_KEY}</Link>
        </Button>
      </div>
    );
  }
  // Don't claim, or offer to, before the orders say whether one is held.
  if (loading) {
    return (
      <Button disabled data-free-key="checking">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {CHECKING_KEYS}
      </Button>
    );
  }
  return children;
}
