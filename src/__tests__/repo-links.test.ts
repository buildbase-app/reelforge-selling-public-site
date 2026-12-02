import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import { siteConfig } from '@/config/site';
import licence from '@/content/pages/licence/en';

/** Every source file under src, tests excluded. */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '__tests__' || name === 'generated') return [];
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|tsx|mdx?)$/.test(name) ? [path] : [];
  });
}

/** Code and copy only: comment lines are left out. */
function withoutComments(text: string): string {
  return text
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .join('\n');
}

describe('repository links (studio issue #615)', () => {
  it('reads the repository address only from src/config/site.ts', () => {
    const root = join(process.cwd(), 'src');
    const hardCoded = sources(root)
      .filter((f) => !f.endsWith(join('config', 'site.ts')))
      .filter((f) =>
        /github\.com\/buildbase-app\/reelforge-studio/.test(
          withoutComments(readFileSync(f, 'utf8'))
        )
      )
      .map((f) => f.slice(root.length + 1));
    expect(hardCoded).toEqual([]);
  });

  it('builds file links on the main branch', () => {
    const { repository } = siteConfig;
    expect(repository.file('LICENSING.md')).toBe(
      `${repository.url}/blob/main/LICENSING.md`
    );
    expect(repository.file('/TRADEMARK.md')).toBe(
      `${repository.url}/blob/main/TRADEMARK.md`
    );
  });

  it('the licence page links the repository, its trademark policy and LICENSING.md', () => {
    const body = JSON.stringify(licence);
    const { repository } = siteConfig;
    expect(body).toContain(`(${repository.url})`);
    expect(body).toContain(repository.file('TRADEMARK.md'));
    expect(body).toContain(repository.file('LICENSING.md'));
  });
});
