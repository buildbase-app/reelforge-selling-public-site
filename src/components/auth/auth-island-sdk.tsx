'use client';

import '@/lib/zod-jitless';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSaaSAuth } from '@buildbase/sdk/react';
import { SaaSProvider } from '@/components/saas-provider';
import { markSignInUnfinished } from '@/components/auth/token-exchange';
import { isAuthCallback } from '@/lib/auth-callback';

/** How often, and how many times, a return is looked at again. */
export const CALLBACK_RECHECK_MS = 500;
export const CALLBACK_RECHECKS = 20;

export type AuthRequest =
  | {
      kind: 'signIn';
      returnUrl?: string;
      /** Called when the hosted sign-in could not be started. */
      onError?: (error: unknown) => void;
    }
  | { kind: 'callback' };

/**
 * Loaded on demand by `AuthIslandHost` (./auth-island.tsx). The provider
 * finishes a sign-in return on its own; for a sign-in request it waits until
 * the SDK knows the session, then starts the hosted sign-in. Its tracking
 * is off: sign-in mounts outside the page's tracker, so a tracking blocker
 * can't stop it (studio issue #596), and the SDK's sign-in events are not
 * counted on these pages.
 */
export default function AuthIslandSdk({ request }: { request: AuthRequest }) {
  return (
    <SaaSProvider tracking={false}>
      <AuthRunner request={request} />
    </SaaSProvider>
  );
}

function AuthRunner({ request }: { request: AuthRequest }) {
  const { status, signIn } = useSaaSAuth();
  const router = useRouter();
  const started = useRef<AuthRequest | null>(null);
  // Bumped to look at a return again: the SDK takes the code out of the
  // address without changing `status` when it refuses one.
  const [recheck, setRecheck] = useState(0);

  useEffect(() => {
    if (status !== 'authenticated' && status !== 'unauthenticated') return;
    if (request.kind === 'callback') {
      if (started.current === request) return;
      // Signed in on this page: render the header and prices again with
      // the new session cookie.
      if (status === 'authenticated') {
        started.current = request;
        router.refresh();
        return;
      }
      // Still signed out once the SDK has taken the code out of the
      // address: it refused the return (its state check, OAUTH_STATE_INVALID,
      // which shows nothing on its own) or the exchange failed. Either way
      // the visitor is told, instead of a page where nothing happened.
      if (!isAuthCallback(window.location.search)) {
        started.current = request;
        markSignInUnfinished();
        return;
      }
      if (recheck >= CALLBACK_RECHECKS) return;
      const timer = setTimeout(
        () => setRecheck((n) => n + 1),
        CALLBACK_RECHECK_MS
      );
      return () => clearTimeout(timer);
    }
    if (started.current === request) return;
    started.current = request;
    if (status === 'authenticated') {
      router.push('/dashboard');
      return;
    }
    // A failed start must reach the button, which otherwise spins forever
    // (studio issue #595).
    Promise.resolve()
      .then(() => signIn(request.returnUrl))
      .catch((error: unknown) => request.onError?.(error));
  }, [status, request, signIn, router, recheck]);

  return null;
}
