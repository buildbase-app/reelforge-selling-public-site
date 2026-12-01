import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import en from '@/i18n/messages/en';
import { formatLongDay } from '@/lib/format';
import type { LegalPageContent } from '@/content/pages/page-loader';

/**
 * Legal pages show "Effective <date> · Last updated <date>" in a long
 * format (studio issue #723). The legal pages took effect on 1 December
 * 2026 (studio issue #703); other pages carry no effective date.
 */

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('next-intl/server', () => ({
  setRequestLocale: () => {},
  getTranslations: async ({ namespace }: { namespace: string }) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
}));
vi.mock('@/components/seo/json-ld', () => ({ BreadcrumbJsonLd: () => null }));
vi.mock('@/lib/content/rich-text', () => ({
  renderRichText: async (body: string) => ({ html: `<p>${body}</p>` }),
}));

import { LegalPage } from '@/components/marketing/legal-page';

const base: LegalPageContent = {
  locale: 'en',
  heroEyebrow: 'Legal',
  heroTitle: 'Terms',
  heroDescription: 'The terms.',
  lastUpdated: '2026-11-30',
  body: 'Body',
};

async function show(content: LegalPageContent) {
  const loader = {
    get: async () => content,
    getSupportedLocales: async () => ['en' as const],
  };
  render(await LegalPage({ locale: 'en', path: '/terms', loader }));
  return document.body.textContent ?? '';
}

describe('formatLongDay', () => {
  it('puts the day first with the month in full', () => {
    expect(formatLongDay('2026-11-30', 'en')).toBe('30 November 2026');
    expect(formatLongDay('2026-01-01', 'en')).toBe('1 January 2026');
  });

  it('leaves a value that is not a day unchanged', () => {
    expect(formatLongDay('soon', 'en')).toBe('soon');
  });
});

describe('legal page dates (studio issue #723)', () => {
  it('shows only the last-updated date while there is no effective date', async () => {
    const text = await show(base);
    expect(text).toContain('Last updated 30 November 2026');
    expect(text).not.toContain('Effective');
    expect(text).not.toContain('2026-11-30');
  });

  it('shows the effective date first once it is set', async () => {
    const text = await show({ ...base, effectiveDate: '2026-11-27' });
    expect(text).toContain(
      'Effective 27 November 2026 · Last updated 30 November 2026'
    );
  });

  it('formats the date in the draft note too', async () => {
    const text = await show({ ...base, pendingReview: true });
    expect(text).toContain('Draft – pending review · 30 November 2026');
  });

  it('puts every legal page in effect on 1 December 2026, with no draft note', async () => {
    const legal = [
      'licence',
      'licence-personal',
      'licence-commercial',
      'terms',
      'refund',
      'privacy',
      'cookies',
    ];
    const dir = join(process.cwd(), 'src/content/pages');
    for (const page of readdirSync(dir, { withFileTypes: true })) {
      if (!page.isDirectory()) continue;
      const mod = (await import(`@/content/pages/${page.name}/en`)) as {
        default: LegalPageContent;
      };
      expect(mod.default.pendingReview, page.name).toBeFalsy();
      if (legal.includes(page.name)) {
        expect(mod.default.effectiveDate, page.name).toBe('2026-12-01');
        expect(mod.default.heroDescription, page.name).not.toMatch(
          /draft|pending review/i
        );
      } else {
        expect(mod.default.effectiveDate, page.name).toBeUndefined();
      }
    }
  });
});
