import { companyAddressLine, siteConfig } from '@/config/site';
import { LEGAL_FACTS as F, supportLink } from '@/content/legal-facts';
import { AFFILIATE as A, PAYOUT_METHODS_TEXT } from '@/content/affiliate-facts';
import type { LegalPageContent } from '../page-loader';

const { company } = siteConfig;

/**
 * The affiliate program terms, English (issue #185). The numbers come from
 * `AFFILIATE`, which must match the program in the BuildBase console.
 *
 * OWNER: the site's legal pages carry no draft note (legal-dates test), so
 * this page is live once the program is; approve its text before setting
 * the program id in production.
 *
 * LAWYER: check the self-referral and household exclusions, the tax wording
 * and the liability cap.
 */
const page: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Legal',
  heroTitle: 'Affiliate program terms',
  heroDescription:
    'The terms for earning a commission on RenderWeld licences you refer.',
  seoTitle: 'Affiliate program terms',
  seoDescription: `How RenderWeld's affiliate program works: ${A.ratePercent}% commission, a ${A.windowDays}-day referral window, payouts by ${PAYOUT_METHODS_TEXT}, and the rules for promoting RenderWeld.`,
  lastUpdated: '2026-12-03',
  body: `These terms are an agreement between you, the affiliate, and **${company.legalName}** ("we", "us"), ${companyAddressLine}, which sells RenderWeld. They apply once you join the affiliate program from your account, alongside the site's [terms of service](/terms).

## 1. Who can join

- You must be at least 18, have a RenderWeld account, and give accurate contact and payout details.
- You need a payout account that can receive international payments in US dollars: a PayPal account, or a bank account Wise can pay. The name on it must match the name on your RenderWeld account.
- We may decline or approve an application at our discretion.

## 2. What you earn

- You earn **${A.ratePercent}% of what the buyer pays** for a paid RenderWeld licence bought through your link, after any discount and before tax.
- RenderWeld licences are one-time purchases, so each sale earns one commission. The free Personal licence earns nothing.

## 3. How referrals are counted

- Your link is any page of renderweld.com with \`?${A.param}=YOURCODE\` added. A click is kept in the visitor's browser for **${A.windowDays} days**.
- If the visitor clicks another affiliate's link before buying, the newer link gets the credit (last click wins).
- A sale counts only when it is made on renderweld.com, in the same browser, within the window. If the visitor blocks or clears site storage, or declines marketing storage in the cookie banner, the referral can't be kept and the sale can't be credited.

## 4. Holding period, refunds and chargebacks

- A commission is held for **${A.holdDays} days** after the payment, which covers the 14-day [refund window](/refund) and early chargebacks.
- A refund or chargeback during the hold cancels the commission. One after the commission was paid is taken back from your next payouts.

## 5. Sales that earn nothing

- Purchases by you, your own accounts, or people in your household.
- Purchases by ${company.legalName}, its staff or contractors.
- Free licences, and purchases with no referral from your link at checkout, or after the window ended.
- Sales from promotion this agreement forbids (section 7).

## 6. Payouts

- Approved commissions are paid **monthly** by ${PAYOUT_METHODS_TEXT}, in US dollars, once your balance reaches **US$${A.minPayoutUsd}**. A smaller balance carries over to the next month.
- You choose the payout method and enter its details in your [affiliate dashboard](/dashboard/affiliate). A change to them is confirmed by email before payouts use it.
- Fees and currency conversion charged by your PayPal account or bank are yours. A payout returned because of wrong details is sent again in the next cycle once you fix them.

## 7. How you may promote RenderWeld

You may write, record and share honest content about RenderWeld with your link. You must not:

- bid on "RenderWeld" or close variants in paid search or social ads;
- register domains, accounts or handles that use the RenderWeld name, or present yourself as us;
- post your link on coupon, cashback or deal sites, or use spam, cookie stuffing, hidden frames, forced clicks or browser extensions that insert links;
- make false or misleading claims about RenderWeld's features, licences, pricing or performance;
- hide that you earn a commission. Disclose it wherever the law or the platform requires, including under the US FTC's endorsement guides.

## 8. Our name and materials

You may use the RenderWeld name, logo and screenshots only to promote RenderWeld, without changing them, and as the [trademark policy](https://github.com/buildbase-app/reelforge-selling-public-site/blob/main/TRADEMARK.md) allows. They stay ours.

## 9. Taxes

You are an independent contractor, not our employee, agent or partner. You are responsible for the taxes on what you earn and for reporting them where you live. We may ask for tax details before paying you where the law requires it.

## 10. Ending this agreement

- You can leave the program at any time from your dashboard or by writing to ${supportLink}.
- We may pause or end your participation at once for a breach of these terms, fraud, or conduct that harms RenderWeld's reputation. Commissions from forbidden promotion are forfeited.
- When the agreement ends for any other reason, approved commissions above the minimum are paid in the next cycle.

## 11. Changes to the program

We may change the rate, window, holding period, minimum or payout methods with 30 days' notice by email or on this page. A change applies only to sales made after it takes effect.

## 12. Liability

To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability under these terms is limited to the commissions we owe you and have not paid.

## 13. Governing law

${F.courts}

## 14. Contact

Questions about the program, a commission or a payout: ${supportLink}.`,
};

export default page;
