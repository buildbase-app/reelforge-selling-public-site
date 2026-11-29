import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The dashboard follows the design rules (AGENTS.md): the site's tokens,
 * BuildBase's own UI included, no stock Tailwind palette, no pulsing
 * loaders, and the RenderWeld logo at the top of the sidebar.
 */
const ROOT = join(__dirname, '..', '..');
const read = (...p: string[]) => readFileSync(join(ROOT, ...p), 'utf8');

const DASHBOARD_FILES = [
  ['src', 'components', 'app-sidebar.tsx'],
  ['src', 'components', 'store', 'order-list.tsx'],
  ['src', 'components', 'store', 'order-holdings.tsx'],
  ['src', 'components', 'store', 'setup-guide.tsx'],
  ['src', 'app', '[locale]', '(app)', 'dashboard', 'licences', 'page.tsx'],
];

describe('Dashboard style', () => {
  it("gives BuildBase's UI the site's colours, light and dark", () => {
    const css = read('src', 'app', 'globals.css');
    expect(css).toContain(':root .saas-os-ui:not(.rf-consent) {');
    expect(css).toContain(':root.dark .saas-os-ui:not(.rf-consent) {');
    // The canvas and ink, as HSL triplets.
    expect(css).toMatch(/--background: 48 18\.5% 94\.7%;/);
    expect(css).toMatch(/--background: 220 10\.7% 11%;/);
  });

  it.each(DASHBOARD_FILES)(
    '%s/%s/… uses no stock palette, pulse or semibold',
    (...parts) => {
      const src = read(...parts);
      expect(src).not.toMatch(
        /\b(?:bg|text|border)-(?:green|amber|red|blue|slate|gray)-\d{2,3}\b/
      );
      expect(src).not.toContain('animate-pulse');
      expect(src).not.toContain('font-semibold');
    }
  );

  it('opens the sidebar with the RenderWeld logo', () => {
    const sidebar = read('src', 'components', 'app-sidebar.tsx');
    expect(sidebar).toContain('<BrandLogo />');
    expect(sidebar).not.toContain('className="h-7"');
  });
});
