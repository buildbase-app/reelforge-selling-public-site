import 'server-only';
import {
  renderRichText,
  type RenderedRichText,
  type RichTextHeading,
} from '@/lib/content/rich-text';

/**
 * Docs pages: the shared long-form renderer (src/lib/content/rich-text.ts,
 * sanitised, highlighted, with heading links and callouts) plus a Copy
 * button per code block, wired by `<CopyCodeButtons>` (client).
 */

export { CODE_THEMES } from '@/lib/content/rich-text';
export type DocHeading = RichTextHeading;
export type RenderedDoc = RenderedRichText;

/**
 * A leading YAML front-matter block (`---` ... `---`) is page metadata, not
 * content: drop it so it is not shown as text (studio issue #889).
 */
export function stripFrontMatter(markdown: string): string {
  return markdown.replace(
    /^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/,
    ''
  );
}

export function renderDocMarkdown(
  markdown: string | null | undefined
): Promise<RenderedDoc> {
  return renderRichText(stripFrontMatter(markdown ?? ''), {
    copyButtons: true,
  });
}
