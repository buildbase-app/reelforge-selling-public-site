'use client';

import '@/lib/zod-jitless';
import { HandCoins } from 'lucide-react';
import {
  AffiliateDashboard,
  AffiliateJoin,
  useAffiliate,
} from '@buildbase/sdk/react';
import { Spinner } from '@/components/feedback/spinner';
import { SupportContact } from '@/components/support-contact';
import { absoluteUrl } from '@/config/seo';
import { AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';

/**
 * The affiliate program (issue #185): someone who has not joined sees the
 * program's terms and joins with a code of their choice; someone who has
 * sees their link, earnings, commissions, payouts and payout setup. The
 * terms (rate, hold days, payout methods) are set in the BuildBase console,
 * never here. Payouts are by PayPal, a Wise file or by hand, never a Stripe
 * transfer: a Stripe connected account per affiliate costs the store a
 * monthly fee, so the page loads no Stripe Connect and the CSP allows none. Links point at /pricing, where checkout sends the referral.
 * English only, like the rest of the dashboard.
 */
export default function AffiliatePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-medium tracking-tight">
          <HandCoins className="h-7 w-7" aria-hidden /> Affiliate program
        </h1>
        <p className="text-muted-foreground">
          Share your link. When someone buys a RenderWeld licence through it,
          you earn a commission.
        </p>
      </div>
      {AFFILIATE_PROGRAM_ID ? (
        <Program programId={AFFILIATE_PROGRAM_ID} />
      ) : (
        <div className="bg-muted/40 rounded-xl border p-6">
          <p className="font-medium">The program isn&apos;t open yet</p>
          <p className="text-muted-foreground mt-1 text-sm">Check back soon.</p>
        </div>
      )}
      <p className="text-muted-foreground text-sm">
        Questions about commissions or payouts? <SupportContact />
      </p>
    </div>
  );
}

function Program({ programId }: { programId: string }) {
  const { data, loading, error, refetch } = useAffiliate();
  const linkUrl = absoluteUrl('/pricing');
  const joined = data.some((a) => a.programId === programId);

  if (loading) {
    return (
      <p
        role="status"
        className="text-muted-foreground flex items-center gap-2 text-sm"
      >
        <Spinner /> Loading the program…
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="text-destructive text-sm">
        We couldn&apos;t load the affiliate program. {error} Reload the page to
        try again.
      </p>
    );
  }
  return joined ? (
    <AffiliateDashboard linkUrl={linkUrl} title={null} description={null} />
  ) : (
    <AffiliateJoin
      programId={programId}
      linkUrl={linkUrl}
      chooseCode
      onJoined={() => void refetch()}
    />
  );
}
