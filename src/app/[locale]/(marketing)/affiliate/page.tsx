import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { FaqSection } from '@/components/help/faq-section';
import { BreadcrumbJsonLd, FAQJsonLd } from '@/components/seo/json-ld';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/config';
import {
  AFFILIATE as A,
  AFFILIATE_JOIN_PATH,
  AFFILIATE_TERMS_PATH,
  PAYOUT_METHODS_TEXT,
} from '@/content/affiliate-facts';
import { affiliateFaq, referralValues } from '@/lib/store/affiliate-page';
import { AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';
import { getStoreItems } from '@/lib/store/items';
import { buildMarketingMetadata } from '@/lib/seo/marketing-metadata';

interface AffiliatePageProps {
  params: Promise<{ locale: string }>;
}

/** Rebuilt with the store's items, like /pricing. */
export const revalidate = 3600;

const TITLE = `Earn ${A.ratePercent}% on every RenderWeld licence you refer`;

export async function generateMetadata({
  params,
}: AffiliatePageProps): Promise<Metadata> {
  const { locale } = await params;
  return buildMarketingMetadata({
    path: '/affiliate',
    locale: locale as Locale,
    title: 'Affiliate program',
    description: `Share RenderWeld and earn ${A.ratePercent}% of every Commercial licence bought through your link. ${A.windowDays}-day referral window, monthly payouts by ${PAYOUT_METHODS_TEXT}.`,
  });
}

/**
 * The affiliate program's public page (issue #185): what a referral earns,
 * worked out from the store's real prices, how the link works, how payouts
 * work, and the FAQ. Joining happens at /dashboard/affiliate after sign-in.
 * Off (404) until an affiliate program is set, so production shows nothing
 * before the program exists. English only.
 */
export default async function AffiliatePage({ params }: AffiliatePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!AFFILIATE_PROGRAM_ID) notFound();

  const store = await getStoreItems();
  const values = referralValues(store.items);
  const faq = affiliateFaq();

  return (
    <div className="flex-1 px-4 py-16 md:px-6 md:py-24">
      <BreadcrumbJsonLd
        items={[{ name: 'Affiliate program', url: '/affiliate' }]}
      />
      <FAQJsonLd
        items={faq.map((item) => ({
          question: item.question,
          answer: item.text,
        }))}
      />
      <div className="mx-auto max-w-5xl">
        <header className="max-w-3xl">
          <p className="text-muted-foreground text-sm font-medium">
            Affiliate program
          </p>
          <h1 className="mt-2 text-4xl font-medium tracking-tight text-balance md:text-5xl">
            {TITLE}
          </h1>
          <p className="text-muted-foreground max-w-measure mt-4 text-lg">
            Write about RenderWeld, show what you render with it, or recommend
            it to your team. When someone buys a Commercial licence through your
            link within {A.windowDays} days, you get {A.ratePercent}% of what
            they paid.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href={AFFILIATE_JOIN_PATH}>Join the program</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href={AFFILIATE_TERMS_PATH}>Read the terms</Link>
            </Button>
          </div>
        </header>

        {values.length > 0 && (
          <section
            aria-labelledby="affiliate-values"
            className="mt-20"
            data-affiliate-values
          >
            <h2
              id="affiliate-values"
              className="text-2xl font-medium tracking-tight"
            >
              What one referral earns
            </h2>
            <p className="text-muted-foreground mt-2">
              From today&apos;s prices on the{' '}
              <Link href="/pricing" className="underline underline-offset-2">
                pricing page
              </Link>
              . Each licence is a one-time purchase, so each sale pays once.
            </p>
            <div className="mt-6 overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-muted-foreground text-left">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Licence
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Buyer pays
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      You earn
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {values.map((v) => (
                    <tr key={v.name}>
                      <th
                        scope="row"
                        className="px-4 py-3 text-left font-medium"
                      >
                        {v.name}
                      </th>
                      <td className="text-muted-foreground px-4 py-3 text-right tabular-nums">
                        {v.price}
                      </td>
                      <td className="text-primary px-4 py-3 text-right text-base font-medium tabular-nums">
                        {v.commission}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section aria-labelledby="affiliate-how" className="mt-20">
          <h2
            id="affiliate-how"
            className="text-2xl font-medium tracking-tight"
          >
            How it works
          </h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Join from your account',
                body: 'Sign in, pick your code and accept the terms. Your link and earnings live in your dashboard.',
              },
              {
                title: 'Share your link',
                body: `Add ?${A.param}=YOURCODE to any renderweld.com page: a gallery reel, the docs, pricing. Last click wins.`,
              },
              {
                title: 'Get paid monthly',
                body: `After a ${A.holdDays}-day hold for refunds, commissions are paid by ${PAYOUT_METHODS_TEXT} once you reach US$${A.minPayoutUsd}.`,
              },
            ].map((step, i) => (
              <li key={step.title} className="rounded-xl border p-6">
                <span
                  aria-hidden
                  className="text-muted-foreground font-mono text-sm tabular-nums"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 font-medium">{step.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <aside className="bg-muted/40 mt-10 rounded-xl border p-6 text-sm leading-relaxed">
          <p className="font-medium">Set up your payout account first</p>
          <p className="text-muted-foreground mt-1">
            Payouts are in US dollars. Your PayPal account, or the bank account
            you give for Wise, must accept international payments, and its name
            must match your RenderWeld account.
          </p>
        </aside>

        <section
          id="faq"
          aria-labelledby="affiliate-faq"
          className="mt-20 max-w-3xl scroll-mt-20"
        >
          <h2
            id="affiliate-faq"
            className="text-2xl font-medium tracking-tight"
          >
            Questions
          </h2>
          <FaqSection items={faq} />
        </section>

        <section className="mt-20 border-t pt-12">
          <h2 className="text-2xl font-medium tracking-tight">
            Start with your next post
          </h2>
          <p className="text-muted-foreground mt-2">
            Free to join. No audience minimum.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={AFFILIATE_JOIN_PATH}>Join the program</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={AFFILIATE_TERMS_PATH}>Read the terms</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
