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

const { REFUND_RULE, WRONG_CHARGE_RULE } =
  await import('@/content/legal-facts');
const { DEFAULT_FAQS } = await import('@/lib/platform/faqs');
const refund = (await import('@/content/pages/refund/en')).default.body;
const faq = DEFAULT_FAQS.store.find((e) => e.id === 'refund')!.answer;

describe('one refund policy (studio issues #585 and #669)', () => {
  it('states the decided rule on the page and in the FAQ, worded the same', () => {
    for (const text of [refund, faq]) {
      expect(text).toContain(REFUND_RULE);
      expect(text).toContain(WRONG_CHARGE_RULE);
    }
  });

  it('has no unmet conditions and no services section', () => {
    expect(refund).not.toMatch(
      /supported system|install documentation|reasonable time|Optional services|services we/i
    );
    expect(refund).toContain('This is our only refund policy');
  });

  it('the FAQ says a refunded key stops working and links the policy', () => {
    expect(faq).toContain('A refunded key stops working.');
    expect(faq).toContain('[refund policy](/refund)');
  });
});

describe('refund page names the seller (studio issue #714)', () => {
  it('gives the seller name and postal address', () => {
    expect(refund).toContain(
      'RenderWeld is sold by Jagodana LLC, 1021 E Lincolnway, 7463, Cheyenne, WY 82001, United States.'
    );
  });
});

describe('the 14 days (studio issue #712)', () => {
  it('are the time to ask, not to finish anything', () => {
    expect(refund).toContain(
      'The 14 days are the time to ask: send your request within 14 days of the purchase date on your receipt'
    );
  });

  it('need no fix first, and link what RenderWeld needs to run', () => {
    expect(refund).toContain("we won't ask you to try a fix first");
    expect(refund).toContain('[install docs](/docs/install/docker)');
    expect(refund).toContain('it is not a condition of a refund');
  });
});

describe('refund details (studio issue #713)', () => {
  it('covers a change of mind', () => {
    expect(refund).toContain('A change of mind is a reason too.');
  });

  it('covers tax and currency', () => {
    expect(refund).toContain(
      'The full amount you paid, including any sales tax or VAT, goes back to the payment method you used, in the currency you paid in.'
    );
  });

  it('says when the key stops', () => {
    expect(refund).toContain('## What happens to your key');
    expect(refund).toContain(
      'A deployment that is online stops at its next daily check.'
    );
  });

  it('says what each chargeback outcome means', () => {
    expect(refund).toContain(
      'While a dispute is open, the licence keys of that order are suspended.'
    );
    expect(refund).toContain(
      'If the dispute ends in your favour, it counts as a refund'
    );
    expect(refund).toContain('If it ends in ours, the keys work again.');
  });
});

describe('EU and UK withdrawal (studio issue #586)', () => {
  it('gives the 14-day right with no checkout box that ends it (D1)', () => {
    expect(refund).toContain('## EU and UK consumers: your right to withdraw');
    expect(refund).toContain(
      'Our refund above gives you the same, and using it is the same step.'
    );
    expect(refund).not.toContain('lose');
    expect(refund).not.toContain('ends once we deliver the key');
  });

  it('includes the model withdrawal form with the seller and address', () => {
    expect(refund).toContain('**Model withdrawal form**');
    expect(refund).toContain('Jagodana LLC');
    expect(refund).toContain('RenderWeld Commercial licence, order number');
  });

  it('gives a reply time of 3 working days (D20)', () => {
    expect(refund).toContain('We reply within 3 working days');
  });
});

describe('one refund window and one updates rule (studio issue #589)', async () => {
  const licence = (await import('@/content/pages/licence/en')).default.body;
  const { LEGAL_FACTS } = await import('@/content/legal-facts');
  const all = [
    refund,
    licence,
    ...Object.values(DEFAULT_FAQS)
      .flat()
      .map((e) => e.answer),
  ];

  it('never offers another refund window or a timed update period', () => {
    for (const text of all)
      expect(text).not.toMatch(
        /30[- ]day refund|refund within 30|one year of updates|12 months of updates|updates for 12 months/i
      );
  });

  it('the licence page states the refund window and the updates rule', () => {
    expect(licence).toContain('[refund policy](/refund)');
    expect(licence).toContain(LEGAL_FACTS.updates);
    expect(refund).toContain(REFUND_RULE);
    expect(licence).toContain(REFUND_RULE);
  });
});
