import type { MetadataRoute } from 'next';
import { siteUrl } from '@/env';
import { defaultLocale } from '@/i18n/config';
import { localeUrl } from '@/lib/i18n-url';
import { getGallery } from '@/lib/gallery';
import { getPosts } from '@/lib/blog/source';
import { cookies } from '@/content/pages/cookies';
import { licence } from '@/content/pages/licence';
import { licenceCommercial } from '@/content/pages/licence-commercial';
import { licencePersonal } from '@/content/pages/licence-personal';
import { privacy } from '@/content/pages/privacy';
import { refund } from '@/content/pages/refund';
import { terms } from '@/content/pages/terms';
import { AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';
import { AFFILIATE_TERMS_PATH } from '@/content/affiliate-facts';
import { getDocsSite } from '@/lib/docs/source';

/**
 * /sitemap.xml, built from the routes and the content this site serves
 * (replaces next-sitemap). Posts and release notes come from BuildBase Blogs
 * (src/lib/blog/source.ts), so a post published in the console is listed
 * once the `blog.*` webhook revalidates its `buildbase:blog` tag and this
 * path. English only for now, so there are no hreflang
 * alternates. `lastModified` is set only where a real date exists (a post's
 * date, a legal page's "last updated"); routes without one omit it rather
 * than claim a date. Never listed: /api, /dashboard (orders and keys, per buyer),
 * drafts, feeds.
 */

/**
 * Built per request: the docs and the posts come from BuildBase at runtime
 * (the build has no API token), through reads cached under the SDK's
 * `buildbase:doc*` and `buildbase:blog` tags, which the `doc.*` and `blog.*`
 * webhooks revalidate. A page or post published in the console is listed
 * without a deploy, and the request costs a cache lookup; a prerendered copy
 * would list nothing until its first revalidation.
 */
export const dynamic = 'force-dynamic';

const toIso = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const url = (path: string) => localeUrl(siteUrl, defaultLocale, path);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [reels, docsSite, posts, entries, ...legal] = await Promise.all([
    getGallery(),
    getDocsSite(),
    getPosts('blog'),
    getPosts('changelog'),
    licence.get(defaultLocale),
    refund.get(defaultLocale),
    privacy.get(defaultLocale),
    terms.get(defaultLocale),
    cookies.get(defaultLocale),
    licencePersonal.get(defaultLocale),
    licenceCommercial.get(defaultLocale),
  ]);

  const pages: MetadataRoute.Sitemap = [
    { url: url('/'), changeFrequency: 'weekly', priority: 1 },
    { url: url('/pricing'), changeFrequency: 'weekly', priority: 0.9 },
    { url: url('/agents'), changeFrequency: 'weekly', priority: 0.8 },
    // Left out while no reel meets the gallery bar: the page is noindex then.
    ...(reels.length > 0
      ? [
          {
            url: url('/gallery'),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
          },
        ]
      : []),
    { url: url('/help'), changeFrequency: 'weekly', priority: 0.7 },
    {
      url: url('/docs'),
      lastModified: latest(docsSite.nav.pages.map((p) => p.updatedAt)),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Blog and Changelog are left out while they have no posts (studio
    // issue #638), like the gallery above.
    ...(posts.length > 0
      ? [
          {
            url: url('/blog'),
            lastModified: toIso(posts[0]?.updated ?? posts[0]?.date),
            changeFrequency: 'weekly' as const,
            priority: 0.7,
          },
        ]
      : []),
    ...(entries.length > 0
      ? [
          {
            url: url('/changelog'),
            lastModified: toIso(entries[0]?.updated ?? entries[0]?.date),
            changeFrequency: 'weekly' as const,
            priority: 0.6,
          },
        ]
      : []),
    // The affiliate program, once one is set (issue #185).
    ...(AFFILIATE_PROGRAM_ID
      ? [
          {
            url: url('/affiliate'),
            changeFrequency: 'monthly' as const,
            priority: 0.5,
          },
          {
            url: url(AFFILIATE_TERMS_PATH),
            changeFrequency: 'yearly' as const,
            priority: 0.3,
          },
        ]
      : []),
    { url: url('/about'), changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/security'), changeFrequency: 'monthly', priority: 0.4 },
    { url: url('/methods'), changeFrequency: 'monthly', priority: 0.3 },
    { url: url('/contact'), changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/feedback'), changeFrequency: 'weekly', priority: 0.5 },
  ];

  const legalPaths = [
    '/licence',
    '/refund',
    '/privacy',
    '/terms',
    '/cookies',
    '/licence/personal',
    '/licence/commercial',
  ];
  const legalPages: MetadataRoute.Sitemap = legalPaths.map((path, i) => ({
    url: url(path),
    lastModified: toIso(legal[i]?.lastUpdated),
    changeFrequency: 'yearly',
    priority: 0.3,
  }));

  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: url(`/blog/${post.slug}`),
    lastModified: toIso(post.updated ?? post.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const entryPages: MetadataRoute.Sitemap = entries.map((entry) => ({
    url: url(`/changelog/${entry.slug}`),
    lastModified: toIso(entry.updated ?? entry.date),
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const docPages: MetadataRoute.Sitemap = docsSite.nav.pages.map((page) => ({
    url: url(page.href),
    lastModified: toIso(page.updatedAt ?? undefined),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const reelPages: MetadataRoute.Sitemap = reels.map((reel) => ({
    url: url(`/gallery/${reel.slug}`),
    lastModified: toIso(reel.renderedAt),
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [
    ...pages,
    ...reelPages,
    ...docPages,
    ...postPages,
    ...entryPages,
    ...legalPages,
  ].map((entry) => (entry.lastModified ? entry : omitUndefined(entry)));
}

function latest(values: Array<string | null>): string | undefined {
  const times = values
    .map((v) => (v ? new Date(v).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  return times.length ? new Date(Math.max(...times)).toISOString() : undefined;
}

function omitUndefined<T extends object>(entry: T): T {
  return Object.fromEntries(
    Object.entries(entry).filter(([, v]) => v !== undefined)
  ) as T;
}
