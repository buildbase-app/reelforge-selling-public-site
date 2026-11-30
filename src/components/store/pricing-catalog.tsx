'use client';

import '@/lib/zod-jitless';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Loader2 } from 'lucide-react';
import { BuyButton, useCheckout, useSaaSAuth } from '@buildbase/sdk/react';
import type {
  CheckoutStart,
  PublicItemView,
  VariantPrice,
} from '@buildbase/sdk';
import { Button } from '@/components/ui/button';
import { BusyLabel } from '@/components/feedback/spinner';
import {
  SIGN_IN_DIDNT_OPEN,
  useSignInStart,
} from '@/components/auth/use-sign-in-start';
import { useStoreItems } from './use-store-items';
import { newCheckoutRef, orderReturnUrl, rememberOrder } from './last-order';
import { pricingCancelUrl } from './checkout-cancelled';
import { copy, OfferGrid, type OfferActionProps } from './offer-grid';
import { FREE_CLAIM_RETURN, wantsFreeClaim } from './free-claim';
import { NoncommercialConsent } from './noncommercial-consent';
import { CheckoutInvoiceDetails } from './invoice-details';
import { attachPendingBilling } from './order-billing';
import { orderPath } from '@/lib/security/private-routes';

/**
 * What can be bought, with checkout: the offer cards (`OfferGrid`) with a
 * Buy button per card. Needs `SaaSProvider` (the `(store)` pages); the
 * provider-free pages use `LitePricingCatalog`.
 *
 * `serverItems` are the items the page read on the server
 * (`getStoreItems`), so the prices are in the HTML. When the server could
 * not read them (`null` or absent: API down), the browser reads them
 * instead, as before.
 *
 * Under the cards, the optional company details for the invoice (studio
 * issue #568), attached to the order when a paid checkout starts.
 */
export function PricingCatalog({
  serverItems = null,
}: {
  serverItems?: PublicItemView[] | null;
}) {
  return (
    <>
      {serverItems ? (
        <OfferGrid items={serverItems} unreachable={false} Action={BuyAction} />
      ) : (
        <LiveCatalog />
      )}
      <CheckoutInvoiceDetails className="mx-auto mt-6 max-w-xl" />
    </>
  );
}

function LiveCatalog() {
  const { items, loading, error } = useStoreItems();

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {copy.loading}
      </div>
    );
  }
  return <OfferGrid items={items} unreachable={!!error} Action={BuyAction} />;
}

/**
 * Signed in: the SDK's checkout. Signed out: every offer needs an account
 * first ("Sign in to buy", or "Get it free" for the Personal licence), so
 * an order, its receipt and its keys only ever open after sign-in, under
 * /dashboard. There is no guest checkout.
 *
 * The card's action. The signed-out buttons show straight away, also while
 * sign-in is still loading or if it never loads, so nobody is left without
 * a way to buy (studio issue #555). The SDK's signed-in Buy button replaces
 * them only once sign-in confirms the visitor.
 *
 * The free licence's button stays disabled until the noncommercial box is
 * ticked (studio issue #768); the tick goes through sign-in on the return
 * address, so the claim back on /pricing runs only with it.
 */
function BuyAction({ item, variant, price, free, label }: OfferActionProps) {
  const { signIn, status } = useSaaSAuth();
  const origin = useOrigin();
  const claimRequested = useFreeClaimRequested();
  // One reference per offer on this page load: the return URL names it, and
  // the checkout's start records which order it became.
  const [ref] = useState(newCheckoutRef);
  const buyButton = (disabled: boolean) =>
    origin && (
      <BuyButton
        disabled={disabled}
        itemId={item._id}
        variantId={variant.id}
        priceId={price.id}
        free={free}
        amount={
          price.mode === 'pwyw' ? (price.suggested ?? price.minimum) : undefined
        }
        recurring={!!price.recurring}
        buyerCountries={item.buyerCountries}
        currency={price.currency}
        successUrl={orderReturnUrl(origin, ref)}
        cancelUrl={pricingCancelUrl(origin)}
        label={label}
        onStarted={(start: CheckoutStart) => {
          rememberOrder(start.order._id, ref);
          if (!free) attachPendingBilling(start.order._id);
        }}
        onComplete={(order) => {
          rememberOrder(order._id, ref);
          window.location.assign(`${origin}${orderPath(order._id)}`);
        }}
      />
    );
  if (status === 'authenticated') {
    if (!origin) return null;
    if (!free) return buyButton(false);
    const gated = (
      <NoncommercialConsent>
        {(agreed) => buyButton(!agreed)}
      </NoncommercialConsent>
    );
    // Back from "Get it free" with the box ticked: claim at once.
    return claimRequested ? (
      <FreeClaim
        itemId={item._id}
        variantId={variant.id}
        price={price}
        origin={origin}
        checkoutRef={ref}
        fallback={gated}
      />
    ) : (
      gated
    );
  }
  if (free) {
    return (
      <NoncommercialConsent>
        {(agreed) => (
          <SignInFirst
            disabled={!agreed}
            signIn={() =>
              signIn(
                origin ? new URL(FREE_CLAIM_RETURN, origin).href : undefined
              )
            }
          >
            {copy.getFree}
          </SignInFirst>
        )}
      </NoncommercialConsent>
    );
  }
  return (
    <SignInFirst
      signIn={() =>
        signIn(origin ? new URL('/pricing', origin).href : undefined)
      }
    >
      {copy.signInToBuy}
    </SignInFirst>
  );
}

/**
 * "Sign in to buy" or "Get it free" while signed out: a spinner from the
 * press until sign-in opens, and a message if it doesn't (issue #133).
 */
function SignInFirst({
  signIn,
  disabled,
  children,
}: {
  signIn: () => unknown;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const { pending, failed, start } = useSignInStart(signIn);
  return (
    <div className="space-y-2">
      <Button
        className="relative w-full"
        disabled={disabled}
        aria-busy={pending || undefined}
        onClick={start}
      >
        <BusyLabel busy={pending}>{children}</BusyLabel>
      </Button>
      {failed ? (
        <p role="alert" className="text-destructive text-sm">
          {SIGN_IN_DIDNT_OPEN}
        </p>
      ) : null}
    </div>
  );
}

const CLAIMING = 'Getting your free key…';
const CLAIM_FAILED = "Your free key didn't come through. Try again.";

/**
 * Back from "Get it free" with `?claim=personal&noncommercial=yes`, signed
 * in: claims the free licence at once and goes to its order page, so there
 * is no second click here (studio issue #599). `replace`, so Back doesn't
 * land on the claim address again. If the claim is refused, says so and
 * shows the card's usual button (with its tick box) to try again.
 */
function FreeClaim({
  itemId,
  variantId,
  price,
  origin,
  checkoutRef,
  fallback,
}: {
  itemId: string;
  variantId: string;
  price: VariantPrice;
  origin: string;
  checkoutRef: string;
  fallback: React.ReactNode;
}) {
  const { checkout, error } = useCheckout();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    checkout(itemId, {
      variantId,
      priceId: price.id,
      successUrl: orderReturnUrl(origin, checkoutRef),
      cancelUrl: `${origin}/pricing`,
    })
      .then((start) => {
        if (!start) {
          setFailed(true);
          return;
        }
        rememberOrder(start.order._id, checkoutRef);
        window.location.replace(
          start.url ?? `${origin}${orderPath(start.order._id)}`
        );
      })
      .catch(() => setFailed(true));
  }, [checkout, itemId, variantId, price.id, origin, checkoutRef]);

  if (!failed) {
    return (
      <Button disabled data-free-claim="pending">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {CLAIMING}
      </Button>
    );
  }
  return (
    <>
      <p role="alert" className="text-destructive text-sm">
        {error ?? CLAIM_FAILED}
      </p>
      {fallback}
    </>
  );
}

/** This page's origin in the browser, null on the server (Stripe's return URL needs it). */
const noSubscribe = () => () => {};
function useOrigin(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => null
  );
}

/**
 * True when the address asks to finish the free claim and carries the
 * noncommercial tick (`?claim=personal&noncommercial=yes`).
 */
function useFreeClaimRequested(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => wantsFreeClaim(window.location.search),
    () => false
  );
}
