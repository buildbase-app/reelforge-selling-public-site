import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * Wherever the site names Remotion as an engine it also says RenderWeld is
 * not affiliated with or endorsed by Remotion, with no logo (studio issue
 * #785). On the Remotion notice the line is fixed text, so a console edit
 * of the `remotion-notice` block can't drop it.
 */

const LINE = 'RenderWeld is not affiliated with or endorsed by Remotion.';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('@/i18n/link', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
// A console block that replaced the whole notice text with something else.
vi.mock('@/lib/platform/blocks', () => ({
  getBlock: vi.fn().mockResolvedValue({
    slug: 'remotion-notice',
    source: 'buildbase',
    html: '<p>Edited in the console.</p>',
  }),
}));

import { REMOTION_NOT_AFFILIATED } from '@/lib/remotion';
import { RemotionNotice } from '@/components/remotion-notice';
import { Footnotes } from '@/components/product/home-sections';
import {
  PRODUCT_FACTS,
  buildLlmsFullTxt,
  buildLlmsTxt,
} from '@/lib/agent/content';

describe('Remotion not-affiliated line (studio issue #785)', () => {
  it('is the agreed sentence', () => {
    expect(REMOTION_NOT_AFFILIATED).toBe(LINE);
  });

  it('stays on the Remotion notice whatever the console block says', async () => {
    const { container } = render(await RemotionNotice({}));
    expect(container.textContent).toContain('Edited in the console.');
    const line = container.querySelector('[data-remotion-not-affiliated]');
    expect(line?.textContent).toBe(LINE);
    expect(container.querySelector('img, svg:not([aria-hidden])')).toBeNull();
  });

  it('follows the home footnote that names Remotion', () => {
    const { container } = render(<Footnotes />);
    const note = [...container.querySelectorAll('li')].find((li) =>
      li.textContent?.includes('remotion.dev/license')
    );
    expect(note?.textContent).toContain(LINE);
  });

  it('is in the text AI assistants read wherever Remotion is named', () => {
    const remotionFact = PRODUCT_FACTS.split('\n').find((l) =>
      l.includes('remotion.dev/license')
    );
    expect(remotionFact).toContain(LINE);
    expect(buildLlmsTxt()).toContain(LINE);
    const full = buildLlmsFullTxt();
    const note = full.split('\n').find((l) => l.startsWith('Remotion note:'));
    expect(note).toContain(LINE);
  });
});
