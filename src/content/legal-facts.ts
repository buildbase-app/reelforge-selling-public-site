import { companyAddressLine, siteConfig } from '@/config/site';
import { REMOTION_NOT_AFFILIATED } from '@/lib/remotion';

/**
 * The facts that several pages state, worded once (studio issue #702), so
 * the licence, refund, terms and privacy pages, the FAQ and the licence
 * guide can't drift apart. Each is Markdown and stands on its own as one
 * or more full sentences; pages put them in as they are.
 *
 * They follow the studio's licence texts (COMMERCIAL-LICENSE.md,
 * LICENSING.md and docs/public/install/licence.md) and the owner's
 * Milestone 1 decisions of 30 November 2026: the deployment is the licence
 * unit (D1), a key covers the major version bought with no expiry (D2),
 * a paid key outlives a deleted account (D7). Change a fact here, never on
 * one page, and change the studio texts with it.
 */

const { company, contact } = siteConfig;

/** The support address as a Markdown link, or the contact page while none is set. */
export const supportLink = contact.support
  ? `[${contact.support}](mailto:${contact.support})`
  : 'the [contact page](/contact)';

/** The one definition of the licence unit (studio issue #561). */
export const DEPLOYMENT_DEFINITION =
  'A deployment is one RenderWeld database and every server, machine or container that uses it.';

export const LEGAL_FACTS = {
  /** 1. What a licence covers: the unit (D1). */
  unit: `${DEPLOYMENT_DEFINITION} A second database (for example another region or a staging copy) is a second deployment. Each deployment activates with your licence key, and the Commercial tiers differ only by how many deployments their key allows.`,

  /** 2. The free Personal key. */
  personalKey:
    'The Personal licence key is free. Create a free account, claim the Personal licence on the [pricing page](/pricing), and your key appears straight away. The free key activates one deployment, for noncommercial use; the PolyForm licence itself does not limit how many noncommercial copies you run.',

  /** 3. Who sells RenderWeld, and where. */
  seller: `RenderWeld is sold by ${company.legalName}, ${companyAddressLine}.`,

  /** 4. The daily licence check: what is sent, to where, and what the server sees. */
  dailyCheck:
    'A deployment checks its licence key with our licence server, api.console.buildbase.app, when it activates and then once a day. The check sends only the licence key and a random instance id, created once and stored in your database. Like any web server, the licence server also sees the IP address the check comes from.',

  /** 5. Working offline. */
  offline:
    "If the licence server can't be reached, renders keep working for 14 days after the last successful check. After that, new renders and previews pause until a check succeeds. Your projects, past renders and downloads stay available.",

  /** 6. Moving to another server. */
  moving:
    'The activation belongs to the database, so moving the database moves it. For a new installation, free the old activation first (`renderweld licence deactivate`), then activate on the new server. If the old server is gone, free the activation from your order page, or email support with your order number.',

  /** 7. Sharing a key. */
  sharing:
    'Do not share, publish, sell or transfer a licence key, or use it on more deployments than it allows.',

  /** 8. Getting around the licence check. */
  bypass:
    'Do not disable, remove, bypass or circumvent the licence-key check, or point RenderWeld at another licence server, in the released images or in a modified or self-built copy.',

  /** 9. The liability cap on a paid licence. */
  liabilityCap:
    'To the extent the law allows, our total liability is limited to the greater of the amount you paid for the licence and 100 US dollars.',

  /** 10. Governing law and courts. */
  courts:
    'The laws of the State of Wyoming, United States, apply, without regard to their conflict-of-law rules, and disputes are resolved in the state or federal courts located in Wyoming. If you are a consumer, you also keep the protection of the mandatory laws of the country where you live, you may bring a claim in the courts where you live, and we will bring a claim against you only in the courts where you live.',

  /** 11. Updates and expiry (D2; studio issue #562). */
  updates:
    'Every release of the major version you bought (every 1.x release for RenderWeld 1), with no time limit. Your key does not expire, and the releases you have keep working. A new major version is a new purchase, discounted for existing buyers.',

  /** 12. How a key is delivered, with or without an account. */
  keyDelivery:
    'Your licence key is delivered as soon as the payment succeeds: it is shown on your order page and in your receipt email, whether or not you have an account.',

  /** 13. The platform the store and the licence check run on. */
  buildbase:
    'The store and the licence check run on BuildBase, the platform renderweld.com is built on.',

  /** 14. Where to get help. */
  support: `For help with a key, an order or a refund, write to ${supportLink} with your order number.`,
} as const;

export type LegalFact = keyof typeof LEGAL_FACTS;

/**
 * What deleting an account does to a paid key (decision D7), as the studio
 * Commercial License (section 8) says it. Used on /licence and /terms.
 */
export const ACCOUNT_DELETION =
  'Deleting your RenderWeld account does not end a licence you paid for. Your keys keep working where they are activated, but you can no longer see them or free an activation. Save your key and order number before you delete your account.';

/**
 * Who PolyForm's "Noncommercial Organizations" section covers, in its own
 * words (studio issue #707): their use is a permitted purpose whatever their
 * funding, not only when it is noncommercial.
 */
export const NONCOMMERCIAL_ORGANIZATIONS =
  'Use by any charitable organization, educational institution, public research organization, public safety or health organization, environmental protection organization, or government institution is use for a permitted purpose regardless of the source of funding or obligations resulting from the funding.';

/** What commercial use means, in the words the studio texts use. */
export const COMMERCIAL_USE =
  'Commercial use is any use by or for a business, or any use meant to earn money, directly or indirectly.';

/** The day we last read Remotion's licence page (studio issue #710). */
export const REMOTION_CHECKED_ON = '30 November 2026';

/**
 * Remotion's licence, as the studio texts put it, with Remotion's own terms
 * hedged by the date we last read them (studio issue #710). Re-read
 * remotion.dev/license and move the date when you change this.
 */
export const REMOTION_LICENCE = `Remotion is not covered by either RenderWeld licence. The official RenderWeld image does not include it: the Remotion engine is optional, and you need your own Remotion licence where Remotion's terms require one. When we last checked, on ${REMOTION_CHECKED_ON}, Remotion's licence page said it is free for individuals and companies of up to 3 people, and that larger companies need a Remotion company licence. Remotion's terms can change, so read them at [remotion.dev/license](https://www.remotion.dev/license). ${REMOTION_NOT_AFFILIATED}`;

/**
 * Moving to a higher tier (decision D6), as the studio Commercial License
 * (section 7) says it. Used on /licence and /refund (studio issue #711).
 */
export const TIER_UPGRADE =
  'To cover more deployments, buy the higher tier within 12 months of buying the lower tier and email us your order number. We refund the lower tier in full, and its licence key stops working.';

/**
 * The one refund rule (decision D3; studio issues #585 and #669), on /refund
 * and in the FAQ.
 */
export const REFUND_RULE =
  'You can get a full refund within **14 days** of your purchase, for any reason, with no questions asked.';

/**
 * When support answers and how fast (studio issue #885). Shown on /contact
 * and /help; the refund page's "reply within 3 working days" matches it.
 * OWNER: change the days or the time here, in one place.
 */
export const SUPPORT_HOURS =
  'We answer support email Monday to Friday, and you get a first reply within 3 working days.';

/**
 * The business trial rule (studio issues #706 and #769). The Personal
 * licence covers testing only with no commercial use planned, so a business
 * gets no free trial key; it tries a paid key under the 14-day refund.
 * OWNER: change the rule here, in one place.
 */
export const BUSINESS_TRIAL = `There is no free trial for businesses: the free Personal licence does not cover testing at or for a business. To try RenderWeld at work, buy the tier you need. ${REFUND_RULE}`;

/** Charges made in error, refunded whenever they are found. */
export const WRONG_CHARGE_RULE =
  'A charge you did not make, or a duplicate or wrong charge, is refunded in full at any time.';

/**
 * Currency and tax (studio issue #716). OWNER: confirm US dollars is the
 * only currency the store charges in.
 */
export const PRICES =
  'Prices are in US dollars and are shown on the [pricing page](/pricing) before you pay. Any sales tax or VAT is worked out at checkout from your billing country and shown before you pay. Payments are processed by Stripe.';
