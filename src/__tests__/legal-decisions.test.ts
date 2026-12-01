// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

/**
 * The owner's launch decisions on the legal drafts (reconciled review,
 * section 3b), pinned so a later edit can't quietly undo one.
 */
describe('owner legal decisions', async () => {
  const { LEGAL_FACTS: F } = await import('@/content/legal-facts');
  const terms = (await import('@/content/pages/terms/en')).default.body;
  const commercial = (await import('@/content/pages/licence-commercial/en'))
    .default.body;
  const summary = (await import('@/content/pages/licence/en')).default.body;
  const privacy = (await import('@/content/pages/privacy/en')).default.body;

  it('D2: consumers sue and are sued only where they live', () => {
    const home =
      'we will bring a claim against you only in the courts where you live';
    expect(F.courts).toContain(home);
    expect(terms).toContain(home);
    expect(commercial).toContain(home);
  });

  it('D3: the cap is the greater of the price paid and 100 US dollars', () => {
    const cap =
      'the greater of the amount you paid for the licence and 100 US dollars';
    expect(F.liabilityCap).toContain(cap);
    expect(commercial).toContain(cap);
  });

  it('D8: a deliberate bypass ends the licence at once on notice', () => {
    expect(commercial).toContain(
      'A breach of section 2.3 cannot be put right by stopping.'
    );
    expect(commercial).toContain('Except as section 2.6 says');
    expect(summary).not.toContain('This applies every time.');
    expect(summary).toContain('at once on written notice');
  });

  it('D14: marketing email only with consent', () => {
    expect(privacy).toContain('**To email you about RenderWeld** (consent):');
    expect(privacy).not.toContain('legitimate interest for customers');
  });

  it('D15: the retention periods the page lacked', () => {
    expect(privacy).toContain('- **Analytics data**: 14 months.');
    expect(privacy).toContain(
      '- **Your cookie and consent choices**: for as long as the choice applies, plus 2 years.'
    );
    expect(privacy).toContain(
      '- **Push subscriptions**: until you turn push off or delete your account.'
    );
  });

  it('D16: 30 days before a significant change to the terms', () => {
    expect(terms).toContain('at least 30 days before it takes effect');
  });
});
