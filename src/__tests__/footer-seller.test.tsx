import { render, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import en from '@/i18n/messages/en';
import { siteConfig } from '@/config/site';

/**
 * The footer names the seller, not the platform (studio issue #578), and
 * buyer copy names BuildBase only where the buyer must act on it.
 */

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
}));
vi.mock('@/i18n/link', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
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

import { SiteFooter } from '@/components/site-footer';

describe('footer seller line', () => {
  it('names Jagodana LLC as the seller', async () => {
    render(await SiteFooter({ title: 'RenderWeld' }));
    const year = new Date().getFullYear();
    expect(siteConfig.company.legalName).toBe('Jagodana LLC');
    expect(document.body.textContent).toContain(
      `© ${year} Jagodana LLC. RenderWeld is a product of Jagodana LLC.`
    );
  });

  it('shows the official BuildBase badge with tracking parameters (#187)', async () => {
    render(await SiteFooter({ title: 'RenderWeld' }));
    const imgs = [
      ...document.querySelectorAll<HTMLImageElement>(
        'img[alt="Built with BuildBase"]'
      ),
    ];
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual([
      'https://www.buildbase.app/badge/v1/built-with-light.svg',
      'https://www.buildbase.app/badge/v1/built-with-dark.svg',
    ]);
    for (const img of imgs) {
      expect(img).toHaveAttribute('width', '144');
      expect(img).toHaveAttribute('height', '48');
    }
    const link = imgs[0].closest('a')!;
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
    const url = new URL(link.getAttribute('href')!);
    expect(url.origin).toBe('https://www.buildbase.app');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      utm_source: 'badge',
      utm_medium: 'built-with',
      utm_campaign: 'renderweld',
      utm_content: 'site-footer',
      ref: 'renderweld',
    });
  });

  it('uses the plain tagline and link labels (studio issues #649 to #654)', async () => {
    render(await SiteFooter({ title: 'RenderWeld' }));
    const text = document.body.textContent ?? '';
    expect(text).toContain(
      'Your AI agent plans the video. RenderWeld renders it on your own server. Free for personal use; pay once for commercial use.'
    );
    for (const label of [
      'Connect your agent',
      'Licence terms',
      'Privacy policy',
      'Terms of service',
      'Cookie policy',
      'Refund policy',
    ])
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    for (const href of ['/gallery', '/blog'])
      expect(document.querySelector(`a[href="${href}"]`)).toBeNull();
    // The changelog is back in the footer (studio issue #647).
    expect(screen.getByRole('link', { name: 'Changelog' })).toHaveAttribute(
      'href',
      '/changelog'
    );
    // Buyers install the Docker image: the footer never points at the source.
    expect(screen.queryByRole('link', { name: 'Source code' })).toBeNull();
    expect(document.querySelector('a[href*="github.com"]')).toBeNull();
  });

  it('shows the Dashboard link only to signed-in visitors (studio issue #700)', async () => {
    const { unmount } = render(await SiteFooter({ title: 'RenderWeld' }));
    expect(document.querySelector('a[href="/dashboard"]')).toBeNull();
    unmount();
    render(await SiteFooter({ title: 'RenderWeld', signedIn: true }));
    expect(document.querySelector('a[href="/dashboard"]')).not.toBeNull();
  });
});
