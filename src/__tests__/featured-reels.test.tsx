import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import featured from '@/data/featured.json';
import { FEATURED_MAX, pickFeatured } from '@/lib/gallery/featured';
import { toReels, type GalleryRecordData } from '@/lib/gallery/model';
import { FeaturedReels } from '@/components/gallery/featured-reels';

/**
 * The hand-picked featured reels (issue #189): src/data/featured.json picks
 * them and their order for /gallery and the home page; a pick shows only
 * while its record is published and meets the gallery bar (studio #807).
 */

function record(
  slug: string,
  extra: Partial<GalleryRecordData> = {}
): { data: GalleryRecordData } {
  return {
    data: {
      slug,
      title: `Reel ${slug}`,
      category: 'How it works',
      engines: ['hyperframes'],
      durationSeconds: 28,
      renderSeconds: 240,
      posterPath: `gallery/${slug}/poster.0123456789ab.jpg`,
      mp4Path: `gallery/${slug}/${slug}.0123456789ab.mp4`,
      status: 'published',
      featured: false,
      order: 10,
      htmlComponents: 1200,
      animations: 1500,
      soundEffects: 12,
      music: true,
      ...extra,
    },
  };
}

const reels = (...records: { data: GalleryRecordData }[]) =>
  toReels(records, { base: 'https://media.renderweld.com' });

describe('pickFeatured', () => {
  it('returns the listed reels in the listed order, not gallery order', () => {
    const all = reels(
      record('a', { order: 1 }),
      record('b', { order: 2 }),
      record('c', { order: 3, featured: true })
    );
    expect(pickFeatured(all, ['c', 'a']).map((r) => r.slug)).toEqual([
      'c',
      'a',
    ]);
  });

  it('skips listed reels that are missing, hidden or below the bar', () => {
    const all = reels(
      record('live'),
      record('draft', { status: 'draft' }),
      record('quiet', { soundEffects: 0 })
    );
    expect(
      pickFeatured(all, ['gone', 'draft', 'quiet', 'live']).map((r) => r.slug)
    ).toEqual(['live']);
  });

  it(`shows at most ${FEATURED_MAX} and ignores repeats`, () => {
    const slugs = ['a', 'a', 'b', 'c', 'd', 'e', 'f'];
    const all = reels(...['a', 'b', 'c', 'd', 'e', 'f'].map((s) => record(s)));
    expect(pickFeatured(all, slugs).map((r) => r.slug)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
  });

  it('falls back to three records marked featured when no pick is live', () => {
    const all = reels(
      ...['a', 'b', 'c', 'd'].map((s, i) =>
        record(s, { featured: true, order: i })
      ),
      record('plain')
    );
    expect(pickFeatured(all, ['gone']).map((r) => r.slug)).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(pickFeatured([], ['gone'])).toEqual([]);
  });

  it('lists the five flagship explainers, each a valid slug, once', () => {
    expect(featured.slugs).toEqual([
      'how-a-plane-flies',
      'how-a-rocket-reaches-orbit',
      'your-heart-never-stops',
      'how-small-is-earth',
      'how-a-mechanical-watch-works',
    ]);
    expect(new Set(featured.slugs).size).toBe(featured.slugs.length);
  });
});

describe('FeaturedReels on the home page', () => {
  it('is left out while no featured reel is live', () => {
    expect(renderToStaticMarkup(<FeaturedReels reels={[]} />)).toBe('');
  });

  it('links each reel to its gallery page and plays it from the media host', () => {
    const html = renderToStaticMarkup(
      <FeaturedReels reels={reels(record('how-a-plane-flies'))} />
    );
    expect(html).toContain('href="/gallery/how-a-plane-flies"');
    expect(html).toContain(
      'https://media.renderweld.com/gallery/how-a-plane-flies/poster.0123456789ab.jpg'
    );
    expect(html).toContain('href="/gallery"');
  });
});
