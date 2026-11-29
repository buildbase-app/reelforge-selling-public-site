import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Layout fixes from the content review (studio issues #726 to #737). */

const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('hero chip (studio issue #726)', () => {
  it('wraps on a phone', () => {
    const css = src('src/components/product/product.css');
    const chip = css.slice(css.indexOf('.rf-chip {'));
    expect(chip.slice(0, chip.indexOf('}'))).toContain(
      'overflow-wrap: anywhere'
    );
  });
});
