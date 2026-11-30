'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  beginSignInReturn,
  isSignInReturn,
  isSignInReturnPending,
  onSignInReturnChange,
  SIGNED_OUT,
  SIGNED_OUT_PARAM,
  SIGNING_IN,
} from '@/components/auth/sign-in-return';
import { Spinner } from './spinner';
import { Toasts } from './toasts';
import { toast } from './toast-store';

/**
 * The page-wide feedback, mounted once in the locale layout so every page
 * has it, the public ones included (issue #133): the toasts, and the
 * "Signing you in…" banner from the moment the page sees a sign-in code,
 * before the sign-in code has even loaded. Also says "You're signed out."
 * once after signing out (`?signed_out=1`, then taken off the address).
 */
export function FeedbackRoot() {
  useEffect(() => {
    if (isSignInReturn(window.location.search)) beginSignInReturn();
    const url = new URL(window.location.href);
    if (url.searchParams.has(SIGNED_OUT_PARAM)) {
      url.searchParams.delete(SIGNED_OUT_PARAM);
      window.history.replaceState(window.history.state, '', url.toString());
      toast.success(SIGNED_OUT);
    }
  }, []);
  return (
    <>
      <SignInReturnBanner />
      <Toasts />
    </>
  );
}

export function SignInReturnBanner() {
  const pending = useSyncExternalStore(
    onSignInReturnChange,
    isSignInReturnPending,
    () => false
  );
  if (!pending) return null;
  return (
    <div
      role="status"
      data-signing-in=""
      className="bg-background fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 border-b px-4 py-3 text-sm shadow-sm"
    >
      <Spinner />
      {SIGNING_IN}
    </div>
  );
}
