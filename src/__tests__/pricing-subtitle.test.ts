// @vitest-environment node
import { describe, expect, it } from 'vitest';
import en from '@/i18n/messages/en';
import { PRICING_SUBTITLE_KEY } from '@/lib/store/sale-copy';

describe('pricing subtitle per sale state', () => {
  it('says neither buy nor waitlist until a paid licence is on sale', () => {
    for (const state of ['none', 'free'] as const) {
      const text = en.pricing[PRICING_SUBTITLE_KEY[state]];
      expect(text).toMatch(/Free for personal use/);
      expect(text).not.toMatch(
        /waitlist|<\w+>|straight from the store|\bbuy\b/i
      );
    }
    expect(PRICING_SUBTITLE_KEY.paid).toBe('subtitle');
  });
});
