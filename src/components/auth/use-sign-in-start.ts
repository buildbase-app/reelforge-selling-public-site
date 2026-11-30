'use client';

import { useEffect, useRef, useState } from 'react';
import {
  reportSignInFailure,
  SIGN_IN_TIMEOUT_MS,
  type SignInFailure,
} from './auth-island';
import { clearSignInStall } from './sign-in-stall';

/**
 * A button that sends the visitor to sign in (issue #133): busy from the
 * press until the page leaves, and failed if it neither leaves nor answers
 * within 10 seconds, or the SDK throws, like the header's button (studio
 * issue #595). A second press while busy is ignored.
 */
export function useSignInStart(signIn: () => unknown) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const attempt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      attempt.current += 1;
      window.clearTimeout(timer.current);
    },
    []
  );

  const start = () => {
    if (pending) return;
    const id = ++attempt.current;
    const fail = (kind: SignInFailure, error?: unknown) => {
      if (attempt.current !== id) return;
      attempt.current += 1;
      window.clearTimeout(timer.current);
      reportSignInFailure(kind, error);
      setPending(false);
      setFailed(true);
    };
    setFailed(false);
    setPending(true);
    clearSignInStall();
    timer.current = window.setTimeout(
      () => fail('timeout'),
      SIGN_IN_TIMEOUT_MS
    );
    // Called at once, inside the click, so the browser still counts it as
    // the visitor's own action.
    try {
      Promise.resolve(signIn()).catch((error: unknown) => fail('error', error));
    } catch (error) {
      fail('error', error);
    }
  };

  return { pending, failed, start };
}

export const SIGN_IN_DIDNT_OPEN =
  "Sign-in didn't start. Check your connection and try again.";
