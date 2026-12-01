'use client';

import { buttonClass } from '@/components/ui/button-classes';
import { Link } from '@/i18n/link';
import { SignInButton } from '@/components/auth/lite-auth-button';
import { useHasSession } from '@/components/auth/session-hint';
import type { OfferActionProps } from './offer-grid';
import { freeClaimReturn } from './free-claim';
import { PurchaseConsent } from './purchase-consent';

// The same words as `copy` in ./offer-grid, kept here so the browser does
// not load that module (and the price formatting it imports).
const SIGN_IN_TO_BUY = 'Sign in to buy';
const GET_FREE = 'Get it free';

/**
 * A card's button without the provider. Signed in, it goes to /pricing.
 * Signed out, every offer needs an account first: a paid offer has "Sign in
 * to buy", which comes back to /pricing to buy there; the free licence
 * signs in and comes back to /pricing, which claims it at once (studio
 * issue #599), and only once its boxes are ticked: the licence and terms
 * (studio issue #565) and the noncommercial promise (#768). A paid offer's
 * box is on /pricing, where the order is made. There is no guest checkout:
 * orders and keys open only after sign-in.
 */
export function LiteOfferAction({ item, free, label }: OfferActionProps) {
  const hasSession = useHasSession();
  if (hasSession) {
    return (
      <Link
        href="/pricing"
        data-slot="button"
        data-variant="default"
        data-size="default"
        className={buttonClass()}
      >
        {label}
      </Link>
    );
  }
  if (free) {
    return (
      <PurchaseConsent free>
        {(agreed) => (
          <SignInButton returnTo={freeClaimReturn(item._id)} disabled={!agreed}>
            {GET_FREE}
          </SignInButton>
        )}
      </PurchaseConsent>
    );
  }
  return <SignInButton returnTo="/pricing">{SIGN_IN_TO_BUY}</SignInButton>;
}
