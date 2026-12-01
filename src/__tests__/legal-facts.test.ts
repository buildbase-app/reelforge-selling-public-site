// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('@/lib/platform/content', () => ({
  FAQ_COLLECTIONS: {
    store: 'store-faq',
    home: 'home-faq',
    pricing: 'pricing-faq',
    agents: 'agents-faq',
  },
  getFaqs: vi.fn().mockResolvedValue([]),
}));

const { LEGAL_FACTS } = await import('@/content/legal-facts');
const { DEFAULT_FAQS } = await import('@/lib/platform/faqs');
const pages = {
  licence: (await import('@/content/pages/licence/en')).default.body,
  refund: (await import('@/content/pages/refund/en')).default.body,
  terms: (await import('@/content/pages/terms/en')).default.body,
  security: (await import('@/content/pages/security/en')).default.body,
  privacy: (await import('@/content/pages/privacy/en')).default.body,
};

function faq(id: string): string {
  const entry = Object.values(DEFAULT_FAQS)
    .flat()
    .find((e) => e.id === id);
  if (!entry) throw new Error(`no FAQ with id ${id}`);
  return entry.answer;
}

type Fact = keyof typeof LEGAL_FACTS;

/**
 * The shared facts read the same on every page that states them (studio
 * issue #702): each page puts the shared sentence in as it is.
 */
const WHERE: Record<Fact, string[]> = {
  unit: [pages.licence],
  personalKey: [pages.licence, faq('personal-free')],
  seller: [
    pages.licence,
    pages.refund,
    pages.terms,
    pages.privacy,
    faq('seller'),
  ],
  dailyCheck: [pages.licence, pages.security, pages.privacy, faq('online')],
  offline: [pages.licence, faq('online')],
  moving: [pages.licence, faq('move-server')],
  sharing: [pages.licence, pages.terms],
  bypass: [pages.licence],
  liabilityCap: [pages.licence, pages.terms],
  courts: [pages.licence, pages.terms],
  updates: [pages.licence, faq('updates')],
  keyDelivery: [pages.terms, faq('delivery')],
  buildbase: [pages.terms, pages.privacy],
  support: [pages.licence, pages.refund, pages.terms],
};

describe('shared legal facts (studio issue #702)', () => {
  it('covers the fourteen facts', () => {
    expect(Object.keys(LEGAL_FACTS)).toHaveLength(14);
  });

  it.each(Object.keys(WHERE) as Fact[])('%s reads the same everywhere', (k) => {
    for (const text of WHERE[k]) expect(text).toContain(LEGAL_FACTS[k]);
  });

  it('keeps the bypass ban out of the terms, which only point to the Commercial License', () => {
    expect(pages.terms).not.toContain(LEGAL_FACTS.bypass);
    expect(pages.terms).toContain(
      'If you have a Commercial licence, do not disable, remove, bypass or circumvent the licence-key check (section 2 of the [Commercial License](/licence/commercial)).'
    );
  });

  it('never shows an empty support address', () => {
    for (const text of Object.values(pages))
      expect(text).not.toMatch(/\]\(mailto:(null|undefined)?\)|\[null\]/);
  });
});

describe('privacy page (studio issue #718)', () => {
  it('describes the daily check, the server address and the IP address', () => {
    expect(pages.privacy).toContain('once a day');
    expect(pages.privacy).toContain('api.console.buildbase.app');
    expect(pages.privacy).toContain('IP address the check comes from');
  });

  it('tells guest buyers how to write in', () => {
    expect(pages.privacy).toContain(
      'If you no longer have an account, write from the email address on your order and give your order number.'
    );
  });

  it('lists optional billing details and what deleting an account does to them', () => {
    expect(pages.privacy).toContain(
      '- **Billing details for invoices** (optional): a company name, billing address and VAT ID'
    );
    expect(pages.privacy).toContain('used only to issue your invoice');
    expect(pages.privacy).toContain(
      'This includes the billing details saved with your account; an invoice already issued keeps them'
    );
    expect(pages.privacy).toContain('- **Orders and invoices**: 10 years');
  });

  it('says we record which terms and licence version were accepted, and when', () => {
    expect(pages.privacy).toContain(
      'which version of the terms of service and of the licence you accepted, and when, recorded at checkout and when you claim a free Personal key'
    );
  });

  it('points to the security page, not security.txt', () => {
    expect(pages.privacy).not.toContain('security.txt');
    expect(pages.privacy).toContain('[security page](/security)');
  });
});

describe('cookie page (studio issue #720)', async () => {
  const cookies = (await import('@/content/pages/cookies/en')).default.body;

  it.each([
    ['bb-session-id', '7 days'],
    ['bb_consent', '395 days'],
    ['bb_cid', '395 days'],
    ['bb_cr', '30 minutes'],
    ['NEXT_LOCALE', '1 year'],
    ['sidebar_state', '7 days'],
    ['bb_vid', '395 days'],
    ['bb_sid', '30 minutes'],
    ['bb_su', '2 minutes'],
    ['bb_co', '6 hours'],
    ['bb_attr', '90 days'],
  ])('lists %s with its lifetime', (name, lifetime) => {
    const row = cookies.split('\n').find((l) => l.startsWith(`| \`${name}\``));
    expect(row).toBeDefined();
    expect(row).toContain(`| ${lifetime}`);
  });

  it('no row leaves the lifetime to someone else', () => {
    expect(cookies).not.toMatch(/\| Set by BuildBase \|/);
  });

  it('gives the hackathon script an end date on both pages', () => {
    for (const text of [cookies, pages.privacy])
      expect(text).toContain('until 31 December 2026 at the latest');
  });
});
