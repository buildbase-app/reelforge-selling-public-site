import 'server-only';
import { REMOTION_CHECKED_ON } from '@/content/legal-facts';
import { CONTENT_BLOCKS, getRichContent } from '@/lib/platform/content';
import { renderMarkdown, type RenderedMarkdown } from '@/lib/platform/markdown';

/**
 * Content blocks edited in the console (Content, Content blocks), rendered
 * from Markdown with the shared sanitiser. Each block has a local fallback:
 * the text the site showed before the block existed, or nothing where the
 * site showed nothing.
 */

export type BlockKey = keyof typeof CONTENT_BLOCKS;

export interface BlockData extends RenderedMarkdown {
  slug: string;
  source: 'buildbase' | 'default';
}

/** Markdown fallbacks; `null` means "show nothing" until the block exists. */
export const DEFAULT_BLOCKS: Record<BlockKey, string | null> = {
  // There was no announcement bar before; it appears once the block exists.
  announcementBar: null,
  remotionNotice:
    `RenderWeld does not include Remotion. The Remotion engine is an optional add-on that you install with your own Remotion licence. When we last checked, on ${REMOTION_CHECKED_ON}, Remotion was free for individuals and companies of up to 3 people; larger companies need a Remotion company licence. Check [remotion.dev/license](https://www.remotion.dev/license). Motion Canvas, HTML and HyperFrames scenes need no Remotion licence.`,
};

/** A block from BuildBase, or its fallback, or null when there is neither. */
export async function getBlock(key: BlockKey): Promise<BlockData | null> {
  const slug = CONTENT_BLOCKS[key];
  const remote = await getRichContent(slug);
  if (remote?.content?.trim()) {
    const rendered = renderMarkdown(remote.content);
    if (rendered.html) return { slug, source: 'buildbase', ...rendered };
  }
  const fallback = DEFAULT_BLOCKS[key];
  if (!fallback) return null;
  return { slug, source: 'default', ...renderMarkdown(fallback) };
}
