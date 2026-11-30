import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = join(__dirname, '..', 'app', '[locale]');
const read = (...parts: string[]) => readFileSync(join(APP, ...parts), 'utf8');

/** Studio issues #738, #701 and #764. */
describe('404 pages', () => {
  it('the public 404 is "Page not found", noindex, and links Home, Docs, Pricing and Help', async () => {
    const mod = await import('@/app/[locale]/(marketing)/not-found');
    expect(mod.metadata.title).toBe('Page not found');
    expect(mod.metadata.robots).toEqual({ index: false, follow: false });
    const source = read('(marketing)', 'not-found.tsx');
    for (const href of ['href="/"', "'/docs'", "'/pricing'", "'/help'"]) {
      expect(source).toContain(href);
    }
  });

  it('the locale layout gives no page the home canonical', () => {
    expect(read('layout.tsx')).not.toMatch(/canonical:/);
  });

  it('/dashboard has its own 404 for unknown addresses', () => {
    expect(existsSync(join(APP, '(app)', 'dashboard', 'not-found.tsx'))).toBe(
      true
    );
    expect(read('(app)', 'dashboard', '[...rest]', 'page.tsx')).toContain(
      'notFound()'
    );
  });
});
