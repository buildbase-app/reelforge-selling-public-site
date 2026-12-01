import { companyAddressLine, siteConfig } from '@/config/site';
import {
  ACCOUNT_DELETION,
  LEGAL_FACTS as F,
  PRICES,
  supportLink,
} from '@/content/legal-facts';
import { LEGAL_VERSIONS } from '@/content/legal-versions';
import type { LegalPageContent } from '../page-loader';

const { company, contact } = siteConfig;

/**
 * The terms page, English. The body is Markdown, rendered on the server.
 *
 * OWNER: set `effectiveDate` (YYYY-MM-DD) when the reviewed terms are
 * published; until then the page says it is not yet in effect.
 *
 * LAWYER: section 4 points to /security for testing permission, but that
 * page only says how to report a vulnerability; it grants no testing
 * permission (no safe-harbour wording) yet (studio issue #717).
 *
 * LAWYER: section 10 caps liability for a paid licence at the price paid
 * (the Commercial License's cap) and keeps the 12-month / 100 US dollar cap
 * for other claims; confirm the two caps.
 */
const page: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Legal',
  heroTitle: 'Terms of service',
  heroDescription:
    'The terms for using this website, your account and the store. Draft, pending review.',
  lastUpdated: LEGAL_VERSIONS.terms,
  pendingReview: true,
  body: `These terms are an agreement between you and **${company.legalName}** ("we", "us"), ${companyAddressLine}, which develops, maintains and sells RenderWeld. They cover this website, your account on it, and buying from the store. By creating an account, claiming a licence key or buying, you agree to them. If you use RenderWeld for an organisation, you agree for that organisation and confirm you may do so.

What you may do with the RenderWeld software itself is set by its [licences](/licence), not by these terms. Paid purchases are also covered by the [refund policy](/refund), and personal data by the [privacy policy](/privacy).

## 1. Your account

- Give accurate details and keep them up to date.
- Keep your sign-in secure. You are responsible for what happens under your account; tell us at once at ${supportLink} if you think someone else has used it.
- One person per account. You must be at least 16, and old enough to enter a contract where you live.
- You can delete your account at any time by emailing [${contact.privacy}](mailto:${contact.privacy}). ${ACCOUNT_DELETION}
- If you no longer have an account (for example because you deleted it), your licence and key stay valid; your key is in your receipt email, and you reach us with your order number.

## 2. Licence keys and the software

- RenderWeld is **source-available**: anyone may read its code, and the [licences](/licence) say who may run it and how. The free Personal licence is for noncommercial use only; any commercial use needs a paid Commercial licence.
- Licence keys are issued to the buyer named on the order, whether or not they have an account. ${F.sharing} Do not use a free Personal key for commercial work.
- Commercial use always needs a valid Commercial licence key for each deployment. If you have a Commercial licence, do not disable, remove, bypass or circumvent the licence-key check (section 2 of the [Commercial License](/licence/commercial)). A Personal key, a development build or a build with the check turned off never permits commercial use.
- RenderWeld runs on your own machine or server. You are responsible for that machine, for backups, and for any third-party services you connect to it (AI providers, storage, voice services), which are governed by their own terms.

## 3. Buying

- ${PRICES}
- Each payment gets a receipt by email. If you enter billing details at checkout (a company name, billing address or VAT ID), we issue an invoice with them.
- A Commercial licence is a one-time purchase for the tier you choose. ${F.keyDelivery}
- Refunds follow the [refund policy](/refund). Nothing in these terms limits the rights you have as a consumer where you live.
- We may change prices for future purchases; a change never affects a licence you already bought.

## 4. Acceptable use

When you use this website, your account and our services, do not:

- break the law, or infringe anyone's intellectual property, privacy or other rights;
- try to get into accounts, data or systems that are not yours, or probe, scan or test our systems for weaknesses except as our [security page](/security) allows;
- overload, disrupt or attack the site, or scrape it in ways that ignore its robots rules or rate limits;
- abuse free offers, for example by creating many accounts to claim many free keys;
- send spam, phishing or malware through anything we run, or impersonate anyone;
- resell, sublicense or offer access to our services, or present yourself as us.

The videos you make with RenderWeld are your responsibility: do not use it to make content that is illegal, that infringes others' rights, or that deceives people in harmful ways (for example impersonating a real person without consent).

We may suspend or close an account that breaks these rules, after a warning where that is reasonable.

## 5. Your content

The videos, projects, prompts and files you make with RenderWeld are yours; we claim no rights in them, and they stay on your own machine. If you send us feedback or ideas, we may use them to improve RenderWeld without owing you anything.

## 6. Our intellectual property

RenderWeld's code, documentation and this website are owned by ${company.legalName} and are licensed to you only as the [licences](/licence) and these terms say. "RenderWeld" and its logo are trademarks of ${company.legalName}; you may say, truthfully, that your work uses RenderWeld, but you may not use the name or logo for a fork, product, service or domain.

## 7. Third-party services and software

${F.buildbase} BuildBase handles accounts, orders, licence keys and content, Stripe handles payments, and Cloudflare hosts the site. RenderWeld includes third-party components under their own licences. Remotion is not included in the official image and is not covered by either RenderWeld licence; the [licences page](/licence#third-party-software) explains this. We are not responsible for services we do not run.

## 8. Availability and changes

We work to keep the site and the licence-key service available but do not promise they will be uninterrupted or error-free; maintenance and outages happen. We may change or stop features of the website.

## 9. Disclaimers

Except as the law requires and as your licence says, the website, the services and RenderWeld are provided **as is** and **as available**, without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose and non-infringement. If you are a consumer, this does not affect the rights you have by law, for example that what you buy matches its description and is of satisfactory quality.

## 10. Limitation of liability

To the extent the law allows, ${company.legalName} is not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, revenue, data or goodwill. For a paid RenderWeld licence: ${F.liabilityCap} For any other claim about the website or the services, our total liability is limited to the greater of what you paid us in the 12 months before the claim and 100 US dollars. These limits do not apply to liability the law does not allow us to limit, such as for fraud, for intentional or grossly negligent conduct, or for death or personal injury caused by negligence. If you are a consumer, they also do not limit our liability under the law where you live for damage that faulty software causes to your device or other digital content.

## 11. Ending this agreement

You can stop using the site and delete your account at any time; a licence you paid for keeps working, as section 1 says. We may suspend or end your account if you seriously or repeatedly break these terms, or if the law requires it. What you already paid for is handled under the [refund policy](/refund) and your [licence](/licence). Sections that by their nature should survive (such as 5, 6, 9, 10, 12 and 14) continue after the agreement ends.

## 12. Governing law and disputes

${F.courts} As a consumer you may also bring a claim in the courts where you live.

## 13. Changes to these terms

When we change these terms we update the date at the top. If a change is significant, we tell account holders by email or on the site before it takes effect. A change never alters the terms of a purchase you already made or of the licence you bought. If you keep using the site after a change takes effect, the new terms apply to your use from then on; if you do not agree, you can stop using the site and delete your account.

## 14. General

If these terms and a licence say different things about the RenderWeld software, the licence applies; if they say different things about a refund, the refund policy applies. If a court finds part of these terms unenforceable, the rest still applies. If we don't enforce a term straight away, we can still enforce it later. We may transfer this agreement to a business that takes over RenderWeld; your rights under it stay the same. The UN Convention on Contracts for the International Sale of Goods does not apply.

## 15. Contact

Questions about these terms or the licences: [${contact.legal}](mailto:${contact.legal}). ${F.support} ${F.seller}
`,
};

export default page;
