'use client';

import '@/lib/zod-jitless';
import { useEffect, useSyncExternalStore } from 'react';
import { useSaaSAuth } from '@buildbase/sdk/react';
import { isAuthCallback } from '@/lib/auth-callback';
import {
  finishSignInReturn,
  isSignInReturnPending,
  onSignInReturnChange,
} from './sign-in-return';
import { markSignInUnfinished } from './token-exchange';

/** How long a refused return may look signed out before it counts as failed. */
export const REFUSED_RETURN_GRACE_MS = 1500;

/**
 * Inside the BuildBase provider: ends the "Signing you in…" banner
 * (./sign-in-return.ts) with "You're signed in." once the SDK knows the
 * session. Still signed out after the SDK has taken the code out of the
 * address means it refused the return (its state check shows nothing on
 * its own), so the visitor gets "Sign-in didn't finish" instead.
 */
export function SignInReturnWatcher() {
  const { status } = useSaaSAuth();
  const pending = useSyncExternalStore(
    onSignInReturnChange,
    isSignInReturnPending,
    () => false
  );
  useEffect(() => {
    if (!pending) return;
    if (status === 'authenticated') {
      finishSignInReturn();
      return;
    }
    if (status !== 'unauthenticated') return;
    // Looked at again on a timer: the SDK can take the code out without
    // changing `status` when it refuses one.
    let goneAt: number | null = null;
    const check = () => {
      if (isAuthCallback(window.location.search)) {
        goneAt = null;
        return;
      }
      goneAt ??= Date.now();
      if (Date.now() - goneAt >= REFUSED_RETURN_GRACE_MS) {
        markSignInUnfinished();
      }
    };
    check();
    const id = setInterval(check, 250);
    return () => clearInterval(id);
  }, [pending, status]);
  return null;
}
