import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArticleHtml } from '@/components/content/article-html';
import { BreadcrumbJsonLd } from '@/components/seo/json-ld';
import type {
  LegalPageContent,
  PageContentLoader,
} from '@/content/pages/page-loader';
import type { Locale } from '@/i18n/config';
import { renderRichText } from '@/lib/content/rich-text';
import { formatLongDay } from '@/lib/format';

/**
 * A legal page: header, draft note when pending review, Markdown body. The
 * header reads "Effective 30 November 2026 · Last updated 30 November 2026",
 * or only the last-updated part while the page has no effective date.
 */
export async function LegalPage<T extends LegalPageContent>({
  locale,
  path,
  loader,
}: {
  locale: string;
  path: string;
  loader: PageContentLoader<T>;
}) {
  setRequestLocale(locale);
  const [content, t] = await Promise.all([
    loader.get(locale as Locale),
    getTranslations({ locale, namespace: 'common' }),
  ]);

  if (!content) notFound();
  const { html } = await renderRichText(content.body);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6 md:py-24">
      <BreadcrumbJsonLd items={[{ name: content.heroTitle, url: path }]} />
      {content.pendingReview && (
        <DraftNotice
          date={formatLongDay(content.lastUpdated, locale)}
          label={t('pages.draft')}
        />
      )}
      <header className="mb-12">
        <p className="text-muted-foreground text-sm font-medium">
          {content.heroEyebrow}
        </p>
        <h1 className="text-foreground mt-3 text-3xl font-medium tracking-tight md:text-5xl">
          {content.heroTitle}
        </h1>
        <p className="text-muted-foreground mt-4 text-base md:text-lg">
          {content.heroDescription}
        </p>
        <p className="text-muted-foreground mt-2 text-sm">
          {content.effectiveDate && (
            <>
              {t('pages.effective')}{' '}
              {formatLongDay(content.effectiveDate, locale)} ·{' '}
            </>
          )}
          {t('pages.lastUpdated')} {formatLongDay(content.lastUpdated, locale)}
        </p>
        <NotYetInEffect
          date={content.effectiveDate}
          draft={content.pendingReview}
          notYet={t('pages.notYetInEffect')}
        />
      </header>

      <ArticleHtml html={html} />
    </div>
  );
}

/** The small "Draft – pending review" note on legal pages not yet reviewed. */
export function DraftNotice({ date, label }: { date: string; label: string }) {
  return (
    <p
      role="note"
      className="mb-8 inline-flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300"
    >
      {label} · {date}
    </p>
  );
}

/**
 * A draft with no effective date says it is not yet in effect (studio issue
 * #716); the date itself, once set, is in the header line above.
 */
export function NotYetInEffect({
  date,
  draft,
  notYet,
}: {
  date?: string;
  draft?: boolean;
  notYet: string;
}) {
  if (date || !draft) return null;
  return (
    <p className="text-muted-foreground mt-1 text-sm" data-effective-date>
      {notYet}
    </p>
  );
}
