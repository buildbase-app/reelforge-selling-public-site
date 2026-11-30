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

describe('hero frames (studio issue #734)', () => {
  const css = src('src/components/product/product.css');
  /** Every `.rf-hero-frames { … }` rule, media queries included. */
  const rules = [...css.matchAll(/\.rf-hero-frames\s*\{([^}]*)\}/g)].map(
    (m) => m[1]
  );
  const px = (rule: string, prop: string) => {
    const m = rule.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+);`));
    return m ? m[1].trim() : null;
  };

  it('stay inside the hero card: no negative offsets', () => {
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules)
      for (const prop of ['top', 'right', 'bottom', 'left', 'inset']) {
        const value = px(rule, prop);
        if (value !== null) expect(value, prop).not.toMatch(/(^|\s)-/);
      }
  });

  it("leave room above for the far layer's parallax lift", () => {
    const lift = css.match(
      /@keyframes rf-par-far\s*\{[^}]*translate3d\(0,\s*-(\d+)px/
    );
    expect(lift).not.toBeNull();
    for (const rule of rules) {
      const top = px(rule, 'top');
      if (top !== null)
        expect(parseFloat(top)).toBeGreaterThanOrEqual(Number(lift![1]));
    }
  });
});

describe('hero frames clip (studio issue #734)', () => {
  it('draws the frames inside a clip the size of the card', () => {
    const css = src('src/components/product/product.css');
    const clip = css.match(/\.rf-hero-clip\s*\{([^}]*)\}/);
    expect(clip).not.toBeNull();
    expect(clip![1]).toMatch(/position:\s*absolute;/);
    expect(clip![1]).toMatch(/inset:\s*0;/);
    expect(clip![1]).toMatch(/overflow:\s*hidden;/);
    expect(css).toMatch(/\.rf-hero-art\s*\{[^}]*aspect-ratio:/);
  });

  it('wraps every frames layer in the clip, with and without the demo', () => {
    const hero = src('src/components/product/home-sections.tsx');
    const frames = hero.match(/className="rf-hero-frames rf-par-far"/g) ?? [];
    const wrapped =
      hero.match(
        /<div className="rf-hero-clip"[^>]*>\s*<div className="rf-hero-frames rf-par-far">/g
      ) ?? [];
    expect(frames.length).toBe(2);
    expect(wrapped.length).toBe(frames.length);
  });
});

describe('long links and code (studio issue #727)', () => {
  it('wrap inside FAQ answers and notices', () => {
    const md = src('src/components/content/markdown-html.tsx');
    expect(md).toContain('[overflow-wrap:anywhere]');
    expect(md).toContain('[&_code]:[overflow-wrap:anywhere]');
    expect(md).toContain('[&_pre_code]:[overflow-wrap:normal]');
    expect(src('src/components/remotion-notice.tsx')).toContain(
      'className="max-w-measure min-w-0"'
    );
  });
});

describe('FAQ rows (studio issue #728)', () => {
  it('show one marker and keep the hover inside the corners', () => {
    const faq = src('src/components/help/faq-section.tsx');
    expect(faq).toContain('overflow-hidden rounded-xl border');
    expect(faq).toContain('[&::-webkit-details-marker]:hidden');
  });
});

describe('contact fields (studio issue #729)', () => {
  it('share the input look and style the checkbox', () => {
    const form = src('src/components/contact/contact-form.tsx');
    expect(form).toContain("cn(inputClassName, 'h-auto min-h-24 py-2')");
    expect(form).toContain('mt-1 size-4');
    expect(src('src/components/ui/input.tsx')).toContain('dark:bg-input/30');
  });
});

describe('side margins (studio issue #730)', () => {
  it('are px-4 md:px-6 on every page frame', () => {
    for (const file of [
      'src/app/[locale]/(marketing)/feedback/page.tsx',
      'src/app/[locale]/(marketing)/blog/page.tsx',
      'src/app/[locale]/(marketing)/contact/page.tsx',
      'src/app/[locale]/(marketing)/help/page.tsx',
      'src/app/[locale]/(marketing)/changelog/page.tsx',
      'src/app/[locale]/(app)/(store)/signin/page.tsx',
      'src/components/marketing/legal-page.tsx',
      'src/components/site-footer.tsx',
    ])
      expect(src(file), file).toMatch(/"[^"]*\bpx-4\b[^"]*\bmd:px-6\b[^"]*"/);
  });
});

describe('phone header (studio issue #731)', () => {
  it('shows the same action on every page and keeps the theme toggle in the menu', () => {
    const slot = 'src/app/[locale]/(marketing)/@headerAction';
    for (const file of ['page.tsx', 'default.tsx', '[...rest]/page.tsx'])
      expect(src(`${slot}/${file}`), file).toContain('<HeaderAction');
    const header = src('src/components/home-header.tsx');
    expect(header).toContain(
      '<div className="flex max-sm:hidden">{themeToggle}</div>'
    );
    expect(header).toMatch(
      /sm:hidden">\s*<span[^>]*>\s*\{t\('theme.toggle'\)\}/
    );
    expect(header).not.toContain('group-has-[[data-header-cta]]');
  });
});

describe('mobile menu (studio issue #732)', () => {
  it('scrolls on a landscape phone', () => {
    const menu = src('src/components/site-menu.tsx');
    for (const cls of [
      'max-h-[calc(100dvh-var(--header-h))]',
      'overflow-y-auto',
      'overscroll-contain',
    ])
      expect(menu).toContain(cls);
  });
});

describe('header sign-in (studio issue #733)', () => {
  it('is never greyed out while the page loads', () => {
    const provider = src('src/components/auth/provider-auth-button.tsx');
    expect(provider).not.toMatch(/<Button variant="ghost" disabled/);
    expect(provider).toContain('queuedRef.current = true;');
    const lite = src('src/components/auth/lite-auth-button.tsx');
    expect(lite).not.toMatch(/disabled=\{state === 'idle'/);
  });
});
