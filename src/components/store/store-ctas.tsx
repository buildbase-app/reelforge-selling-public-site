import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/link';
import type { SaleState } from '@/lib/store/sale-copy';

export interface StoreCtaLabels {
  pricing: string;
  buy: string;
  free: string;
  faq: string;
}

/** The buttons' words, from the `home` messages. */
export async function getStoreCtaLabels(
  locale: string
): Promise<StoreCtaLabels> {
  const t = await getTranslations({ locale, namespace: 'home' });
  return {
    pricing: t('hero.pricing'),
    buy: t('hero.buy'),
    free: t('hero.free'),
    faq: t('hero.faq'),
  };
}

/**
 * The two main buttons: "Buy RenderWeld" and "Read the FAQ" while a paid
 * licence is on sale, "Get the free Personal licence" and "Read the FAQ"
 * while only the free Personal key can be claimed (`freeKey`), and "See
 * pricing" and "Read the FAQ" when the store lists nothing or could not be
 * read (`onSale` undefined). Decided from the published items the page read
 * on the server, so it changes without a deploy. Every primary button
 * leads to the prices.
 * No browser read and no BuildBase provider: the home page renders without
 * one (studio issue #79). A server component: nothing here runs in the
 * browser, so the buttons' classes and icons cost no JavaScript.
 */
export function StoreCtas({
  labels,
  onSale,
  freeKey,
  goalSection,
}: {
  labels: StoreCtaLabels;
  onSale?: boolean;
  /** A free key can be claimed now (`freeKeyFrom`). */
  freeKey?: boolean;
  /**
   * Where the buttons are (`hero`, `final`): the primary button then counts
   * the `primary_cta` goal through BuildBase tracking's `data-bb-goal`.
   */
  goalSection?: string;
}) {
  return (
    <Ctas
      labels={labels}
      state={saleState(onSale, freeKey)}
      goalSection={goalSection}
    />
  );
}

export type { SaleState };

/** Unknown (undefined) counts as nothing listed: the primary button still leads to the prices. */
export function saleState(onSale?: boolean, freeKey?: boolean): SaleState {
  if (onSale) return 'paid';
  if (freeKey) return 'free';
  return 'none';
}

/**
 * The page's primary action, always to the prices: "Buy RenderWeld" while a
 * paid licence is on sale, "Get the free Personal licence" while only the
 * free key can be claimed, otherwise "See pricing". The hero, the final call
 * to action and the header (`HeaderCta`) all decide it here.
 */
export function primaryCta(labels: StoreCtaLabels, state: SaleState) {
  if (state === 'paid')
    return { href: '/pricing', label: labels.buy, target: 'pricing' };
  if (state === 'free')
    return { href: '/pricing', label: labels.free, target: 'pricing' };
  return { href: '/pricing', label: labels.pricing, target: 'pricing' };
}

/** The second button, beside `primaryCta`: the FAQ in every state. */
export function secondaryCta(labels: StoreCtaLabels) {
  return { href: '/help', label: labels.faq };
}

/**
 * The same primary action in the site header on the home page (studio
 * issue #215), from the `@headerAction` slot: the header's one filled
 * button, in the accent (orange with ink text, 5.6:1). `data-header-cta`
 * tells the header it is there (see `HomeHeader`).
 */
export function HeaderCta({
  labels,
  onSale,
  freeKey,
}: {
  labels: StoreCtaLabels;
  onSale?: boolean;
  freeKey?: boolean;
}) {
  const cta = primaryCta(labels, saleState(onSale, freeKey));
  return (
    <Link
      href={cta.href}
      data-header-cta=""
      data-bb-goal="primary_cta"
      data-bb-goal-section="header"
      data-bb-goal-target={cta.target}
      className="bg-brand text-brand-foreground inline-flex h-9 shrink-0 items-center rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors hover:bg-[color-mix(in_oklab,var(--brand)_92%,black)] max-sm:px-3 max-sm:text-[13px]"
    >
      {cta.label}
    </Link>
  );
}

function Ctas({
  labels,
  state,
  goalSection,
}: {
  labels: StoreCtaLabels;
  state: SaleState;
  goalSection?: string;
}) {
  const primary = primaryCta(labels, state);
  const secondary = secondaryCta(labels);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
      <Button size="lg" className="gap-2 px-8" asChild>
        <Link
          href={primary.href}
          {...(goalSection && {
            'data-bb-goal': 'primary_cta',
            'data-bb-goal-section': goalSection,
            'data-bb-goal-target': primary.target,
          })}
        >
          {primary.label}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </Button>
      <Button size="lg" variant="outline" className="gap-2 px-8" asChild>
        <Link href={secondary.href}>{secondary.label}</Link>
      </Button>
    </div>
  );
}
