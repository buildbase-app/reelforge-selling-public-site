'use client';

import '@/lib/zod-jitless';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSaaSAuth, WhenAuthenticated } from '@buildbase/sdk/react';
import { Button } from '@/components/ui/button';
import { BusyLabel } from '@/components/feedback/spinner';
import { Link } from '@/i18n/routing';
import {
  reportSignInFailure,
  SIGN_IN_TIMEOUT_MS,
  type SignInFailure,
} from './auth-island';
import { clearSignInStall } from './sign-in-stall';
import { useHasSession } from './session-hint';

/**
 * The header's auth button on pages inside `SaaSProvider` (the `(store)`
 * group). Ghost, like `LiteAuthButton`: the header's one filled button is
 * the page's primary action (studio issue #215).
 */
export function ProviderAuthButton() {
  const { signIn, isLoading, status } = useSaaSAuth();
  const t = useTranslations('common');
  const hasSession = useHasSession();
  const [failed, setFailed] = useState(false);
  // Pressed: the spinner shows until the page leaves for sign-in, or it fails.
  const [pending, setPending] = useState(false);
  // Pressed before the SDK knew the session: sign-in starts once it does.
  const [queued, setQueued] = useState(false);
  const queuedRef = useRef(false);
  // Each press is one attempt; a late answer from an earlier one is ignored.
  const attempt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      attempt.current += 1;
      window.clearTimeout(timer.current);
    },
    []
  );

  // A sign-in that neither leaves the page nor fails within 10 seconds
  // counts as failed, like `SignInButton` (studio issue #595).
  const start = () => {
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
    Promise.resolve()
      .then(() => signIn())
      .catch((error: unknown) => fail('error', error));
  };

  useEffect(() => {
    if (queuedRef.current && status === 'unauthenticated') {
      queuedRef.current = false;
      start();
    }
    // `start` changes every render; only the SDK's answer matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // While the SDK checks the session, the words it will most likely show
  // (from the server's session hint), enabled (studio issue #733): Dashboard
  // is a plain link, and a press on Sign in waits for the SDK, shown as
  // busy. The label keeps its width, so nothing in the header moves (a
  // layout shift on /pricing; studio issue #215).
  if (
    !failed &&
    (status === 'loading' ||
      status === 'authenticating' ||
      status === 'redirecting' ||
      isLoading)
  ) {
    if (hasSession && !pending && status !== 'redirecting')
      return (
        <Button variant="ghost" asChild>
          <Link href="/dashboard">{t('nav.dashboard')}</Link>
        </Button>
      );
    return (
      <Button
        variant="ghost"
        className="relative"
        aria-busy={queued || pending || status === 'redirecting' || undefined}
        onClick={() => {
          if (pending) return;
          queuedRef.current = true;
          setQueued(true);
        }}
      >
        <BusyLabel busy={queued || pending || status === 'redirecting'}>
          {t('buttons.signIn')}
        </BusyLabel>
      </Button>
    );
  }

  // Signed out, or a start that failed while the SDK still says it is
  // signing in: the button again, with the message under it.
  if (status === 'unauthenticated' || (failed && status !== 'authenticated')) {
    return (
      <span className="relative inline-flex">
        <Button
          variant="ghost"
          className="relative"
          aria-busy={pending || undefined}
          onClick={() => {
            if (!pending) start();
          }}
        >
          <BusyLabel busy={pending}>{t('buttons.signIn')}</BusyLabel>
        </Button>
        {failed ? (
          <span
            role="alert"
            className="bg-popover text-popover-foreground absolute top-full right-0 z-50 mt-2 w-64 rounded-md border p-3 text-sm whitespace-normal shadow-md"
          >
            {t('auth.signInFailed')}{' '}
            <Link href="/contact" className="underline underline-offset-4">
              {t('auth.contactSupport')}
            </Link>
            .
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <WhenAuthenticated>
      <Button variant="ghost" asChild>
        <Link href="/dashboard">{t('nav.dashboard')}</Link>
      </Button>
    </WhenAuthenticated>
  );
}
