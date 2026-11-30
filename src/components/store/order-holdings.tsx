'use client';

import '@/lib/zod-jitless';
import { HoldingFiles, HoldingKeys } from '@buildbase/sdk/react';
import type { HoldingView } from '@buildbase/sdk';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/routing';
import { editionOfHolding, type Edition } from '@/lib/store/edition';
import { useStoreItems } from './use-store-items';

const STATE_LABEL: Record<HoldingView['state'], string> = {
  available: 'Available',
  not_yet: 'Not available yet',
  expired: 'Expired',
  revoked: 'Revoked',
};

// English only for now (src/i18n/config.ts); kept together for translation.
const EDITION_LABEL: Record<KeyEdition, string> = {
  personal: 'Personal licence',
  commercial: 'Commercial licence',
  unknown: 'Edition unknown',
};

/** A key's licence, or `unknown` when neither its item nor its id tells. */
export type KeyEdition = Edition | 'unknown';

/**
 * The edition shown above a holding: null for anything that is not a key,
 * and for a key while the store's items are still loading (so a known key
 * does not flash "unknown" first).
 */
export function keyEdition(
  holding: Pick<HoldingView, 'kind' | 'itemId'>,
  items: Parameters<typeof editionOfHolding>[1],
  loading: boolean
): KeyEdition | null {
  if (holding.kind !== 'license_key') return null;
  const edition = editionOfHolding(holding.itemId, items);
  if (edition) return edition;
  return loading ? null : 'unknown';
}

/**
 * What a purchase delivers: download links (`file`), licence keys
 * (`license_key`), and any other benefit by its title and state. A guest
 * (reading the order by its link) passes `guestOrder` and cannot give a
 * key activation back.
 *
 * Every licence key says which licence it is, Personal or Commercial, from
 * its item (`editionOfHolding`: the published item it came from, else a
 * known item id). A Personal key carries the noncommercial reminder. A key
 * whose edition neither tells says so and points to support.
 */
export function OrderHoldings({
  holdings,
  guestOrder,
}: {
  holdings: HoldingView[];
  guestOrder?: { orderId: string; token: string } | null;
}) {
  const { items, loading } = useStoreItems();
  // The seller's "Getting started" message is shown once, as the site's
  // own setup pointer (issue #133): its text lives in the store's catalog
  // and can name an old setting.
  const hasMessage = holdings.some((h) => h.kind === 'message');
  return (
    <div className="space-y-4">
      {hasMessage && <GettingStarted />}
      {holdings
        .filter((h) => h.kind !== 'message')
        .map((h) => (
          <HoldingBlock
            key={h._id}
            holding={h}
            guestOrder={guestOrder}
            edition={keyEdition(h, items, loading)}
          />
        ))}
    </div>
  );
}

/**
 * One setup pointer, in place of a "Getting started" message per order
 * (issue #133). The steps themselves are on /dashboard/setup.
 */
export function GettingStarted() {
  return (
    <div data-getting-started="" className="bg-card rounded-lg border p-4">
      <p className="font-medium">Getting started</p>
      <p className="text-muted-foreground mt-1 text-sm">
        Start the RenderWeld Docker image with{' '}
        <code className="font-mono text-xs">RENDERWELD_LICENCE_KEY</code> set
        to your key, make an API key, and connect your AI assistant.{' '}
        <Link href="/dashboard/setup" className="text-foreground underline">
          Set up RenderWeld
        </Link>{' '}
        has every step.
      </p>
    </div>
  );
}

/**
 * "Personal licence" or "Commercial licence" above a key, and the reminder;
 * or "Edition unknown" and a pointer to support.
 */
export function LicenceEdition({ edition }: { edition: KeyEdition }) {
  return (
    <div className="space-y-2" data-edition={edition}>
      <Badge
        variant={
          edition === 'personal'
            ? 'secondary'
            : edition === 'unknown'
              ? 'outline'
              : 'default'
        }
      >
        {EDITION_LABEL[edition]}
      </Badge>
      {edition === 'personal' && (
        <p
          role="note"
          className="border-warning/40 bg-warning/10 text-foreground rounded-md border px-3 py-2 text-sm"
        >
          Noncommercial use only: upgrade for commercial use.{' '}
          <Link href="/pricing" className="font-medium underline">
            See Commercial licences
          </Link>
        </p>
      )}
      {edition === 'unknown' && (
        <p role="note" className="text-muted-foreground text-sm">
          We can&apos;t tell which licence this key is.{' '}
          <Link href="/contact" className="font-medium underline">
            Contact support
          </Link>{' '}
          and we&apos;ll check it for you.
        </p>
      )}
    </div>
  );
}

/**
 * A guest's order link can't give an activation back (BuildBase allows it
 * only from an account), so it says how to free a deployment instead: ask
 * support with the order number (studio issues #583, #660). The app's
 * "limit reached" message points here.
 */
export function GuestFreeInstall({ orderId }: { orderId: string }) {
  return (
    <p role="note" data-free-install className="text-muted-foreground text-sm">
      Need to move this key to another deployment? To free a deployment,{' '}
      <Link href="/contact" className="font-medium underline">
        contact support
      </Link>{' '}
      with your order number, <span className="font-mono">{orderId}</span>.
    </p>
  );
}

/** One holding in the layout its kind takes: files, a key card, or text. */
export function HoldingBlock({
  holding,
  guestOrder,
  edition,
}: {
  holding: HoldingView;
  guestOrder?: { orderId: string; token: string } | null;
  edition: KeyEdition | null;
}) {
  const available = holding.state === 'available';
  if (available && holding.kind === 'file') {
    return <HoldingFiles holding={holding} guestOrder={guestOrder ?? null} />;
  }
  if (holding.kind === 'license_key') {
    return (
      <KeyCard holding={holding} edition={edition} guestOrder={guestOrder} />
    );
  }
  const text =
    holding.content?.instructions ?? holding.content?.text ?? undefined;
  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{holding.title ?? holding.itemTitle}</p>
        <Badge variant={available ? 'default' : 'secondary'}>
          {STATE_LABEL[holding.state] ?? holding.state}
        </Badge>
      </div>
      {edition && (
        <div className="mt-2">
          <LicenceEdition edition={edition} />
        </div>
      )}
      {text && (
        <p className="text-muted-foreground mt-2 text-sm whitespace-pre-line">
          {text}
        </p>
      )}
      {available && holding.content?.url && (
        <a
          href={holding.content.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary mt-2 inline-block text-sm underline"
        >
          {holding.content.url}
        </a>
      )}
      {holding.availableFrom && !available && (
        <p className="text-muted-foreground mt-2 text-xs">
          From {new Date(holding.availableFrom).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}

/** Why a key that is not available can't be used. */
const INACTIVE_NOTE: Record<HoldingView['state'], string> = {
  available: '',
  not_yet: 'This key is not available yet.',
  expired: 'This key has expired and no longer works.',
  revoked: 'This key was revoked and no longer works.',
};

/**
 * Every licence key in one layout (issue #133): its title, licence and
 * state on one line, then the key with its copy button and activations
 * (BuildBase's `HoldingKeys`) while it works, or why it doesn't. `orderLink`
 * names the order it came from, on pages that list keys from many orders.
 * `reminder` false leaves the noncommercial reminder to the page, which
 * shows it once per licence.
 */
export function KeyCard({
  holding,
  edition,
  guestOrder,
  orderLink,
  reminder = true,
}: {
  holding: HoldingView;
  edition: KeyEdition | null;
  guestOrder?: { orderId: string; token: string } | null;
  orderLink?: React.ReactNode;
  reminder?: boolean;
}) {
  const available = holding.state === 'available';
  return (
    <div
      data-key-card={holding.state}
      className="bg-card space-y-3 rounded-lg border p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{holding.title ?? 'Licence key'}</p>
        <Badge variant={available ? 'default' : 'secondary'}>
          {STATE_LABEL[holding.state] ?? holding.state}
        </Badge>
        {orderLink ? (
          <span className="text-muted-foreground ms-auto text-xs">
            {orderLink}
          </span>
        ) : null}
      </div>
      {edition && (reminder || edition === 'unknown') ? (
        <LicenceEdition edition={edition} />
      ) : null}
      {available ? (
        <HoldingKeys holding={holding} title={null} canRemove={!guestOrder} />
      ) : (
        <p className="text-muted-foreground text-sm">
          {INACTIVE_NOTE[holding.state]}
          {holding.availableFrom && holding.state === 'not_yet'
            ? ` It opens on ${new Date(holding.availableFrom).toLocaleDateString()}.`
            : ''}
        </p>
      )}
      {available && guestOrder ? (
        <GuestFreeInstall orderId={guestOrder.orderId} />
      ) : null}
    </div>
  );
}
