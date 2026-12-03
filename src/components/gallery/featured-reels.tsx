import type { CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/link';
import type { GalleryReel } from '@/lib/gallery/model';
import { GalleryCard } from './gallery-card';
import './gallery.css';

/**
 * The home page's best reels (issue #189): the hand-picked featured reels
 * from the gallery (`pickFeatured`), as the gallery shows them, each linking
 * to its page with the prompt and manifest. Served from the gallery media
 * host. With none live (none meets the gallery bar yet), it is left out.
 */
export function FeaturedReels({ reels }: { reels: GalleryReel[] }) {
  if (reels.length === 0) return null;
  return (
    <section
      id="best-reels"
      aria-labelledby="best-reels-title"
      className="gl w-full"
    >
      <div className="mx-auto max-w-[1200px] px-4 pt-8 pb-24 md:px-6 md:pb-32">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="max-w-[760px]">
            <h2 id="best-reels-title" className="rf-headline">
              The best of the gallery
            </h2>
            <p className="text-muted-foreground max-w-measure mt-5 text-lg text-pretty">
              Each one started as a prompt to an agent, which planned it and
              rendered it with RenderWeld over MCP. Open a reel to read the
              prompt and see what the render took.
            </p>
          </div>
          <Link href="/gallery" className="rf-link inline-flex items-center">
            See all reels in the gallery
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ul
          className="gl-featured mt-12"
          style={{ '--n': Math.max(reels.length, 3) } as CSSProperties}
        >
          {reels.map((r) => (
            <GalleryCard key={r.slug} reel={r} large />
          ))}
        </ul>
      </div>
    </section>
  );
}
