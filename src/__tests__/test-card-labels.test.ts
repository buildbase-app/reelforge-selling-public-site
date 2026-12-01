// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The payment provider's published test card appears only in developer
 * material, and each mention says it is a public test value (studio issue
 * #886).
 */
const root = path.resolve(__dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

describe('payment test card values (#886)', () => {
  it('DEVELOPMENT.md labels the test card as a published test value', () => {
    const text = read('DEVELOPMENT.md');
    expect(text).toContain('4242 4242 4242 4242');
    expect(text).toMatch(/published\s+test card/);
    expect(text).toMatch(/public test\s+value/);
  });

  it('the buyer-journey script labels the test card in its header and at the fill', () => {
    const text = read('scripts/e2e-buyer-journey.cjs');
    expect(text).toContain("Stripe's published test card 4242");
    expect(text).toMatch(
      /published test card number[^\n]*\n[^\n]*payment-numberInput/
    );
  });

  it('no buyer-facing page or content carries the test card', () => {
    for (const file of [
      'src/content/pages/licence/en.ts',
      'src/lib/platform/faqs.ts',
      'src/components/product/home-sections.tsx',
    ]) {
      expect(read(file)).not.toMatch(/4242/);
    }
  });
});
