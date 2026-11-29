import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** Milestone 1 dark mode and accessibility fixes, one block per issue. */
const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('next-themes');
  vi.doUnmock('sonner');
});

describe('#742: toasts follow the theme', () => {
  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    [undefined, 'light'],
  ])('resolved theme %s draws %s toasts', async (resolved, want) => {
    const seen: unknown[] = [];
    vi.doMock('next-themes', () => ({
      useTheme: () => ({ resolvedTheme: resolved }),
    }));
    vi.doMock('sonner', () => ({
      Toaster: (props: { theme?: string }) => {
        seen.push(props.theme);
        return null;
      },
    }));
    const { Toaster } = await import('@/components/ui/toaster');
    render(<Toaster />);
    expect(seen.at(-1)).toBe(want);
  });

  it('both layouts use the themed toaster', () => {
    for (const file of [
      'src/app/[locale]/(app)/(store)/layout.tsx',
      'src/app/[locale]/(app)/dashboard/layout.tsx',
    ]) {
      expect(src(file)).toContain("from '@/components/ui/toaster'");
      expect(src(file)).not.toContain("from 'sonner'");
    }
  });
});

describe('#743: the global error page follows the system theme', () => {
  it('ships its own prefers-color-scheme colours', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { default: GlobalError } = await import('@/app/global-error');
    const html = renderToStaticMarkup(
      <GlobalError error={new Error('boom')} reset={() => {}} />
    );
    expect(html).toContain('@media (prefers-color-scheme: dark)');
    expect(html).toContain('name="color-scheme" content="light dark"');
    expect(html).toMatch(/class="rf-global-error /);
  });
});

describe('#745: headings are read without "#"', () => {
  it('the # has empty alternative text and only one rule draws it', () => {
    const css = src('src/components/content/rich-text.module.css');
    expect(css).toContain("content: '#' / '';");
    expect(css).not.toMatch(/content: '#';/);
    expect(src('src/app/globals.css')).not.toContain('.heading-anchor');
  });
});
