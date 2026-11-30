import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const { EffectiveDate } = await import('@/components/marketing/legal-page');
const { PRICES } = await import('@/content/legal-facts');
const terms = (await import('@/content/pages/terms/en')).default;
const licence = (await import('@/content/pages/licence/en')).default;
const { default: messages } = await import('@/i18n/messages/en');

/**
 * The terms state the currency, how tax is worked out, how invoices are
 * issued and when they take effect (studio issue #716).
 */
describe('terms: currency, tax, invoice, effective date (studio issue #716)', () => {
  it('states the currency and the tax method', () => {
    expect(PRICES).toContain('Prices are in US dollars');
    expect(PRICES).toContain(
      'Any sales tax or VAT is worked out at checkout from your billing country'
    );
    expect(terms.body).toContain(`- ${PRICES}`);
  });

  it('says how receipts and invoices are issued', () => {
    expect(terms.body).toContain('Each payment gets a receipt by email.');
    expect(terms.body).toContain('we issue an invoice with them');
  });

  it('a draft without a date says it is not yet in effect', () => {
    expect(terms.pendingReview).toBe(true);
    expect(terms.effectiveDate).toBeUndefined();
    expect(licence.effectiveDate).toBeUndefined();
    const { container } = render(
      <EffectiveDate
        draft
        label={messages.common.pages.effective}
        notYet={messages.common.pages.notYetInEffect}
      />
    );
    expect(container.textContent).toBe(messages.common.pages.notYetInEffect);
  });

  it('shows the effective date once one is set', () => {
    const { container } = render(
      <EffectiveDate
        date="2027-01-15"
        draft
        label={messages.common.pages.effective}
        notYet={messages.common.pages.notYetInEffect}
      />
    );
    expect(container.textContent).toBe('Takes effect: 2027-01-15');
  });

  it('shows nothing on a reviewed page without a date', () => {
    const { container } = render(
      <EffectiveDate label="Takes effect:" notYet="Not yet" />
    );
    expect(container.textContent).toBe('');
  });
});
