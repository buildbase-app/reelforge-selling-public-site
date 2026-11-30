import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import showcase from '@/data/showcase.json';

describe('public/walkthroughs', () => {
  it('ships only the recorded agent session (studio issue #737)', () => {
    const files = readdirSync(join(process.cwd(), 'public/walkthroughs'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file).toMatch(/^agent-session[.-]/);
    }
    expect(files.some((f) => f.startsWith(`${showcase.hero.file}.`))).toBe(
      true
    );
  });
});
