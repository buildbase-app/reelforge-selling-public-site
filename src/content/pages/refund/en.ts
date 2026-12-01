import { companyAddressLine, siteConfig } from '@/config/site';
import {
  LEGAL_FACTS as F,
  REFUND_RULE,
  supportLink,
  TIER_UPGRADE,
  WRONG_CHARGE_RULE,
} from '@/content/legal-facts';
import { LEGAL_VERSIONS } from '@/content/legal-versions';
import type { LegalPageContent } from '../page-loader';

/**
 * The refund page, English. The body is Markdown, rendered on the server.
 *
 * There is no "I lose my right to cancel" box at checkout (owner decision
 * D1): the 14-day refund gives EU and UK consumers everything the right to
 * withdraw does. The box is set in the BuildBase checkout, not in this
 * repository (studio issue #586), and must stay off while this text stands.
 */
const page: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Legal',
  heroTitle: 'Refund policy',
  heroDescription:
    'When you can get your money back for a RenderWeld Commercial licence. Draft, pending review.',
  seoTitle: 'Refund policy',
  seoDescription:
    'The refund policy for RenderWeld, the self-hosted video renderer. Draft pending review.',
  lastUpdated: LEGAL_VERSIONS.refund,
  pendingReview: true,
  body: `This policy applies to paid purchases from this store, such as a RenderWeld Commercial licence. ${F.seller} It sits alongside the [terms of service](/terms).

## Free Personal licence keys

The Personal licence key is free: nothing is paid, so there is nothing to refund. You can stop using it at any time. If you need RenderWeld for commercial use, buy a Commercial licence on the [pricing page](/pricing).

## When you can get a refund

${REFUND_RULE}

A change of mind is a reason too. The 14 days are the time to ask: send your request within 14 days of the purchase date on your receipt, and we refund it even if we reply after the 14 days have passed.

You don't need to show that anything is wrong, and we won't ask you to try a fix first. What RenderWeld needs to run is in the [install docs](/docs/install/docker), so you can check before you buy, but it is not a condition of a refund.

${WRONG_CHARGE_RULE}

This is our only refund policy: no other condition applies to it, and nothing else is sold here that it does not cover. It does not limit the rights you have by law, for example if RenderWeld is faulty or not as described.

## Upgrading to a higher tier

${TIER_UPGRADE} See the [licences](/licence#upgrading).

## How to ask

${F.support} Your order number is on your order page and in your receipt email. You don't need to give a reason. We reply within 3 working days and issue the refund within 14 days of your request at the latest.

## What you get back

The full amount you paid, including any sales tax or VAT, goes back to the payment method you used, in the currency you paid in. If your bank converted the payment from another currency, the amount that reaches you can differ a little because of exchange rates or your bank's fees, which we don't control. How long it takes to appear depends on your bank.

## What happens to your key

When we issue the refund, that purchase's licence ends and its licence keys stop working: you must stop using RenderWeld commercially (see the [licences](/licence)). A deployment that is online stops at its next daily check. A refunded key stops working within about two weeks, because a deployment that is offline checks its key again only when it next connects, and renders for at most 14 days after its last check. Noncommercial use stays possible under the free Personal licence.

## Chargebacks

Please email us before you dispute a charge with your bank: we can usually fix it faster. While a dispute is open, the licence keys of that order are suspended. If the dispute ends in your favour, it counts as a refund: the licence ends and its keys stop working. If it ends in ours, the keys work again.

## EU and UK consumers: your right to withdraw

If you are a consumer in the EU or the UK, the law gives you the right to withdraw from (cancel) a purchase within 14 days of the day you made it, without giving a reason. Our refund above gives you the same, and using it is the same step. To withdraw, send us a clear statement that you want to, before the 14 days end. ${F.support} You may use the form below, but you don't have to. We refund everything you paid, including any tax, within 14 days of receiving your statement, to the payment method you used, at no cost to you. When you withdraw, the licence ends and its keys stop working.

**Model withdrawal form** (fill it in and send it only if you want to withdraw)

To: ${siteConfig.company.legalName}, ${companyAddressLine}, ${supportLink}

I give notice that I withdraw from my contract for the supply of the following digital content: RenderWeld Commercial licence, order number ____.

Ordered on: ____. Name: ____. Address: ____. Date: ____.

## Your legal rights

This policy does not limit any rights you have by law, for example as a consumer in your country.
`,
};

export default page;
