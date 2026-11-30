'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import {
  isSignInReturn,
  SIGNED_OUT,
  SIGNED_OUT_PARAM,
} from '@/components/auth/sign-in-return-url';
import { Toasts } from './toasts';
import { toast } from './toast-store';

const SignInReturnBanner = lazy(() => import('./sign-in-return-banner'));

/**
 * The page-wide feedback, mounted once in the locale layout so every page
 * has it, the public ones included (issue #133): the toasts, and the
 * "Signing you in…" banner from the moment the page sees a sign-in code,
 * before the sign-in code has even loaded. Also says "You're signed out."
 * once after signing out (`?signed_out=1`, then taken off the address).
 * The banner and its state load only on a sign-in return, so the public
 * pages stay within their JavaScript budget.
 */
export function FeedbackRoot() {
  const [signInReturn, setSignInReturn] = useState(false);
  useEffect(() => {
    if (isSignInReturn(window.location.search)) {
      void import('@/components/auth/sign-in-return').then((m) =>
        m.beginSignInReturn()
      );
      // The banner shows from its own state, read once it has loaded.
      setSignInReturn(true);
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has(SIGNED_OUT_PARAM)) {
      url.searchParams.delete(SIGNED_OUT_PARAM);
      window.history.replaceState(window.history.state, '', url.toString());
      toast.success(SIGNED_OUT);
    }
  }, []);
  return (
    <>
      {signInReturn ? (
        <Suspense fallback={null}>
          <SignInReturnBanner />
        </Suspense>
      ) : null}
      <Toasts />
    </>
  );
}
