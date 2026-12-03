import type { PublicItemView } from '@buildbase/sdk';
import type { RenderedFaq } from '@/lib/platform/faqs';
import {
  AFFILIATE as A,
  PAYOUT_METHODS_TEXT,
  commissionFor,
} from '@/content/affiliate-facts';

export interface ReferralValue {
  name: string;
  price: string;
  commission: string;
}

function money(minor: number, currency: string): string {
  const fmt = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency.toUpperCase(),
  });
  const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  return fmt.format(minor / 10 ** digits);
}

/**
 * What one sale of each paid licence earns at today's prices (issue #185):
 * the first live fixed price of every variant; free and pay-what-you-want
 * prices are left out, since they earn nothing or nothing fixed.
 */
export function referralValues(items: PublicItemView[]): ReferralValue[] {
  const values: ReferralValue[] = [];
  for (const item of items) {
    for (const variant of item.variants) {
      const price = variant.prices.find((p) => !p.retired);
      const amount = price?.mode === 'fixed' ? price.amount : undefined;
      if (!price || typeof amount !== 'number' || !(amount > 0)) continue;
      values.push({
        name: variant.label ? `${item.title}: ${variant.label}` : item.title,
        price: money(amount, price.currency),
        commission: money(commissionFor(amount), price.currency),
      });
    }
  }
  return values;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const QUESTIONS: [string, string][] = [
  [
    'How much do I earn?',
    `${A.ratePercent}% of what the buyer pays for a Commercial licence, after any discount and before tax. A licence is a one-time purchase, so each sale pays once.`,
  ],
  [
    'How long does my link count?',
    `${A.windowDays} days from the click, in the same browser. If the buyer clicks another affiliate's link later, the newer link gets the sale.`,
  ],
  [
    'When and how am I paid?',
    `Monthly, by ${PAYOUT_METHODS_TEXT}, in US dollars, once your approved balance reaches US$${A.minPayoutUsd}. Each commission is held ${A.holdDays} days first so refunds can be taken out.`,
  ],
  [
    'Does the free Personal licence count?',
    'No. Only paid licences earn a commission.',
  ],
  [
    'What if the buyer blocks cookies?',
    'The referral is kept in the browser. If the visitor blocks site storage, clears it, or declines marketing storage in the cookie banner before buying, the sale cannot be credited.',
  ],
  [
    'Can I buy through my own link?',
    'No. Purchases by you, your own accounts or your household earn nothing.',
  ],
  [
    'Can I run ads on the RenderWeld name?',
    'No. Bidding on "RenderWeld" or close variants in paid ads ends your participation and forfeits those commissions.',
  ],
  [
    'Who handles tax?',
    'You do. You are paid as an independent contractor and report the income where you live.',
  ],
];

/** The page's FAQ, as plain text and escaped HTML for `FaqSection`. */
export function affiliateFaq(): RenderedFaq[] {
  return QUESTIONS.map(([question, text], i) => ({
    id: `affiliate-faq-${i + 1}`,
    question,
    text,
    html: `<p>${escapeHtml(text)}</p>`,
  }));
}
