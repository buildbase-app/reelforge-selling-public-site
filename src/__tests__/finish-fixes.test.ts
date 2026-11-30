import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (path: string) => readFileSync(path, 'utf8');

describe('empty sections stay out of sight (studio issue #638)', () => {
  const feedback = src('src/app/[locale]/(marketing)/feedback/page.tsx');

  it('shows the roadmap on /feedback only once it has items', () => {
    expect(feedback).toMatch(/\{hasRoadmap && \(\s*<section/);
    expect(feedback).not.toContain('Nothing is on the public roadmap yet');
  });

  it('describes /feedback without promising a roadmap', () => {
    expect(feedback).toContain(
      "'Suggest a feature or a reel template for RenderWeld.'"
    );
  });
});
