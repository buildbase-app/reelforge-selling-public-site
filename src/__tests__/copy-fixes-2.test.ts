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

describe('#701: search previews', () => {
  it('the blog 404 has its own title and is kept out of search', async () => {
    const { metadata } =
      await import('@/app/[locale]/(marketing)/blog/not-found');
    expect(metadata.title).toBe('Post not found');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('no blog description calls RenderWeld a studio', () => {
    const blog = JSON.stringify(en.blog);
    expect(blog).not.toMatch(/\bstudio\b/i);
  });
});
