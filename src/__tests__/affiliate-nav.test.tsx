import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The affiliate program is in the header menu and the footer once a
 * program is set, and nowhere before (issue #185).
 */

const program = vi.hoisted(() => ({ id: undefined as string | undefined }));

vi.mock('@/lib/store/affiliate', () => ({
  get AFFILIATE_PROGRAM_ID() {
    return program.id;
  },
  AFFILIATE_PATH: '/dashboard/affiliate',
}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('next-intl/server', () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock('@/i18n/link', () => ({
  Link: ({
    href,
    children,
    ...props
  }: { href: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('@/components/theme-toggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/language-switcher', () => ({
  LanguageSwitcher: () => null,
}));
vi.mock('@/components/brand-logo', () => ({ BrandLogo: () => null }));
vi.mock('@/components/tracking/cookie-settings-button', () => ({
  CookieSettingsButton: () => null,
}));
vi.mock('@/components/site-menu', () => ({
  SiteMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-site-menu>{children}</div>
  ),
}));

async function renderNav() {
  vi.resetModules();
  const { HomeHeader } = await import('@/components/home-header');
  const { SiteFooter } = await import('@/components/site-footer');
  const header = await HomeHeader({ title: 'RenderWeld', auth: null });
  const footer = await SiteFooter({ title: 'RenderWeld' });
  return render(
    <>
      {header}
      {footer}
    </>
  );
}

function affiliateLinks(root: HTMLElement) {
  return {
    headerBar: root.querySelectorAll(
      'nav[aria-label="nav.main"] a[href="/affiliate"]'
    ).length,
    headerMenu: root.querySelectorAll('[data-site-menu] a[href="/affiliate"]')
      .length,
    footer: root.querySelectorAll('footer a[href="/affiliate"]').length,
  };
}

describe('affiliate program in the header and footer', () => {
  afterEach(() => {
    program.id = undefined;
  });

  it('is listed in the header bar, the header menu and the footer once set', async () => {
    program.id = 'prog_123';
    const { container } = await renderNav();
    expect(affiliateLinks(container)).toEqual({
      headerBar: 1,
      headerMenu: 1,
      footer: 1,
    });
  });

  it('is nowhere while no program is set', async () => {
    const { container } = await renderNav();
    expect(affiliateLinks(container)).toEqual({
      headerBar: 0,
      headerMenu: 0,
      footer: 0,
    });
  });
});
