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

describe('"Where does it run?" names the tested platforms (studio issue #670)', () => {
  const answers = Object.values(DEFAULT_FAQS)
    .flat()
    .filter((e) => e.id === 'where')
    .map((e) => e.answer);

  it('appears in at least one FAQ list', () => {
    expect(answers.length).toBeGreaterThan(0);
  });

  it('says Linux is tested and macOS and Windows are not yet', () => {
    for (const answer of answers) {
      expect(answer).toContain('Tested on Linux (x64 and arm64)');
      expect(answer).toContain('macOS and Windows are not tested yet');
      expect(answer).toContain('in Docker');
    }
  });
});
