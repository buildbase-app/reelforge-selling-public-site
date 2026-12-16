import { readdirSync, readFileSync } from 'node:fs';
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

describe('#748: input borders reach 3:1', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const token = (block: string, name: string) =>
    block.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1];

  it.each([
    ['light', ':root {'],
    ['dark', '.dark {'],
  ])('%s', (_theme, opener) => {
    const css = src('src/app/globals.css');
    const block = css.slice(css.indexOf(`\n${opener}`));
    const input = token(block, 'input');
    expect(contrast(input, token(block, 'background'))).toBeGreaterThanOrEqual(
      3
    );
    expect(contrast(input, token(block, 'card'))).toBeGreaterThanOrEqual(3);
  });
});

describe('#749: focus never hides under the sticky header', () => {
  it('the page keeps scrolled-to elements clear of the header', () => {
    expect(src('src/app/globals.css')).toMatch(
      /html \{\s*scroll-padding-top: calc\(var\(--header-h\) \+ 0\.5rem\);/
    );
  });

  it('no section adds the header height again', () => {
    for (const file of [
      'src/components/product/home-sections.tsx',
      'src/components/marketing/marketing-shell.tsx',
      'src/app/[locale]/(marketing)/page.tsx',
      'src/components/content/rich-text.module.css',
    ]) {
      expect(src(file)).not.toMatch(/scroll-m(t|argin-top)[^;\n]*header-h/);
    }
  });
});

describe('#750: the theme menu shows which theme is on', () => {
  it('is a radio group with the current theme checked', async () => {
    vi.doMock('next-themes', () => ({
      useTheme: () => ({ theme: 'dark', setTheme: () => {} }),
    }));
    const { screen } = await import('@testing-library/react');
    const { default: ThemeToggleMenu } =
      await import('@/components/theme-toggle-menu');
    render(
      <ThemeToggleMenu
        defaultOpen
        labels={{
          toggle: 'Theme',
          light: 'Light',
          dark: 'Dark',
          system: 'System',
        }}
      />
    );
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(
      screen.getByRole('menuitemradio', { name: 'Light' })
    ).toHaveAttribute('aria-checked', 'false');
  });
});

describe('#751: the navigations are named and the menu focuses its first link', () => {
  it('names the header navigation and the menu navigation', () => {
    const header = src('src/components/home-header.tsx');
    expect(header).toContain("aria-label={t('nav.main')}");
    expect(header).toContain("aria-label={t('nav.mainMenu')}");
  });

  it('moves focus to the first link when the menu opens', async () => {
    const { act } = await import('@testing-library/react');
    const { SiteMenu } = await import('@/components/site-menu');
    const { container } = render(
      <SiteMenu label="Menu" icon={null}>
        <nav aria-label="Main menu">
          <a href="#docs">Docs</a>
          <a href="#pricing">Pricing</a>
        </nav>
      </SiteMenu>
    );
    const panel = container.querySelector<HTMLElement>('#site-menu')!;
    expect(panel).not.toHaveAttribute('aria-label');
    const toggle = Object.assign(new Event('toggle'), { newState: 'open' });
    act(() => {
      panel.dispatchEvent(toggle);
    });
    expect(container.querySelector('a[href="#docs"]')).toHaveFocus();
  });
});

describe('#752: the accent buttons keep 4.5:1 on hover', () => {
  it('darkens the orange by 8% at most', () => {
    expect(src('src/components/store/store-ctas.tsx')).toContain(
      'hover:bg-[color-mix(in_oklab,var(--brand)_92%,black)]'
    );
    expect(src('src/components/product/product.css')).toContain(
      'color-mix(in oklab, var(--brand) 92%, black)'
    );
    expect(src('src/components/product/product.css')).not.toContain('88%');
  });
});

describe('#753: the smaller accessibility items', () => {
  it('names the "On this page" navigation', () => {
    expect(src('src/components/marketing/table-of-contents.tsx')).toMatch(
      /aria-labelledby="toc-title"[\s\S]*id="toc-title"/
    );
  });

  it('keeps the measured table a table when its rows stack', () => {
    const home = src('src/components/product/home-sections.tsx');
    for (const role of ['table', 'rowgroup', 'row', 'rowheader', 'cell'])
      expect(home).toContain(`role="${role}"`);
  });

  it('keeps the "Not this" list a list in Safari', () => {
    expect(src('src/components/product/home-sections.tsx')).toContain(
      '<ul role="list" aria-label="Not this" className="contents">'
    );
  });

  it('gives each gallery clip a pause button beside its link', async () => {
    const { fireEvent, screen } = await import('@testing-library/react');
    const { GalleryClipToggle } =
      await import('@/components/gallery/gallery-card-video');
    const { container } = render(
      <ul>
        <li data-gallery-card="">
          <GalleryClipToggle title="Launch reel" />
        </li>
      </ul>
    );
    const button = screen.getByRole('button', {
      name: 'Pause clip: Launch reel',
    });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('li')).toHaveAttribute('data-clip-paused');
    fireEvent.click(button);
    expect(container.querySelector('li')).not.toHaveAttribute(
      'data-clip-paused'
    );
    expect(src('src/components/gallery/gallery-card.tsx')).toMatch(
      /<\/Link>\s*<GalleryClipToggle/
    );
  });

  it('gives a gallery card with audio a sound button, one card at a time', async () => {
    const { fireEvent, screen } = await import('@testing-library/react');
    const { GallerySoundToggle } =
      await import('@/components/gallery/gallery-card-video');
    const { container } = render(
      <ul>
        <li data-gallery-card="">
          <GallerySoundToggle title="Launch reel" />
        </li>
        <li data-gallery-card="">
          <GallerySoundToggle title="Recipe reel" />
        </li>
      </ul>
    );
    const [first, second] = container.querySelectorAll('li');
    const a = screen.getByRole('button', { name: 'Sound: Launch reel' });
    const b = screen.getByRole('button', { name: 'Sound: Recipe reel' });
    expect(a).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(a);
    expect(a).toHaveAttribute('aria-pressed', 'true');
    expect(first).toHaveAttribute('data-sound-on');
    // Sound on another card turns this one's off.
    fireEvent.click(b);
    expect(b).toHaveAttribute('aria-pressed', 'true');
    expect(a).toHaveAttribute('aria-pressed', 'false');
    expect(first).not.toHaveAttribute('data-sound-on');
    expect(second).toHaveAttribute('data-sound-on');
    fireEvent.click(b);
    expect(b).toHaveAttribute('aria-pressed', 'false');
    expect(second).not.toHaveAttribute('data-sound-on');
    expect(src('src/components/gallery/gallery-card.tsx')).toMatch(
      /\{sound && <GallerySoundToggle title=\{reel\.title\} \/>\}/
    );
  });

  it('gives a reel with audio a sound button that unmutes it', async () => {
    const { fireEvent, screen } = await import('@testing-library/react');
    const { ReelVideo } = await import('@/components/product/reel-video');
    const source = {
      webm: '/r.webm',
      mp4: '/r.mp4',
      avif: '/r.avif',
      jpg: '/r.jpg',
      label: 'Reel',
    };
    const { container, unmount } = render(<ReelVideo sources={[source]} />);
    expect(screen.queryByRole('button', { name: 'Sound' })).toBeNull();
    unmount();
    const view = render(<ReelVideo sound sources={[source]} />);
    const video = view.container.querySelector('video')!;
    const button = screen.getByRole('button', { name: 'Sound' });
    expect(video.muted).toBe(true);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(video.muted).toBe(false);
    fireEvent.click(button);
    expect(video.muted).toBe(true);
    expect(container).toBeTruthy();
  });
});

describe('#754: success, warning and info colour icons, never text', () => {
  const files = (dir: string): string[] =>
    readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap(
      (e) =>
        e.isDirectory()
          ? files(`${dir}/${e.name}`)
          : /\.(tsx|ts|css)$/.test(e.name)
            ? [`${dir}/${e.name}`]
            : []
    );

  it('no stylesheet sets text in them', () => {
    for (const file of files('src').filter((f) => f.endsWith('.css')))
      expect(src(file), file).not.toMatch(
        /(^|[^-])color: var\(--(success|warning|info)\)/m
      );
  });

  it('a text-success, -warning or -info class sits only on an icon', () => {
    for (const file of files('src').filter(
      (f) => f.endsWith('.tsx') && !f.includes('__tests__')
    )) {
      for (const line of src(file).split('\n')) {
        if (!/\btext-(success|warning|info)\b/.test(line)) continue;
        expect(line.trim(), file).toMatch(/^<[A-Z]\w* className="[^"]*\bsize-/);
      }
    }
  });
});
