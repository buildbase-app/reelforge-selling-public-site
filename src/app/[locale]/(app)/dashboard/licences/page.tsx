'use client';

import '@/lib/zod-jitless';
import { KeyRound, Wrench } from 'lucide-react';
import { useHoldings } from '@buildbase/sdk/react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/feedback/spinner';
import { Link } from '@/i18n/routing';
import {
  GettingStarted,
  HoldingBlock,
  KeyCard,
  LicenceEdition,
  keyEdition,
} from '@/components/store/order-holdings';
import { useStoreItems } from '@/components/store/use-store-items';
import { OrderList } from '@/components/store/order-list';
import { SupportContact } from '@/components/support-contact';
import { groupHoldings, type LicenceGroup } from '@/lib/store/licence-groups';
import { orderPath } from '@/lib/security/private-routes';
import type { HoldingView } from '@buildbase/sdk';

/**
 * Everything the signed-in person holds from what they bought, one section
 * per licence (issue #133): two Personal claims are one "RenderWeld
 * Personal" section, with the keys that work first and revoked or expired
 * ones folded away below. One setup pointer for the page, then every order
 * with its receipt (BuildBase's account window lists plan invoices, not
 * one-time orders). English only for now (src/i18n/config.ts).
 */
export default function LicencesPage() {
  const { holdings, loading, error, hasNextPage } = useHoldings({ limit: 50 });
  const { items, loading: itemsLoading } = useStoreItems();
  const groups = groupHoldings(holdings, items);
  const busy = loading || (holdings.length > 0 && itemsLoading);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-medium tracking-tight">
            <KeyRound className="h-7 w-7" aria-hidden /> Licences
          </h1>
          <p className="text-muted-foreground">
            Your RenderWeld downloads and licence keys.
          </p>
        </div>
        {holdings.length > 0 && (
          <Button variant="outline" asChild>
            <Link href="/dashboard/setup">
              <Wrench className="h-4 w-4" aria-hidden /> How to set it up
            </Link>
          </Button>
        )}
      </div>

      {busy ? (
        <p
          role="status"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <Spinner /> Loading your licences…
        </p>
      ) : error ? (
        <p role="alert" className="text-destructive text-sm">
          We couldn&apos;t load your licences. {error} Reload the page to try
          again.
        </p>
      ) : groups.length === 0 ? (
        <div className="bg-muted/40 rounded-xl border p-6">
          <p className="font-medium">No licences yet</p>
          <p className="text-muted-foreground mt-1 text-sm">
            When you buy RenderWeld, its downloads and keys appear here.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/pricing">See pricing</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          <GettingStarted />
          {groups.map((group) => (
            <LicenceSection
              key={group.key}
              group={group}
              items={items}
              itemsLoading={itemsLoading}
            />
          ))}
          {hasNextPage && (
            <p className="text-muted-foreground text-sm">
              Showing the 50 newest. Older purchases are on their order pages.
            </p>
          )}
        </div>
      )}

      <section id="orders" className="scroll-mt-6">
        <OrderList />
      </section>

      <p className="text-muted-foreground text-sm">
        Problems with a download or key? <SupportContact />
      </p>
    </div>
  );
}

function LicenceSection({
  group,
  items,
  itemsLoading,
}: {
  group: LicenceGroup;
  items: Parameters<typeof keyEdition>[1];
  itemsLoading: boolean;
}) {
  const render = (h: HoldingView) => {
    const edition = keyEdition(h, items, itemsLoading);
    if (h.kind !== 'license_key') {
      return <HoldingBlock key={h._id} holding={h} edition={edition} />;
    }
    return (
      <KeyCard
        key={h._id}
        holding={h}
        edition={edition}
        reminder={false}
        orderLink={
          <Link href={orderPath(h.source.orderId)} className="underline">
            Order details
          </Link>
        }
      />
    );
  };
  const headingId = `licence-${group.key}`;
  return (
    <section
      aria-labelledby={headingId}
      data-licence-group={group.key}
      className="space-y-3"
    >
      <h2 id={headingId} className="text-lg font-medium">
        {group.title}
      </h2>
      {group.key === 'personal' && <LicenceEdition edition="personal" />}
      {group.current.length > 0 ? (
        <div className="space-y-3">{group.current.map(render)}</div>
      ) : (
        <p className="text-muted-foreground text-sm">
          No working key for this licence. The keys below no longer work.
        </p>
      )}
      {group.past.length > 0 && (
        <details data-past-keys className="rounded-lg border">
          <summary className="text-muted-foreground cursor-pointer px-4 py-3 text-sm">
            Revoked and expired ({group.past.length})
          </summary>
          <div className="space-y-3 border-t p-4">
            {group.past.map(render)}
          </div>
        </details>
      )}
    </section>
  );
}
