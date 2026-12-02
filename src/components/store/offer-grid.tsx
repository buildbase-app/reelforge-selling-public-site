import { ArrowRight, Check } from 'lucide-react';
import type { PublicItemView, VariantPrice } from '@buildbase/sdk';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Link } from '@/i18n/link';
import { currentPrice, priceParts, variantBenefits } from './price';
import { editionOf, orderByEdition, type Edition } from '@/lib/store/edition';

// English only for now (src/i18n/config.ts); kept together for translation.
export const copy = {
  loading: 'Loading what is on sale…',
  notOnSaleTitle: 'Prices are not showing right now',
  notOnSaleBody:
    'The licences and their prices come straight from the store, and it listed none just now. Contact us and we will get you a key.',
  contactUs: 'Contact us',
  storeUnreachable:
    "We couldn't load prices just now. Refresh the page in a minute.",
  includes: 'What is included',
  /** Beside a paid price (owner decision D13). */
  taxNote: 'plus VAT or sales tax where applicable',
  /** Under the cards (studio issue #574); `{currency}` from the store. */
  pricesNote:
    'Prices are in {currency}. VAT or sales tax is added at checkout where it applies.',
  signInToBuy: 'Sign in to buy',
  buy: 'Buy',
  getFree: 'Get it free',
  edition: {
    personal: {
      badge: 'Personal',
      tagline: 'Free for personal use',
      note: 'For hobby, study, research, charities and schools. One deployment. Needs a free account on this site.',
    },
    commercial: {
      badge: 'Commercial',
      tagline: 'For commercial use',
      note: 'For anything that earns money: monetised channels, client work, a business. One-time licence.',
    },
  } satisfies Record<Edition, { badge: string; tagline: string; note: string }>,
};

/**
 * The line under the cards: the currency the paid prices are in, taken from
 * the store (never assumed), and how tax is handled. Null when nothing is
 * paid, so a free-only grid gets no tax line.
 */
export function pricesNote(
  prices: VariantPrice[],
  locale = 'en'
): string | null {
  const codes = [
    ...new Set(
      prices
        .filter((p) => p.mode !== 'free')
        .map((p) => p.currency.toUpperCase())
    ),
  ];
  if (codes.length === 0) return null;
  const names = codes.map((code) => {
    try {
      const part = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: code,
        currencyDisplay: 'name',
      })
        .formatToParts(2)
        .find((p) => p.type === 'currency');
      return part?.value ?? code;
    } catch {
      return code;
    }
  });
  const currency = new Intl.ListFormat(locale, {
    style: 'long',
    type: 'disjunction',
  }).format(names);
  return copy.pricesNote.replace('{currency}', currency);
}

/** What a card's button gets: the offer, and the label the card would show. */
export interface OfferActionProps {
  item: PublicItemView;
  variant: PublicItemView['variants'][number];
  price: VariantPrice;
  free: boolean;
  label: string;
}

/**
 * The offer cards, with no BuildBase provider: each variant with a price is
 * a card with its price, what it includes and a button. The button is
 * `Action`: checkout inside the provider (`PricingCatalog`), sign-in or a
 * link on provider-free pages (`LitePricingCatalog`). The free Personal
 * licence comes first, then the Commercial tiers, in the store's own order
 * (see `@/lib/store/edition`: decided from the item, never its title). With
 * nothing published it says so; it never shows a made-up price.
 */
export function OfferGrid({
  items,
  unreachable,
  Action,
  headingLevel = 2,
}: {
  items: PublicItemView[];
  unreachable: boolean;
  Action: React.ComponentType<OfferActionProps>;
  /** The "not on sale" heading's level: 3 under a section's own h2. */
  headingLevel?: 2 | 3;
}) {
  const offers = orderByEdition(items).flatMap((item) =>
    item.variants
      .map((variant) => ({ item, variant, price: currentPrice(variant) }))
      .filter((o) => o.price !== null)
  );

  if (offers.length === 0) {
    return <NotOnSale unreachable={unreachable} headingLevel={headingLevel} />;
  }

  const note = pricesNote(offers.map((o) => o.price!));

  return (
    <>
      <div
        className={
          offers.length >= 4
            ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-4'
            : 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
        }
      >
        {offers.map(({ item, variant, price }) => (
          <OfferCard
            key={`${item._id}:${variant.id}`}
            item={item}
            variant={variant}
            price={price!}
            Action={Action}
          />
        ))}
      </div>
      {note && (
        <p className="text-muted-foreground mt-4 text-center text-sm">{note}</p>
      )}
    </>
  );
}

function OfferCard({
  item,
  variant,
  price,
  Action,
}: {
  item: PublicItemView;
  variant: PublicItemView['variants'][number];
  price: VariantPrice;
  Action: React.ComponentType<OfferActionProps>;
}) {
  const benefits = variantBenefits(item, variant).filter((b) => b.title);
  const { amount, term } = priceParts(price);
  const description = variant.terms || item.summary || item.description;
  const title = variant.label ? `${item.title}: ${variant.label}` : item.title;
  const edition = editionOf(item);
  const ed = copy.edition[edition];
  const free = price.mode === 'free';
  const label = free ? copy.getFree : item.ctaText || copy.buy;

  return (
    <Card
      className={
        edition === 'personal'
          ? 'border-primary/40 flex flex-col'
          : 'flex flex-col'
      }
      data-edition={edition}
    >
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={edition === 'personal' ? 'default' : 'secondary'}>
            {ed.badge}
          </Badge>
          <span className="text-muted-foreground text-xs font-medium">
            {ed.tagline}
          </span>
        </div>
        <CardTitle className="mt-2 text-lg">{title}</CardTitle>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-3xl font-medium tracking-tight tabular-nums">
            {amount}
          </span>{' '}
          {term && (
            <span className="text-muted-foreground text-sm whitespace-nowrap">
              {term}
            </span>
          )}
        </div>
        {!free && (
          <p className="text-muted-foreground mt-1 text-xs">{copy.taxNote}</p>
        )}
        {description && (
          <CardDescription className="mt-2 whitespace-pre-line">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        <p className="text-muted-foreground mb-4 text-xs">{ed.note}</p>
        {benefits.length > 0 && (
          <>
            <p className="mb-2 text-sm font-medium">{copy.includes}</p>
            <ul className="space-y-1.5 text-sm">
              {benefits.map((b) => (
                <li key={b.id} className="flex gap-2">
                  <Check
                    className="text-primary mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden
                  />
                  {b.title}
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-2">
        <Action
          item={item}
          variant={variant}
          price={price}
          free={free}
          label={label}
        />
      </CardFooter>
    </Card>
  );
}

/**
 * True when the grid shows at least one paid offer, so checkout exists. The
 * free Personal key alone has nothing to invoice (studio issue #884).
 */
export function hasPaidOffer(items: PublicItemView[]): boolean {
  return items.some((item) =>
    item.variants.some((variant) => {
      const price = currentPrice(variant);
      return (
        price !== null &&
        price.mode !== 'free' &&
        !(price.mode === 'fixed' && !price.amount)
      );
    })
  );
}

/**
 * Shown while nothing is on sale. Its heading is an h2 on /pricing and an h3
 * in the home page's Pricing section, so two headings of one level never
 * follow each other (studio issue #735).
 */
export function NotOnSale({
  unreachable,
  headingLevel = 2,
}: {
  unreachable: boolean;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <div className="bg-muted/40 mx-auto max-w-2xl rounded-2xl border px-6 py-12 text-center">
      <Heading className="text-2xl font-medium tracking-tight">
        {copy.notOnSaleTitle}
      </Heading>
      <p className="text-muted-foreground mx-auto mt-3 max-w-xl">
        {copy.notOnSaleBody}
      </p>
      {unreachable && (
        <p className="text-muted-foreground mt-2 text-xs">
          {copy.storeUnreachable}
        </p>
      )}
      <Button size="lg" className="mt-6 gap-2" asChild>
        <Link href="/contact">
          {copy.contactUs}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
