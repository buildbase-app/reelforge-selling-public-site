import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * The homepage story sections and the /agents page render their key
 * content, every footnote marker has its note, and none of it says
 * "open source".
 */

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));
vi.mock('@/i18n/link', () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock('next-intl/server', () => ({ setRequestLocale: vi.fn() }));
vi.mock('@/lib/platform/faqs', () => ({
  getFaqSection: vi.fn().mockResolvedValue({
    collection: 'agents-faq',
    source: 'default',
    items: [
      {
        id: 'which-agents',
        question: 'Which AI agents can drive RenderWeld?',
        html: '<p>Any MCP client.</p>',
        text: 'Any MCP client.',
      },
    ],
  }),
}));

import {
  AgentTranscript,
  ConnectAgent,
  Engines,
  EnterpriseStrip,
  FinalCta,
  Footnotes,
  Formats,
  Hero,
  HowItWorks,
  NumbersBand,
  Privacy,
  ReelGallery,
  ReelMarquee,
} from '@/components/product/home-sections';
import AgentsPage from '@/app/[locale]/(marketing)/agents/page';

// jsdom has no media playback.
Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
  configurable: true,
  value: vi.fn(),
});
Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  configurable: true,
  value: vi.fn().mockResolvedValue(undefined),
});
import { reels, toolCatalog } from '@/lib/agents/catalog';
import {
  agentsVideoSlugs,
  heroDemoShown,
  showcaseReels,
  transcriptReelShown,
} from '@/lib/gallery/showcase';
import { KEY_SCOPES } from '@/lib/agents/snippets';

function Home() {
  return (
    <div>
      <Hero heading="Your agent directs." ctas={<button>Join</button>} />
      <ReelMarquee />
      <Formats />
      <AgentTranscript />
      <HowItWorks />
      <ConnectAgent tabs={<div />} />
      <Engines />
      <ReelGallery />
      <NumbersBand />
      <Privacy />
      <EnterpriseStrip />
      <FinalCta ctas={<button>Join</button>} />
      <Footnotes />
    </div>
  );
}

function footnotesResolve(container: HTMLElement) {
  const refs = [...container.querySelectorAll('a[href^="#fn-"]')].map((a) =>
    a.getAttribute('href')
  );
  expect(refs.length).toBeGreaterThan(0);
  for (const ref of new Set(refs))
    expect(container.querySelector(ref!), ref!).not.toBeNull();
}

/** What each footnote is about: a marker must land on a note saying this. */
const NOTE_TOPICS: Record<number, RegExp> = {
  1: /No per-video fees/,
  2: /Render times/,
  3: /tool reference/,
  4: /Storage: local disk/,
  5: /Docker test/,
  6: /Docker on Linux/,
  7: /contact sheets/,
  8: /PERFORMANCE\.md|performance measurements/,
};

describe('footnote markers point to the matching note (#894)', () => {
  it('numbers the notes 1 to 8 in order, each about its own topic', () => {
    const { container } = render(<Footnotes />);
    for (const [n, topic] of Object.entries(NOTE_TOPICS)) {
      const li = container.querySelector(`li#fn-${n}`);
      // Note 2 is left out when no reel with render times is on the page.
      if (!li) {
        expect(Number(n)).toBe(2);
        continue;
      }
      expect(li.getAttribute('value')).toBe(n);
      expect(li.textContent, `note ${n}`).toMatch(topic);
    }
  });

  it('each marker sits next to the claim its note supports', () => {
    const cases: Array<[() => React.ReactElement, number, RegExp]> = [
      [() => <Hero heading="h" ctas={<span />} />, 1, /No per-video fees/],
      [() => <HowItWorks />, 6, /Run the server/],
      [() => <ConnectAgent tabs={<div />} />, 3, /tools/],
      [() => <Engines />, 1, /Remotion/],
      [() => <Formats />, 7, /variants|checked for overflow/],
      [() => <EnterpriseStrip />, 4, /Storage and database/],
      [() => <NumbersBand />, 8, /Measured|Load tests/],
    ];
    for (const [element, n, nearby] of cases) {
      const { container, unmount } = render(element());
      const marker = container.querySelector(`a[href="#fn-${n}"]`);
      expect(marker, `marker ${n}`).not.toBeNull();
      expect(
        marker!.closest('p, dt, h3, figcaption, li, div')?.textContent,
        `marker ${n}`
      ).toMatch(nearby);
      unmount();
    }
  });
});

describe('homepage sections', () => {
  it('shows the promise, the real reels and the tool count', () => {
    const { container } = render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Your agent directs.'
    );
    // The hero demo, the agent transcript's reel and the showcase rail
    // follow the gallery bar (studio issue #807).
    const showcased = showcaseReels();
    expect(container.querySelectorAll('video').length).toBe(
      (heroDemoShown() ? 1 : 0) +
        (transcriptReelShown() ? 1 : 0) +
        showcased.length
    );
    for (const reel of showcased)
      expect(container.textContent).toContain(reel.prompt);
    expect(container.textContent).toContain(String(toolCatalog.count));
    for (const engine of [
      'Remotion',
      'Motion Canvas',
      'HTML and CSS',
      'HyperFrames',
    ])
      expect(
        screen.getByRole('heading', { level: 3, name: new RegExp(engine) })
      ).toBeInTheDocument();
  });

  it('#880: the four-engine heading says Remotion needs its own licence', () => {
    const { container } = render(<Engines />);
    expect(container.textContent).toContain('Four engines');
    expect(container.textContent).toContain(
      "Remotion needs your own Remotion licence where Remotion's terms require one"
    );
  });

  it('#882: install steps use the owner scope and name only Docker Hub', () => {
    const { container } = render(<HowItWorks state="none" />);
    const text = container.textContent ?? '';
    expect(text).toContain('--scopes owner');
    expect(text).not.toContain('--scopes admin');
    expect(text).toContain('renderweld/renderweld');
    expect(text).toContain('Docker Hub');
    expect(text).not.toMatch(/ghcr|git clone|build from source|github\.com/i);
  });

  it('plays reels muted, inline, with a pause control and a text alternative', () => {
    // With the players on, whatever the gallery bar shows today.
    const { container } = render(
      <>
        <Hero heading="Your agent directs." ctas={null} showDemo />
        <AgentTranscript showReel />
      </>
    );
    const players = container.querySelectorAll('video');
    for (const video of players) {
      expect(video.muted).toBe(true);
      expect(video).toHaveAttribute('playsinline');
      expect(video.getAttribute('aria-label')).toMatch(
        /On screen: |scripted session/
      );
    }
    expect(
      screen.getAllByRole('button', { name: /Play reel|Pause reel/ })
    ).toHaveLength(players.length);
  });

  it('hides the hero session while it is below the gallery bar', () => {
    expect(heroDemoShown()).toBe(false);
    const { container } = render(
      <Hero heading="Your agent directs." ctas={<button>Join</button>} />
    );
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('figure')).toBeNull();
    expect(container.querySelector('code')).toHaveTextContent(
      'make a 9-second reel that mixes all four engines'
    );
  });

  it('shows the scripted agent session in the hero, labelled as scripted, with the prompt as a chip', () => {
    const { container } = render(
      <Hero
        heading="Your agent directs."
        ctas={<button>Join</button>}
        showDemo
      />
    );
    const video = container.querySelector('video')!;
    expect(video).not.toHaveAttribute('autoplay');
    expect(video.getAttribute('aria-label')).toMatch(
      /scripted session against a real RenderWeld/
    );
    expect(container.querySelector('figcaption')).toHaveTextContent(
      /a script plays the agent/
    );
    for (const source of video.querySelectorAll('source'))
      expect(source.getAttribute('src')).toMatch(/^\/walkthroughs\//);
    const poster = container.querySelector('picture img')!;
    expect(poster).toHaveAttribute('fetchpriority', 'high');
    expect(poster).toHaveAttribute('loading', 'eager');
    expect(container.querySelector('code')).toHaveTextContent(
      'make a 9-second reel that mixes all four engines'
    );
  });

  it('draws the formats guide sizes to scale, welded at every joint', () => {
    const { container } = render(<Formats />);
    for (const size of [
      '1080×1920',
      '1080×1350',
      '1080×1080',
      '1920×1080',
      '2560×1080',
    ])
      expect(container.textContent).toContain(size);
    // One row of five on wide screens, rows of three and two on phones:
    // a weld at each of the 4 + 2 + 1 joints.
    expect(container.querySelectorAll('.rf-frame-weld')).toHaveLength(7);
    for (const format of ['ProRes', 'WebM', 'GIF', 'PNG sequence', 'WAV'])
      expect(container.textContent).toContain(format);
  });

  it('never shows the old product name', () => {
    const { container } = render(<Home />);
    expect(container.textContent).not.toMatch(/Formerly ReelForge/i);
    expect(
      container.querySelector('a[href$="renamed-from-reelforge.md"]')
    ).toBeNull();
  });

  it('names the product, not "the studio", and every note has its marker', () => {
    // Studio issues #625 (S1), #617 (N3), #633 (P5), #641 (P13), #642 (P14).
    const { container } = render(<Home />);
    expect(container.textContent).not.toMatch(
      /the studio(&apos;|')s|ReelForge/
    );
    expect(container.textContent).toContain(
      'This is the sequence your agent follows'
    );
    const notes = [...container.querySelectorAll('li[id^="fn-"]')];
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes)
      expect(
        container.querySelector(`a[href="#${note.id}"]`),
        `marker for ${note.id}`
      ).not.toBeNull();
    // No reel meets the gallery bar here, so the render-time note goes too.
    expect(transcriptReelShown()).toBe(false);
    expect(showcaseReels()).toHaveLength(0);
    expect(container.querySelector('#fn-2')).toBeNull();
    expect(container.textContent).toContain(
      "Counted from RenderWeld's tool reference on 1 December 2026."
    );
    for (const button of screen.queryAllByRole('button', {
      name: /^Copy the prompt for: /,
    }))
      expect(button.getAttribute('aria-label')).not.toMatch(/reel reel/);
  });

  it('gives every measured number its conditions', () => {
    const { container } = render(<NumbersBand />);
    expect(container.textContent).toMatch(/Lower bounds from a shared/);
    expect(container.textContent).toMatch(/Not measured yet/);
  });

  it('lists the MCP calls that made the hero reel, in order', () => {
    render(<AgentTranscript />);
    const list = screen.getByRole('list', { name: 'MCP calls, in order' });
    const text = within(list)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(text.some((t) => t?.includes('render_project'))).toBe(true);
    expect(text.at(-1)).toContain('get_render_output');
  });

  it('shows the transcript reel only when it meets the gallery bar', () => {
    expect(transcriptReelShown()).toBe(false);
    const hidden = render(<AgentTranscript />);
    expect(hidden.container.querySelector('video')).toBeNull();
    expect(hidden.container.textContent).toContain(
      'We sent the calls below from a script'
    );
    hidden.unmount();
    const shown = render(<AgentTranscript showReel />);
    expect(shown.container.querySelector('video')).not.toBeNull();
    expect(shown.container.textContent).toContain(
      'The calls below made the reel on the right'
    );
  });

  it('resolves every footnote marker', () => {
    const { container } = render(<Home />);
    footnotesResolve(container);
  });

  it('never says "open source" and keeps Personal-first copy', () => {
    const { container } = render(<Home />);
    expect(container.textContent).not.toMatch(/open[\s_-]*source/i);
    expect(container.textContent).toMatch(/Free for personal use/);
  });
});

describe('/agents', () => {
  it('renders the tabs, the cookbook, every tool and the FAQ', async () => {
    const page = await AgentsPage({
      params: Promise.resolve({ locale: 'en' }),
    });
    const { container } = render(page);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Connect your AI agent in one step'
    );
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    for (const reel of reels)
      expect(container.textContent).toContain(reel.prompt);
    for (const group of toolCatalog.groups)
      for (const tool of group.tools)
        expect(
          screen.getByText(tool.name, { selector: 'code' })
        ).toBeInTheDocument();
    expect(container.textContent).toContain(
      'Which AI agents can drive RenderWeld?'
    );
    expect(container.textContent).not.toMatch(/open[\s_-]*source/i);
    footnotesResolve(container);
  });

  it('shows a cookbook video only for a reel that meets the gallery bar', async () => {
    const page = await AgentsPage({
      params: Promise.resolve({ locale: 'en' }),
    });
    const { container } = render(page);
    const shown = agentsVideoSlugs();
    expect(container.querySelectorAll('video').length).toBe(shown.size);
    if (shown.size === 0) {
      expect(container.querySelector('#fn-1')).toBeNull();
      expect(container.querySelector('a[href="#fn-1"]')).toBeNull();
    }
  });

  it('uses the product name, one scope list and plain notes', async () => {
    const page = await AgentsPage({
      params: Promise.resolve({ locale: 'en' }),
    });
    const { container } = render(page);
    const text = container.textContent ?? '';
    for (const scope of KEY_SCOPES) expect(text).toContain(scope.what);
    expect(KEY_SCOPES.map((s) => s.scope)).toEqual([
      'read',
      'write',
      'render',
      'approve',
      'admin',
      'owner',
    ]);
    expect(text).toContain("Haven't installed RenderWeld yet?");
    expect(text).toContain('RenderWeld only listens on this computer');
    expect(text).toContain('Tool names may change before version 1.0');
    // Note 1 (render times) shows only with a cookbook video.
    if (agentsVideoSlugs().size > 0)
      expect(text).toMatch(
        /one run each on\s+5 December 2026 with\s+RenderWeld \S+ \(release image\)/
      );
    expect(text).toContain('Every REST endpoint has a matching MCP tool');
    expect(text).not.toMatch(/\bthe studio\b|experimental until/i);
  });
});

/**
 * Buy-related sentences follow the same sale state as the buttons (studio
 * issue #553): with nothing listed nothing says buy or claim, and no copy
 * mentions a waitlist.
 */
describe('buy copy follows the sale state', () => {
  it('points to the prices, with no waitlist, while the store lists nothing', () => {
    const { container } = render(
      <>
        <HowItWorks state="none" />
        <FinalCta state="none" ctas={<button>Join</button>} />
      </>
    );
    expect(container.textContent).toContain('on the pricing page');
    expect(container.textContent).not.toMatch(/waitlist|on sale soon/i);
    expect(container.textContent).not.toMatch(/\bbuy\b|claim/i);
  });

  it('offers only the free key while only it is published', () => {
    const { container } = render(
      <>
        <HowItWorks state="free" />
        <FinalCta state="free" ctas={<button>Get</button>} />
      </>
    );
    expect(container.textContent).toContain('Claim the free Personal key');
    expect(container.textContent).toContain('Commercial keys go on sale soon');
    expect(container.textContent).not.toMatch(/\bbuy\b/i);
  });

  it('says buy once a paid licence is on sale', () => {
    const { container } = render(<HowItWorks state="paid" />);
    expect(container.textContent).toContain('or buy a Commercial key');
  });
});
