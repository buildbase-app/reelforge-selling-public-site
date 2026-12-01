import { siteConfig } from '@/config/site';
import {
  ACCOUNT_DELETION,
  COMMERCIAL_USE,
  LEGAL_FACTS as F,
  NONCOMMERCIAL_ORGANIZATIONS,
  REFUND_RULE,
  REMOTION_LICENCE,
  TIER_UPGRADE,
} from '@/content/legal-facts';
import { LEGAL_VERSIONS } from '@/content/legal-versions';
import type { LegalPageContent } from '../page-loader';

const { company, contact } = siteConfig;

/**
 * The licence page body, one entry per section (joined below), so a note
 * for the owner or the lawyer can sit next to the section it is about.
 */
const SECTIONS = [
  `RenderWeld is **source-available**: anyone can read its code on [GitHub](https://github.com/buildbase-app/reelforge-studio). It is developed, maintained and licensed by **${company.legalName}**. What you may do with it depends on how you use it. This page summarises the two licences. The full texts are on this site, and they are what apply: the [Personal licence](/licence/personal) and the [Commercial licence](/licence/commercial). Nothing here is legal advice.

| You want to…                                                                                            | You need                                                                                 |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Read the code, learn from it, or run it for yourself as a hobby, or for study, research or testing with no commercial use planned      | The free **Personal** licence (a Personal licence key, claimed with a free RenderWeld account) |
| Make videos for anything that earns money: a monetised channel, client work, ads, a business, an agency | A paid **Commercial** licence                                                            |
| Use it at a charity, school or university, public research body, public safety or health body, environmental protection body or government institution, however it is funded | The free **Personal** licence (PolyForm's "Noncommercial Organizations" section) |
| Resell, rebrand, redistribute, or offer RenderWeld (or a modified copy) as a product or hosted service   | Not permitted under either licence                                                       |
| Use the name "RenderWeld" or its logo for a fork or product                                              | Not permitted: forks must be renamed                                                     |

Every released RenderWeld Docker image activates with a RenderWeld licence key: a free Personal key or a paid Commercial key. ${F.dailyCheck}`,
  `## Personal licence: PolyForm Noncommercial 1.0.0

The Personal licence is the **PolyForm Noncommercial License 1.0.0**, unmodified. Read the [full text](/licence/personal) on this site, or the [canonical text](${siteConfig.polyformNoncommercial}) at polyformproject.org.

In short:

- You may use, change and share RenderWeld for any **noncommercial** purpose: personal use, hobby projects, study, research and testing with no commercial use planned.
- Some organisations are covered however they are funded. PolyForm's "Noncommercial Organizations" section says: "${NONCOMMERCIAL_ORGANIZATIONS}"
- Anyone you share it with must get the licence terms and the \`Required Notice:\` lines listed with the [full text](/licence/personal).
- It includes a patent licence and comes with no warranty. If you break its terms, you have **32 days, the first time**, to put it right (see [Fixing a breach](#fixing-a-breach)).
- ${F.personalKey}`,
  `## Commercial licence

> **Draft – pending review.** The RenderWeld Commercial License is a plain-language draft that a lawyer must review before launch. Read the [full text](/licence/commercial).

Between **${company.legalName}** and the person or organisation that buys a Commercial licence. In short:

1. **Grant.** While your licence is valid, and on condition that you keep to its rules on licence keys and on what is not permitted, a non-exclusive, non-transferable licence to install, run and modify RenderWeld for your own commercial purposes, on up to the number of deployments your licence key allows. Your employees and contractors may use it on your behalf. ${F.unit}
2. **Licence key.** ${F.bypass} A copy changed to get around the check is not licensed. ${F.sharing} Commercial use without a valid Commercial key for each deployment is unlicensed, even if the check is removed or turned off. If you run more deployments than you bought, you buy the missing licences at our list price within 30 days of our written notice.
3. **Not permitted.** Selling, reselling, sublicensing, renting, lending or redistributing RenderWeld or a modified copy, in source or binary form; offering it, or a product that substantially provides its functionality, to others as a hosted, managed or embedded service; using it to build a competing product; removing copyright, licence or trademark notices.
4. **Your content.** The videos and projects you make are yours.
5. **Modifications.** You may modify RenderWeld for your own use; modifications stay under the same limits.
6. **Updates.** ${F.updates}
7. **Third-party software** keeps its own licences. Remotion is not covered (see [Third-party software](#third-party-software)).
8. **Termination.** If you breach the licence and do not fix it within **30 days** of our written notice, it ends and you must stop using RenderWeld commercially (see [Fixing a breach](#fixing-a-breach)). Refunds follow the [refund policy](/refund).
9. **No warranty; liability.** Provided as is, without warranty of any kind. We are not liable for indirect or consequential loss. ${F.liabilityCap} This does not limit liability the law does not let us limit, or the rights you have by law as a consumer.
10. **Governing law.** ${F.courts}
11. **Confirmation.** Once a year, on 30 days' written notice, we may ask you to confirm in writing how many deployments you run.
12. **Your account and upgrades.** See [How long it lasts](#how-long-it-lasts) and [Upgrading](#upgrading) below.

Commercial licences are sold on the [pricing page](/pricing), one-time, in tiers that differ by how many deployments the key allows. Every tier runs the same code. ${REFUND_RULE} See the [refund policy](/refund).`,
  // OWNER: say what moving up a tier costs after the 12 months, if anything
  // other than the full price of the higher tier.
  `## Upgrading

- **From Personal to Commercial.** Buy a Commercial licence on the [pricing page](/pricing) and activate its key on your deployment, as you would any new key. The Personal key is free, so there is nothing to refund. Your projects and renders stay where they are.
- **To a higher Commercial tier.** ${TIER_UPGRADE}
- **To a new major version.** A new major version is a new purchase, discounted for existing buyers.`,
  `## Fixing a breach

The two licences give different times to put a breach right:

- **Commercial: 30 days.** If you breach the Commercial licence, it ends unless you fix the breach within 30 days of our written notice. A deliberate breach of the licence-key rules, such as getting around the check or sharing a key, is different: we may end the licence and deactivate the key at once on written notice.
- **Personal: 32 days, the first time.** The first time you are told in writing that you broke the Personal licence, it continues if you come into full compliance, and take practical steps to correct past violations, within 32 days. After that first time, a violation ends it at once.`,
  `## How long it lasts

- **Commercial licence.** You pay once, and there is no end date: your key does not expire, and it keeps working on every release of the major version you bought. The licence ends only if the purchase is refunded, or if you breach it and don't fix the breach in time (see Fixing a breach above).
- **Personal licence.** It has no end date either. It ends only if you break its terms and don't come into full compliance in time (see Fixing a breach above).
- **Your account.** ${ACCOUNT_DELETION}`,
  `## Moving to another server

${F.moving}`,
  `## Offline

${F.offline} Setting the system clock back does not extend the 14 days.`,
  // LAWYER: say whether a Commercial licence passes to the buyer of a
  // business that holds it (a sale, merger or reorganisation).
  `## Transfer

- **Commercial licence.** It is non-transferable. ${F.sharing}
- **Personal licence.** PolyForm does not let you sublicense or transfer your licence. You may share copies for noncommercial use. Each person who gets a copy must accept the licence themselves.`,
  // LAWYER: confirm each example below, one by one (studio issue #709).
  `## What counts as commercial use

${COMMERCIAL_USE} The examples below show where the line falls. If your case isn't listed, [ask us](/contact) before you rely on the free licence.

| Example | Licence you need |
| --- | --- |
| A personal channel that earns no money and is not meant to | Personal (free) |
| Videos for your own study, a class or a school project | Personal (free) |
| A charity's own fundraising or awareness videos, made by the charity | Personal (free), under "Noncommercial Organizations" |
| A channel that earns money from ads, sponsors, affiliate links or paid memberships | Commercial |
| Sample videos for your portfolio as a freelancer or agency | Commercial |
| Paid client work, including for a charity | Commercial |
| Marketing videos for a business, including your own | Commercial |
| Any use inside a company | Commercial |
| Making videos as part of a paid product or service | Commercial |`,
  // #706: the business trial rule goes here once the owner decides it.
  `## Trademark

"RenderWeld" and the RenderWeld logo are trademarks of ${company.legalName} and are not licensed under either licence. You may say, truthfully, that your work uses or is based on RenderWeld. You may not use the name or logo for a fork, product, service or domain, and **forks must be renamed** and remove the logo. See the [trademark policy](https://github.com/buildbase-app/reelforge-studio/blob/main/TRADEMARK.md).`,
  `## Third-party software

RenderWeld's third-party components keep their own licences (listed in the repository's \`LICENSES/\` folder), and complying with them is your responsibility.

- **Remotion.** ${REMOTION_LICENCE}
- **Other engines and tools.** RenderWeld also includes Motion Canvas, HTML and HyperFrames engines, each under its own licence.
- **AI providers.** Any AI service you connect is optional, uses your own account and key, and is governed by that provider's terms.`,
  `## Contact

${F.seller} Commercial, partner or licensing questions: [${contact.legal}](mailto:${contact.legal}), or see the [contact page](/contact). ${F.support} The full licensing overview is [LICENSING.md](https://github.com/buildbase-app/reelforge-studio/blob/main/LICENSING.md).`,
];

/**
 * The licence page, English. The body is Markdown, rendered on the server.
 *
 * The Commercial License says it takes effect on the date shown on this
 * page. OWNER: set `effectiveDate` (YYYY-MM-DD) when it is published.
 */
const page: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Legal',
  heroTitle: 'RenderWeld licences',
  heroDescription:
    'RenderWeld is source-available under two licences, a free Personal licence for noncommercial use and a paid Commercial licence. A summary; the full texts are linked. Draft, pending review.',
  seoTitle: 'Licences',
  seoDescription:
    'RenderWeld is source-available. Free for noncommercial use under the PolyForm Noncommercial License 1.0.0; any commercial use needs the RenderWeld Commercial License. Summary, draft pending review.',
  lastUpdated: LEGAL_VERSIONS.licence,
  pendingReview: true,
  body: `${SECTIONS.join('\n\n')}\n`,
};

export default page;
