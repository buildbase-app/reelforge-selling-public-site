import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import { SUPPORT_HOURS } from '@/content/legal-facts';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

/** Support hours and first-reply time, published (studio issue #885). */
describe('support hours', () => {
  it('says the days and the first-reply time', () => {
    expect(SUPPORT_HOURS).toMatch(/Monday to Friday/);
    expect(SUPPORT_HOURS).toMatch(/within 3 working days/);
  });

  it.each([
    'src/app/[locale]/(marketing)/contact/page.tsx',
    'src/app/[locale]/(marketing)/help/page.tsx',
  ])('%s shows them', (page) => {
    expect(read(page)).toMatch(/\{SUPPORT_HOURS\}/);
  });

  it('matches the reply time on the refund page', () => {
    expect(read('src/content/pages/refund/en.ts')).toMatch(
      /reply within 3 working days/
    );
  });
});
