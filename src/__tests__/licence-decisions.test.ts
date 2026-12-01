// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const { ACCOUNT_DELETION, DEPLOYMENT_DEFINITION, LEGAL_FACTS } =
  await import('@/content/legal-facts');
const { default: licencePage } = await import('@/content/pages/licence/en');

/**
 * Licence and policy wording that follows the confirmed Milestone 1
 * decisions (studio issue #530): a deployment is the licence unit (D1),
 * updates cover the major version bought (D2), deleting an account keeps a
 * paid key working (D7), retention periods are stated (D8) and the Ship or
 * Die script has an end date (D9).
 */
const read = (...parts: string[]) =>
  readFileSync(join(__dirname, '..', ...parts), 'utf8');

const LICENCE = read('content', 'pages', 'licence', 'en.ts');
const PRIVACY = read('content', 'pages', 'privacy', 'en.ts');
const SECURITY = read('content', 'pages', 'security', 'en.ts');
const COOKIES = read('content', 'pages', 'cookies', 'en.ts');
const TERMS = read('content', 'pages', 'terms', 'en.ts');
const GUIDE = read('components', 'store', 'licence-guide.tsx');
const FAQS = read('lib', 'platform', 'faqs.ts');

describe('licence wording', () => {
  it('counts deployments, not servers or instances (D1)', () => {
    expect(licencePage.body).toContain(
      'A deployment is one RenderWeld database and every server, machine or container that uses it.'
    );
    for (const text of [LICENCE, PRIVACY, SECURITY, GUIDE]) {
      expect(text).not.toMatch(/how many servers|per server|instances\b/);
    }
  });

  it('defines a deployment in the licence guide and the FAQ (studio issue #660)', () => {
    // One definition everywhere (studio issues #561 and #702), from the
    // shared facts; the guide and the FAQ put it in as it is.
    expect(DEPLOYMENT_DEFINITION).toBe(
      'A deployment is one RenderWeld database and every server, machine or container that uses it.'
    );
    // JSX may wrap the sentence over lines; compare with whitespace collapsed.
    expect(GUIDE.replace(/\s+/g, ' ')).toContain('{DEPLOYMENT_DEFINITION}');
    expect(GUIDE.replace(/\s+/g, ' ')).toContain(
      'Each deployment is activated'
    );
    expect(GUIDE).not.toMatch(/Each install/);
    expect(FAQS).toContain('${DEPLOYMENT_DEFINITION}');
  });

  it('gives updates for the major version bought (D2)', () => {
    expect(LEGAL_FACTS.updates).toMatch(
      /^Every release of the major version you bought/
    );
    expect(LICENCE).toContain('**Updates.** ${F.updates}');
    expect(LICENCE).not.toMatch(/12 months\*\* from purchase/);
    expect(FAQS).not.toMatch(/12 months|how many servers|one server/);
  });
});

describe('terms and privacy wording', () => {
  it('says a paid key keeps working after account deletion (D7)', () => {
    expect(TERMS).toContain('${ACCOUNT_DELETION}');
    expect(ACCOUNT_DELETION).toMatch(
      /^Deleting your RenderWeld account does not end a licence you paid for\./
    );
  });

  it('states how long each kind of data is kept (D8)', () => {
    expect(PRIVACY).toContain('- **Orders and invoices**: 10 years');
    expect(PRIVACY).toContain(
      'for as long as the licence lasts (a paid licence has no end date), plus 2 years after it ends'
    );
    expect(PRIVACY).toContain(
      '- **Messages to support**: 2 years after our last reply.'
    );
    expect(PRIVACY).toContain('- **Server logs**: 30 days.');
    expect(PRIVACY).toContain('- **Security records**: 90 days.');
    expect(PRIVACY).toContain(
      '- **Waitlist entries**: until 6 months after RenderWeld goes on sale'
    );
    expect(PRIVACY).toContain('deleted within 30 days');
  });

  it('gives the Ship or Die script an end date (D9)', () => {
    for (const text of [PRIVACY, COOKIES]) {
      expect(text).toContain('until 31 December 2026 at the latest');
    }
  });

  it('says the Ship or Die script waits for analytics consent (D12)', () => {
    for (const text of [PRIVACY, COOKIES]) {
      expect(text).toContain('only if you accept analytics cookies');
    }
  });
});
