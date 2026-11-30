'use client';

import '@/lib/zod-jitless';
import { useEffect } from 'react';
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
import { isSigningOut } from '@/components/auth/sign-in-return';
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
  // Signing out goes to the home page instead (AppSidebar), not to a
  // /signin that would start a sign-in again.
  useEffect(() => {
    if (!isAuthPending(status) && !isAuthenticated && !isSigningOut()) {
      localeRouter.replace(signInPath(window.location));
    }
  }, [isAuthenticated, status, localeRouter]);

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
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-muted-foreground">{t('redirecting')}</div>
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
