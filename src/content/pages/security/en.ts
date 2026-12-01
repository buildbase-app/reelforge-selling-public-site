import { LEGAL_FACTS as F } from '@/content/legal-facts';
import type { LegalPageContent } from '../page-loader';

/** The security page, English. The body is Markdown, rendered on the server. */
const page: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Trust',
  heroTitle: 'Security',
  heroDescription:
    'How RenderWeld keeps your work on your own machine, how this store protects your account and payments, and how to report a vulnerability.',
  seoTitle: 'Security',
  seoDescription:
    'How RenderWeld and its store handle security: self-hosted rendering, a minimal licence check, protected accounts and payments, and private vulnerability reporting with a good-faith research promise.',
  lastUpdated: '2026-12-02',
  body: `## Your work stays on your machine

RenderWeld is self-hosted. Rendering happens on your own computer or server, and your videos, prompts, projects and the API keys of any AI provider you connect never reach us.

The one thing an install sends us is its licence-key check, so a key runs on no more deployments than it allows. ${F.dailyCheck} You choose where to install RenderWeld and who can reach it, so keep it behind your own firewall or sign-in. RenderWeld's [Docker guide](/docs/install/docker) lists the safe defaults and how to put an install behind HTTPS.

## Your account and payments on this store

- **Encrypted everywhere.** Every page is served over HTTPS, and browsers are told to use only HTTPS for this domain (HSTS).
- **Locked-down pages.** A strict Content Security Policy limits which scripts and sources a page may load, and no other site may embed our pages in a frame.
- **Sign-in by BuildBase.** Accounts and sign-in are run by BuildBase; this site keeps your session in a cookie that page scripts cannot read.
- **Cards by Stripe.** Card details go straight to Stripe. We never see or store your full card number.
- **Only what we need.** The [privacy policy](/privacy) lists what we collect and why.

## Reporting a vulnerability

Please report security problems privately, never in a public issue or discussion.

Report it privately by email to [security@renderweld.com](mailto:security@renderweld.com). We don't publish an encryption key, so the mailbox is the only route; keep secrets, licence keys and personal data out of the report.

Include what is affected, its impact, and how to reproduce it. We aim to acknowledge a report within three working days, agree a fix and disclosure timeline with you, and credit you if you wish. The same route is in this site's [security.txt](/security.txt).

### Scope

In scope: this store (renderweld.com, its sign-in, checkout hand-off, order and account pages) and the RenderWeld server and Docker image, including its API, agent connection, sign-in, rendering sandboxes and licence check.

Out of scope: findings that need a compromised machine or stolen credentials, missing headers on pages without sensitive actions, rate limits on public pages, reports from automated scanners without a demonstrated impact, and the services we rely on (BuildBase, Stripe, Cloudflare), which you should report to them. The licence check protects against outside attackers, not against the person who runs the machine; the licence terms bind them.

### Good-faith research

If you research in good faith and follow this policy, we will not take legal action against you or ask anyone else to, and we will treat your work as authorised. In return: test only against your own accounts and your own install, never read, change or delete other people's data, stop and tell us as soon as you reach data that isn't yours, don't degrade the service for others (no denial-of-service or heavy automated scanning of renderweld.com), no social engineering or physical attacks, and give us a reasonable time to fix a problem before you disclose it.
`,
};

export default page;
