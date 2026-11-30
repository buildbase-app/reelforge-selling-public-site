'use client';

import '@/lib/zod-jitless';
import { useEffect, useSyncExternalStore } from 'react';
import { useRouter as useLocaleRouter } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { isRtlLocale, type Locale } from '@/i18n/config';
import {
  useSaaSAuth,
  WhenAuthenticated,
  WhenUnauthenticated,
  NotificationBell,
  WhenPendingInvitations,
  PendingInvitations,
} from '@buildbase/sdk/react';
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { ThemeToggle } from '@/components/theme-toggle';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/feedback/spinner';
import {
  didSignOutFail,
  isSignInReturn,
  isSignInReturnPending,
  isSigningOut,
  onSignInReturnChange,
  onSignOutChange,
} from '@/components/auth/sign-in-return';
import {
  isSignInUnfinished,
  onSignInUnfinishedChange,
} from '@/components/auth/token-exchange';
import { WebMcpTools } from '@/components/agents/web-mcp-tools';
import { notificationLinkTarget } from '@/lib/security/safe-link';

/**
 * The SDK is still finding out who the visitor is: loading a stored
 * session, or finishing a sign-in on the way back from BuildBase. Neither
 * means signed out, so neither sends the visitor to /signin (issue #133).
 */
export function isAuthPending(status: string): boolean {
  return (
    status === 'loading' ||
    status === 'authenticating' ||
    status === 'redirecting'
  );
}

/** /signin with `next` set to the page the visitor was on. */
export function signInPath(location: { pathname: string; search: string }) {
  const next = location.pathname + location.search;
  return `/signin?next=${encodeURIComponent(next)}`;
}

export function DashboardLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, status } = useSaaSAuth();
  const localeRouter = useLocaleRouter();
  // The sidebar is pinned by side, not by writing direction; in RTL it
  // belongs on the right or the inset lays out over a gap that is not there.
  const sidebarSide = isRtlLocale(useLocale() as Locale) ? 'right' : 'left';
  const t = useTranslations('common');

  // Signed out: off to sign in, then back to this page (studio issue #598).
  // `replace`, so Back doesn't return to a page that only redirects.
  // Back from BuildBase with a sign-in code: stay until it is known whether
  // it worked. A failed one stays too, with "Sign-in didn't finish" and a
  // way to sign in again, instead of /signin starting a new sign-in at once
  // (issue #133). Signing out goes to the home page (AppSidebar).
  const returnPending = useSyncExternalStore(
    onSignInReturnChange,
    isSignInReturnPending,
    () => false
  );
  const unfinished = useSyncExternalStore(
    onSignInUnfinishedChange,
    isSignInUnfinished,
    () => false
  );
  const signingOut = useSyncExternalStore(
    onSignOutChange,
    isSigningOut,
    () => false
  );
  const signOutFailed = useSyncExternalStore(
    onSignOutChange,
    didSignOutFail,
    () => false
  );
  useEffect(() => {
    if (isAuthPending(status) || isAuthenticated || signingOut) return;
    if (unfinished || returnPending) return;
    if (isSignInReturn(window.location.search)) return;
    localeRouter.replace(signInPath(window.location));
  }, [
    isAuthenticated,
    status,
    localeRouter,
    unfinished,
    returnPending,
    signingOut,
  ]);

  if (isAuthPending(status)) {
    return (
      <div
        role="status"
        data-auth-pending={status}
        className="text-muted-foreground flex min-h-screen items-center justify-center gap-2 text-sm"
      >
        <Spinner />
        {status === 'loading' ? 'Loading your dashboard…' : 'Signing you in…'}
      </div>
    );
  }

  return (
    <>
      <WhenUnauthenticated>
        <div
          role="status"
          className="text-muted-foreground flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center text-sm"
        >
          {unfinished ? (
            <>
              <p>Sign-in didn&apos;t finish, so you&apos;re not signed in.</p>
              <a
                href={
                  typeof window === 'undefined'
                    ? '/signin'
                    : signInPath(window.location)
                }
                className="text-foreground underline underline-offset-4"
              >
                Sign in again
              </a>
            </>
          ) : signOutFailed ? (
            <>
              <p>
                Signing out didn&apos;t finish, so you&apos;re still signed in.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="text-foreground underline underline-offset-4"
              >
                Back to your dashboard
              </button>
            </>
          ) : signingOut ? (
            <p className="flex items-center gap-2">
              <Spinner /> Signing you out…
            </p>
          ) : returnPending ? (
            <p className="flex items-center gap-2">
              <Spinner /> Signing you in…
            </p>
          ) : (
            <p>{t('redirecting')}</p>
          )}
        </div>
      </WhenUnauthenticated>
      <WhenAuthenticated>
        <SidebarProvider>
          <AppSidebar side={sidebarSide} />
          <SidebarInset className="overflow-hidden">
            <header className="flex h-14 shrink-0 items-center gap-4 border-b px-4">
              <SidebarTrigger />
              <Separator orientation="vertical" className="h-6" />
              <div className="flex-1" />
              {/* One item per notification, however it was delivered; opening
                  the panel marks items seen, clicking one marks it read. */}
              <NotificationBell
                live
                inboxProps={{
                  onSelect: (item) => {
                    // A path on this site or an allow-listed https URL only.
                    const target = notificationLinkTarget(
                      item.link,
                      window.location.origin
                    );
                    if (target?.kind === 'internal') {
                      localeRouter.push(target.path);
                    } else if (target) window.location.assign(target.url);
                  },
                }}
              />
              <ThemeToggle
                labels={{
                  toggle: t('theme.toggle'),
                  light: t('theme.light'),
                  dark: t('theme.dark'),
                  system: t('theme.system'),
                }}
              />
            </header>
            <div
              id="main-content"
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-y-auto p-6 outline-none"
            >
              {/* An invited person sees what is waiting on every page, not
                  only on the empty workspace state. */}
              <WhenPendingInvitations>
                <PendingInvitations className="mb-6" />
              </WhenPendingInvitations>
              <WebMcpTools />
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </WhenAuthenticated>
    </>
  );
}
