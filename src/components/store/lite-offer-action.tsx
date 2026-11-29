'use client';

import { buttonClass } from '@/components/ui/button-classes';
import { Link } from '@/i18n/link';
import { SignInButton } from '@/components/auth/lite-auth-button';
import { useHasSession } from '@/components/auth/session-hint';
import type { OfferActionProps } from './offer-grid';
import { FREE_CLAIM_RETURN } from './free-claim';

// The same words as `copy` in ./offer-grid, kept here so the browser does
// not load that module (and the price formatting it imports).
const SIGN_IN_TO_BUY = 'Sign in to buy';
const GET_FREE = 'Get it free';

/**
 * A card's button without the provider. Signed in, it goes to /pricing.
 * Signed out, every offer needs an account first: a paid offer has "Sign in
 * to buy", which comes back to /pricing to buy there; the free licence
 * signs in and comes back to /pricing, which claims it at once (studio
 * issue #599). There is no guest checkout: orders and keys open only after
 * sign-in.
 */
export function LiteOfferAction({ free, label }: OfferActionProps) {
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
    return <SignInButton returnTo={FREE_CLAIM_RETURN}>{GET_FREE}</SignInButton>;
  }
  return <SignInButton returnTo="/pricing">{SIGN_IN_TO_BUY}</SignInButton>;
}
