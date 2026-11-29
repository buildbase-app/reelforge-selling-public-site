import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import security from '@/content/pages/security/en';
import { DEFAULT_FAQS } from '@/lib/platform/faqs';
import { PRODUCT_FACTS } from '@/lib/agent/content';

/** Copy fixes from the content review (studio issues #618 to #700). */

const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('security page (studio issue #622)', () => {
  it('names security@renderweld.com and no old repository', () => {
    expect(security.body).toContain('security@renderweld.com');
    expect(security.body).not.toContain('reelforge-selling-public-site');
    expect(security.body).not.toMatch(/the studio/i);
  });
});

describe('demo length (studio issue #632)', () => {
  it('quotes no second run length beside the hero replay', () => {
    for (const f of Object.values(DEFAULT_FAQS).flat())
      expect(f.answer).not.toMatch(/\d+-second/);
    expect(PRODUCT_FACTS).not.toMatch(/\d+-second/);
    const home = src('src/components/product/home-sections.tsx');
    expect(home).not.toMatch(/18-second/);
    expect(home).toContain('<code className="rf-chip">{DEMO.prompt}</code>');
  });
});
