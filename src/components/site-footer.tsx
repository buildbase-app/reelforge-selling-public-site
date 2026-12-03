import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { siteConfig } from '@/config/site';
import { BrandLogo } from '@/components/brand-logo';
import { CookieSettingsButton } from '@/components/tracking/cookie-settings-button';
import { AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';

/**
 * The official "Built with BuildBase" badge (https://www.buildbase.app/badges).
 * The artwork is linked, never copied, so it stays current. The link carries
 * every tracking parameter the badges page documents: `utm_source` and
 * `utm_medium` as the snippet sets them, plus our campaign, placement and
 * referral code, so BuildBase can attribute visits from this site.
 */
const BUILDBASE_BADGE = {
  href: `https://www.buildbase.app/?${new URLSearchParams({
    utm_source: 'badge',
    utm_medium: 'built-with',
    utm_campaign: 'renderweld',
    utm_content: 'site-footer',
    ref: 'renderweld',
  })}`,
  light: 'https://www.buildbase.app/badge/v1/built-with-light.svg',
  dark: 'https://www.buildbase.app/badge/v1/built-with-dark.svg',
  alt: 'Built with BuildBase',
  width: 144,
  height: 48,
} as const;

interface SiteFooterProps {
  title: string;
  /**
   * Whether the visitor has a session cookie (read by `MarketingShell`).
   * The Dashboard link shows only then: signed out, it only sends people to
   * the sign-in page (studio issue #700).
   */
  signedIn?: boolean;
}

export async function SiteFooter({ title, signedIn = false }: SiteFooterProps) {
  const t = await getTranslations('common');
  const year = new Date().getFullYear();

  const footerLinks = [
    {
      section: t('footer.sections.product'),
      links: [
        // Gallery and Blog come back once they have content (studio issue
        // #649). The changelog has customer release notes (#647).
        { label: t('footer.links.pricing'), href: '/pricing' },
        { label: t('footer.links.agents'), href: '/agents' },
        { label: t('footer.links.changelog'), href: '/changelog' },
        // Only once an affiliate program is set (issue #185).
        ...(AFFILIATE_PROGRAM_ID
          ? [{ label: t('footer.links.affiliate'), href: '/affiliate' }]
          : []),
        ...(signedIn
          ? [{ label: t('footer.links.dashboard'), href: '/dashboard' }]
          : []),
      ],
    },
    {
      section: t('footer.sections.resources'),
      links: [
        { label: t('footer.links.docs'), href: '/docs' },
        { label: t('footer.links.help'), href: '/help' },
        { label: t('footer.links.about'), href: '/about' },
        { label: t('footer.links.security'), href: '/security' },
        { label: t('footer.links.feedback'), href: '/feedback' },
        { label: t('footer.links.contact'), href: '/contact' },
      ],
    },
    {
      section: t('footer.sections.legal'),
      links: [
        { label: t('footer.links.licence'), href: '/licence' },
        { label: t('footer.links.refund'), href: '/refund' },
        { label: t('footer.links.privacy'), href: '/privacy' },
        { label: t('footer.links.terms'), href: '/terms' },
        { label: t('footer.links.cookies'), href: '/cookies' },
      ],
    },
  ];

  return (
    <footer className="bg-background w-full border-t">
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand column */}
          <div className="col-span-1 flex flex-col gap-4">
            <Link
              href="/"
              className="text-foreground inline-flex min-h-11 items-center self-start text-lg"
              aria-label={title}
            >
              <BrandLogo />
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t('footer.tagline')}
            </p>
            {/* Light and dark files rather than the "auto" one: auto follows
                the system theme, and this site has its own theme toggle.
                `rel` leaves out `noreferrer` so the referral is counted. */}
            <a
              href={BUILDBASE_BADGE.href}
              target="_blank"
              rel="noopener"
              className="self-start rounded-[10px] transition-opacity hover:opacity-85"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BUILDBASE_BADGE.light}
                alt={BUILDBASE_BADGE.alt}
                width={BUILDBASE_BADGE.width}
                height={BUILDBASE_BADGE.height}
                loading="lazy"
                decoding="async"
                className="dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BUILDBASE_BADGE.dark}
                alt={BUILDBASE_BADGE.alt}
                width={BUILDBASE_BADGE.width}
                height={BUILDBASE_BADGE.height}
                loading="lazy"
                decoding="async"
                className="hidden dark:block"
              />
            </a>
          </div>

          {/* Link columns */}
          {footerLinks.map(({ section, links }) => (
            <div key={section} className="flex flex-col gap-3">
              <h2 className="text-foreground text-sm font-medium">{section}</h2>
              <ul className="flex flex-col gap-2">
                {links.map((link) => (
                  <li key={link.href}>
                    {/^https?:\/\//.test(link.href) ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
                {section === t('footer.sections.legal') && (
                  <li>
                    <CookieSettingsButton
                      label={t('footer.links.cookieSettings')}
                    />
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row">
          <p className="text-muted-foreground text-xs">
            © {year} {siteConfig.company.legalName}.{' '}
            {t('footer.productOf', {
              product: title,
              company: siteConfig.company.legalName,
            })}
            .
          </p>
          <div className="flex items-center gap-3">
            <LanguageSwitcher label={t('language.select')} />
            <ThemeToggle
              labels={{
                toggle: t('theme.toggle'),
                light: t('theme.light'),
                dark: t('theme.dark'),
                system: t('theme.system'),
              }}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
