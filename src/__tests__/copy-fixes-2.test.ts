import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/i18n/messages/en';

/** Milestone 1 copy fixes, second batch: one block per issue. */
const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('#645: the generic error says what to do', () => {
  it('reads "Something went wrong. Try again, or contact us if it keeps happening."', () => {
    const { title, description } = en.errors.generic;
    expect(`${title}. ${description}`).toBe(
      'Something went wrong. Try again, or contact us if it keeps happening.'
    );
    expect(src('src/components/error-view.tsx')).toContain(
      "'Try again, or contact us if it keeps happening.'"
    );
  });
});
