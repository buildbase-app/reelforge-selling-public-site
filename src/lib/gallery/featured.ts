import featured from '@/data/featured.json';
import type { GalleryReel } from './model';

/** The hand-picked featured slugs, in order (src/data/featured.json). */
export const FEATURED_SLUGS: readonly string[] = featured.slugs;

/** How many reels the featured row shows at most. */
export const FEATURED_MAX = 5;

/** How many record-flagged reels stand in when no hand-picked one is live. */
const FALLBACK_MAX = 3;

/**
 * The featured reels (issue #189): the hand-picked slugs that are in the
 * gallery, in the listed order. `reels` is already the published reels that
 * meet the gallery bar, so a listed reel below it never shows. With none of
 * them live, the first reels whose record is marked featured stand in.
 */
export function pickFeatured(
  reels: GalleryReel[],
  slugs: readonly string[] = FEATURED_SLUGS
): GalleryReel[] {
  const bySlug = new Map(reels.map((r) => [r.slug, r]));
  const picked = [...new Set(slugs)]
    .map((s) => bySlug.get(s))
    .filter((r): r is GalleryReel => Boolean(r))
    .slice(0, FEATURED_MAX);
  if (picked.length > 0) return picked;
  return reels.filter((r) => r.featured).slice(0, FALLBACK_MAX);
}
