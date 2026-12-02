// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const { renderRichText } = await import('@/lib/content/rich-text');
const personal = (await import('@/content/pages/licence-personal/en')).default;
const { REQUIRED_NOTICES } =
  await import('@/content/pages/licence-personal/en');
const commercial = (await import('@/content/pages/licence-commercial/en'))
  .default;
const summary = (await import('@/content/pages/licence/en')).default;

/**
 * The full licence texts are published on the site at /licence/personal and
 * /licence/commercial, and the summary sends readers there instead of to
 * repository files (studio issue #704).
 */
describe('full licence texts (studio issue #704)', () => {
  it('publishes PolyForm Noncommercial 1.0.0 in full, with every section', () => {
    for (const heading of [
      'Acceptance',
      'Copyright License',
      'Distribution License',
      'Notices',
      'Changes and New Works License',
      'Patent License',
      'Noncommercial Purposes',
      'Personal Uses',
      'Noncommercial Organizations',
      'Fair Use',
      'No Other Rights',
      'Patent Defense',
      'Violations',
      'No Liability',
      'Definitions',
    ])
      expect(personal.body).toContain(`## ${heading}\n`);
    expect(personal.body).toContain('within 32 days of receiving notice');
  });

  it('carries the Required Notice lines, naming the seller', () => {
    expect(REQUIRED_NOTICES).toHaveLength(5);
    for (const line of REQUIRED_NOTICES) {
      expect(line).toMatch(/^Required Notice: /);
      expect(personal.body).toContain(line);
    }
    expect(REQUIRED_NOTICES.join('\n')).toContain('Jagodana LLC');
  });

  it("keeps PolyForm's in-page links working", async () => {
    const { html } = await renderRichText(personal.body);
    for (const id of [
      'distribution-license',
      'changes-and-new-works-license',
    ]) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
  });

  it('publishes the Commercial License in full, all fourteen sections', () => {
    for (const title of [
      'Grant',
      'Deployments and licence keys',
      'Not permitted',
      'Your content',
      'Modifications',
      'Updates and versions',
      'Upgrades',
      'Your account',
      'Third-party software',
      'Termination and refunds',
      'Confirmation',
      'No warranty; limitation of liability',
      'Governing law',
      'Versions of this licence',
    ])
      expect(commercial.body).toContain(`**${title}.**`);
    expect(commercial.body).toContain(
      'Jagodana LLC**, 1021 E Lincolnway, 7463, Cheyenne, WY 82001, United States'
    );
    expect(commercial.pendingReview).toBeFalsy();
    expect(commercial.body).toContain('**Effective date:** 1 December 2026');
    expect(commercial.body).not.toMatch(
      /pending legal review|not yet offered|before launch/i
    );
  });

  it('names neither the old product name nor a blank', () => {
    for (const body of [personal.body, commercial.body]) {
      expect(body).not.toMatch(/reelforge|\[\s*\]|_{3,}/i);
    }
  });

  it('the summary links to both full texts, not repository files', () => {
    expect(summary.body).toContain('(/licence/personal)');
    expect(summary.body).toContain('(/licence/commercial)');
    expect(summary.body).not.toMatch(
      /blob\/main\/(LICENSE|COMMERCIAL-LICENSE|NOTICE)\b/
    );
    expect(summary.body).not.toContain('full texts in the repository');
  });
});

describe('licence summary sections (studio issue #705)', async () => {
  const { ACCOUNT_DELETION, LEGAL_FACTS } =
    await import('@/content/legal-facts');

  it.each([
    'How long it lasts',
    'Moving to another server',
    'Offline',
    'Transfer',
  ])('has a "%s" section', (title) => {
    expect(summary.body).toContain(`\n## ${title}\n`);
  });

  it('says the key does not expire and what deleting an account does', () => {
    expect(summary.body).toContain('your key does not expire');
    expect(summary.body).toContain(ACCOUNT_DELETION);
  });

  it('uses the shared moving and offline wording', () => {
    expect(summary.body).toContain(LEGAL_FACTS.moving);
    expect(summary.body).toContain(LEGAL_FACTS.offline);
  });

  it('says neither licence can be transferred', () => {
    expect(summary.body).toContain('It is non-transferable.');
    expect(summary.body).toContain(
      'PolyForm does not let you sublicense or transfer your licence.'
    );
  });
});

describe('noncommercial organisations (studio issue #707)', async () => {
  const { NONCOMMERCIAL_ORGANIZATIONS } = await import('@/content/legal-facts');
  const personalText = personal.body;

  it("quotes PolyForm's Noncommercial Organizations section word for word", () => {
    expect(personalText).toContain(NONCOMMERCIAL_ORGANIZATIONS);
    expect(summary.body).toContain(`"${NONCOMMERCIAL_ORGANIZATIONS}"`);
  });

  it('no longer narrows it to noncommercial use', () => {
    expect(summary.body).not.toMatch(/government use, noncommercially/);
  });
});

describe('fix periods (studio issue #708)', () => {
  it('labels both fix periods side by side', () => {
    expect(summary.body).toContain('\n## Fixing a breach\n');
    expect(summary.body).toContain('- **Commercial: 30 days.**');
    expect(summary.body).toContain('- **Personal: 32 days, the first time.**');
  });

  it('never gives 32 days without "the first time"', () => {
    for (const m of summary.body.matchAll(/\w*\s?32 days[^.]*/g))
      expect(m[0]).toMatch(/32 days, the first time|within 32 days/);
    expect(summary.body).not.toContain('gives you 32 days to fix');
  });

  it('matches the full texts', () => {
    expect(commercial.body).toContain('within 30 days of our written notice');
    expect(personal.body).toContain(
      'The first time you are notified in writing'
    );
  });
});

describe('what counts as commercial use (studio issue #709)', async () => {
  const { renderRichText: render } = await import('@/lib/content/rich-text');

  it('drops "when in doubt, it is commercial" everywhere', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const guide = readFileSync(
      join(__dirname, '..', 'components', 'store', 'licence-guide.tsx'),
      'utf8'
    );
    const faqs = readFileSync(
      join(__dirname, '..', 'lib', 'platform', 'faqs.ts'),
      'utf8'
    );
    for (const text of [summary.body, guide, faqs])
      expect(text).not.toMatch(/when in doubt/i);
  });

  it('lists the common cases, each with the licence it needs', () => {
    for (const row of [
      '| A personal channel that earns no money and is not meant to | Personal (free) |',
      '| A charity\'s own fundraising or awareness videos, made by the charity | Personal (free), under "Noncommercial Organizations" |',
      '| Sample videos for your portfolio as a freelancer or agency | Commercial |',
      '| A channel that earns money from ads, sponsors, affiliate links or paid memberships | Commercial |',
    ])
      expect(summary.body).toContain(row);
  });

  it('gives the examples an anchor the guide and FAQ link to', async () => {
    const { html } = await render(summary.body);
    expect(html).toContain('id="what-counts-as-commercial-use"');
  });

  it('states the business trial rule (#706): no free trial, the refund instead', () => {
    expect(summary.body).toMatch(/no free trial for businesses/);
  });
});

describe('Remotion terms (studio issue #710)', async () => {
  const { REMOTION_LICENCE, REMOTION_CHECKED_ON } =
    await import('@/content/legal-facts');
  const terms = (await import('@/content/pages/terms/en')).default.body;

  it('states Remotion terms with the date we checked and a link', () => {
    expect(REMOTION_LICENCE).toContain(
      `When we last checked, on ${REMOTION_CHECKED_ON}`
    );
    expect(REMOTION_LICENCE).toContain(
      '[remotion.dev/license](https://www.remotion.dev/license)'
    );
    expect(summary.body).toContain(REMOTION_LICENCE);
  });

  it('agrees with the studio texts: Remotion is not in the official image', () => {
    expect(REMOTION_LICENCE).toContain(
      'The official RenderWeld image does not include it'
    );
    expect(commercial.body).toContain(
      'the official RenderWeld image does not include it'
    );
    expect(summary.body).not.toContain('RenderWeld includes Remotion');
    expect(terms).not.toMatch(/including Remotion, which has/);
  });

  it('no longer states Remotion terms as plain fact', () => {
    expect(summary.body).not.toMatch(/Remotion is free for individuals/);
  });
});

describe('upgrades (studio issue #711)', async () => {
  const { TIER_UPGRADE } = await import('@/content/legal-facts');
  const refund = (await import('@/content/pages/refund/en')).default.body;

  it('states the upgrade rule on /licence, from Personal and between tiers', () => {
    expect(summary.body).toContain('\n## Upgrading\n');
    expect(summary.body).toContain('- **From Personal to Commercial.**');
    expect(summary.body).toContain(
      `- **To a higher Commercial tier.** ${TIER_UPGRADE}`
    );
  });

  it('words the tier rule as the full Commercial License does, on /refund too', () => {
    expect(commercial.body).toContain(`7. **Upgrades.** ${TIER_UPGRADE}`);
    expect(refund).toContain(TIER_UPGRADE);
  });
});

describe('the summary covers every clause of the full Commercial License', () => {
  it('summarises the annual confirmation, accounts and upgrades', () => {
    expect(summary.body).toContain(
      "11. **Confirmation.** Once a year, on 30 days' written notice, we may ask you to confirm in writing how many deployments you run."
    );
    expect(commercial.body).toContain(
      "11. **Confirmation.** Once a year, on 30 days' written notice, we may ask you to confirm in writing how many deployments you run."
    );
    expect(summary.body).toContain('[Upgrading](#upgrading)');
  });
});
