import { getTranslations } from 'next-intl/server';
import { Menu } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { SiteMenu } from '@/components/site-menu';
import { Link } from '@/i18n/link';
import { BrandLogo } from '@/components/brand-logo';
import { AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';

/**
 * The menu (studio issue #649): only pages with content. Gallery, Blog and
 * Changelog come back once they have some.
 */
const BASE_NAV_HREFS = ['/docs', '/pricing', '/agents', '/help'] as const;

type NavHref = (typeof BASE_NAV_HREFS)[number] | '/affiliate';

/** The affiliate program joins the menu once one is set (issue #185). */
const NAV_HREFS: readonly NavHref[] = AFFILIATE_PROGRAM_ID
  ? [...BASE_NAV_HREFS, '/affiliate']
  : BASE_NAV_HREFS;

interface HomeHeaderProps {
  title: string;
  /**
   * The sign-in / dashboard button: `LiteAuthButton` on provider-free pages,
   * `ProviderAuthButton` inside `SaaSProvider` (see MarketingShell).
   */
  auth: React.ReactNode;
  /**
   * The page's one primary action, at the right end of the header
   * (`HeaderCta`, from the `@headerAction` slot, on every public page); it
   * marks its link `data-header-cta`.
   */
  action?: React.ReactNode;
}

/**
 * The one header on every public page (studio issues #79 and #215): sticky,
 * on the solid page background, `--header-h` tall (globals.css), which is
 * also the page's `scroll-padding-top`. A server component: only
 * its buttons and the menu's close-on-click are client code.
 */
export async function HomeHeader({ title, auth, action }: HomeHeaderProps) {
  const t = await getTranslations('common');

  const NAV_LINK_KEYS: Record<NavHref, string> = {
    '/docs': t('footer.links.docs'),
    '/pricing': t('footer.links.pricing'),
    '/agents': t('footer.links.agents'),
    '/help': t('footer.links.help'),
    '/affiliate': t('footer.links.affiliate'),
  };

  const themeToggle = (
    <ThemeToggle
      labels={{
        toggle: t('theme.toggle'),
        light: t('theme.light'),
        dark: t('theme.dark'),
        system: t('theme.system'),
      }}
    />
  );

  return (
    <header className="group/header bg-background sticky top-0 z-50 flex h-(--header-h) items-center justify-between gap-4 border-b px-4 md:px-6">
      <div className="flex items-center gap-8">
        <Link
          href="/"
          className="text-foreground inline-flex min-h-11 items-center rounded-sm text-base sm:text-lg"
          aria-label={title}
        >
          <BrandLogo />
        </Link>
        <nav
          aria-label={t('nav.main')}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_HREFS.map((href) => (
            <Link
              key={href}
              href={href}
              className="text-muted-foreground hover:text-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            >
              {NAV_LINK_KEYS[href]}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <LanguageSwitcher label={t('language.select')} />
        {/* On a phone the toggle lives in the menu on every page, so the
            header is the same from page to page (studio issue #731). */}
        <div className="flex max-sm:hidden">{themeToggle}</div>
        {/* Tighter on a phone, so the header's action fits at 360 px. */}
        <div className="flex max-sm:[&>[data-slot=button]]:px-2.5">{auth}</div>
        {action}
        <SiteMenu
          label={t('nav.menu')}
          icon={<Menu className="size-5" aria-hidden />}
        >
          <nav
            aria-label={t('nav.mainMenu')}
            className="mx-auto flex max-w-[1200px] flex-col px-4 py-2 md:px-6"
          >
            {NAV_HREFS.map((href) => (
              <Link
                key={href}
                href={href}
                className="text-muted-foreground hover:text-foreground flex h-11 items-center text-base font-medium transition-colors"
              >
                {NAV_LINK_KEYS[href]}
              </Link>
            ))}
            <div className="flex h-11 items-center justify-between sm:hidden">
              <span className="text-muted-foreground text-base font-medium">
                {t('theme.toggle')}
              </span>
              {themeToggle}
            </div>
          </nav>
        </SiteMenu>
      </div>
    </header>
  );
}
