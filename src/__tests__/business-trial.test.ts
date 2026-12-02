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

const { DEFAULT_FAQS } = await import('@/lib/platform/faqs');
const { BUSINESS_TRIAL, REFUND_RULE } = await import('@/content/legal-facts');
const licence = (await import('@/content/pages/licence/en')).default;

/** The business trial rule (studio issues #706 and #769). */
describe('business trial rule', () => {
  it('says there is no free business trial and points to the refund', () => {
    expect(BUSINESS_TRIAL).toMatch(/no free trial for businesses/);
    expect(BUSINESS_TRIAL).toContain(REFUND_RULE);
  });

  it('is on /licence', () => {
    const body = JSON.stringify(licence);
    expect(body).toContain('Trying RenderWeld at a business');
    expect(body).toContain('no free trial for businesses');
  });

  it('is in the store and pricing FAQs', () => {
    for (const key of ['store', 'pricing'] as const) {
      const entry = DEFAULT_FAQS[key].find((e) => e.id === 'business-trial');
      expect(entry?.answer).toContain(BUSINESS_TRIAL);
    }
  });
});
