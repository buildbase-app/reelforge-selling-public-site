import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

/**
 * Its own title and kept out of search, so a missing post never shows in
 * results as the blog or the home page (studio issue #701).
 */
export const metadata: Metadata = {
  title: 'Post not found',
  robots: { index: false, follow: false },
};

/** Translated on the server: the public pages have no intl provider. */
export default async function BlogNotFound() {
  const t = await getTranslations('errors');

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-32 text-center md:px-6">
      <p className="text-muted-foreground font-mono text-sm tabular-nums">
        404
      </p>
      <h1 className="text-foreground mt-3 text-3xl font-medium tracking-tight md:text-4xl">
        {t('blogNotFound.title')}
      </h1>
      <p className="text-muted-foreground mt-4 max-w-md text-base md:text-lg">
        {t('blogNotFound.description')}
      </p>
      <div className="mt-8 flex gap-4">
        <Link
          href="/blog"
          className="bg-brand text-brand-foreground hover:bg-brand/90 rounded-md px-5 py-2.5 text-sm font-medium transition-colors"
        >
          {t('blogNotFound.browseAll')}
        </Link>
        <Link
          href="/"
          className="border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 rounded-md border px-5 py-2.5 text-sm transition-colors"
        >
          {t('generic.goHome')}
        </Link>
      </div>
    </div>
  );
}
