import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const { NotYetInEffect } = await import('@/components/marketing/legal-page');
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

  it('the terms and the licence summary are in effect from 1 December 2026', () => {
    expect(terms.pendingReview).toBeFalsy();
    expect(terms.effectiveDate).toBe('2026-12-01');
    expect(licence.effectiveDate).toBe('2026-12-01');
  });

  it('a draft without a date says it is not yet in effect', () => {
    const { container } = render(
      <NotYetInEffect draft notYet={messages.common.pages.notYetInEffect} />
    );
    expect(container.textContent).toBe(messages.common.pages.notYetInEffect);
  });

  it('says nothing once a date is set (the header shows it)', () => {
    const { container } = render(
      <NotYetInEffect date="2027-01-15" draft notYet="Not yet" />
    );
    expect(container.textContent).toBe('');
  });

  it('shows nothing on a reviewed page without a date', () => {
    const { container } = render(<NotYetInEffect notYet="Not yet" />);
    expect(container.textContent).toBe('');
  });
});
