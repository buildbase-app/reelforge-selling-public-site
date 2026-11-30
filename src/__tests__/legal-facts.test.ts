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
  seller: [pages.licence, pages.terms, faq('seller')],
  dailyCheck: [pages.licence, pages.security, faq('online')],
  offline: [faq('online')],
  moving: [faq('move-server')],
  sharing: [pages.licence, pages.terms],
  bypass: [pages.licence, pages.terms],
  liabilityCap: [pages.licence, pages.terms],
  courts: [pages.licence, pages.terms],
  updates: [pages.licence, faq('updates')],
  keyDelivery: [pages.terms, faq('delivery')],
  buildbase: [pages.terms],
  support: [pages.licence, pages.refund, pages.terms],
};

describe('shared legal facts (studio issue #702)', () => {
  it('covers the fourteen facts', () => {
    expect(Object.keys(LEGAL_FACTS)).toHaveLength(14);
  });

  it.each(Object.keys(WHERE) as Fact[])('%s reads the same everywhere', (k) => {
    for (const text of WHERE[k]) expect(text).toContain(LEGAL_FACTS[k]);
  });

  it('never shows an empty support address', () => {
    for (const text of Object.values(pages))
      expect(text).not.toMatch(/\]\(mailto:(null|undefined)?\)|\[null\]/);
  });
});
