import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { SaaSProvider } from '@/components/saas-provider';
import { ReferralCapture } from '@/components/tracking/referral-capture';

/**
 * The pages that run the BuildBase SDK and translate in the browser: the
 * `(store)` group (`/pricing`, `/signin`) and `/dashboard`
 * (studio issue #79). The intl and BuildBase providers live here, once,
 * not in the locale layout: the public pages in `(marketing)` have neither.
 *
 * One parent for both groups also keeps one copy of the SDK's server-side
 * dependencies in the Worker: when each group mounted the providers in its
 * own layout, Turbopack emitted that 2.2 MB chunk once per group. The route
 * group adds no path segment.
 *
 * `ReferralCapture` runs here too, not only in the marketing shell: an
 * affiliate's link points at /pricing, so a visitor can land on the store
 * first with `?ref=CODE` (issue #185).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={messages}>
      <SaaSProvider>
        <ReferralCapture />
        {children}
      </SaaSProvider>
    </NextIntlClientProvider>
  );
}
