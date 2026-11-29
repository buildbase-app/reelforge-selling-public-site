import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import security from '@/content/pages/security/en';

/** Copy fixes from the content review (studio issues #618 to #700). */

describe('security page (studio issue #622)', () => {
  it('names security@renderweld.com and no old repository', () => {
    expect(security.body).toContain('security@renderweld.com');
    expect(security.body).not.toContain('reelforge-selling-public-site');
    expect(security.body).not.toMatch(/the studio/i);
  });
});
