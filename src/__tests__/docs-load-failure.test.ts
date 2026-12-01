import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * /docs tells "could not be read" apart from "read and empty" (studio
 * issue #637): the loader flags the first, and the page says the docs
 * couldn't be loaded instead of naming a missing token.
 */

vi.mock('server-only', () => ({}));
vi.mock('react', async (orig) => ({
  ...(await orig<typeof import('react')>()),
  cache: <T>(fn: T) => fn,
}));
let client: unknown = null;
vi.mock('@/lib/platform/content', () => ({
  contentClient: () => client,
}));

const log = vi.hoisted(() => ({
  debug: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock('@/lib/logger', () => ({ logger: log }));

import { getDocPage, getDocsSite } from '@/lib/docs/source';

beforeEach(() => {
  client = null;
  vi.clearAllMocks();
});

describe('getDocsSite', () => {
  it('flags the site as unreadable without a content token', async () => {
    const site = await getDocsSite();
    expect(site.failed).toBe(true);
    expect(site.nav.pages).toEqual([]);
  });

  it('flags the site as unreadable when BuildBase does not answer', async () => {
    client = {
      docs: {
        tree: async () => {
          throw new Error('fetch failed');
        },
        list: async () => {
          throw new Error('fetch failed');
        },
      },
    };
    expect((await getDocsSite()).failed).toBe(true);
  });

  it('logs a failed load at warn level with the reason (#881)', async () => {
    client = {
      docs: {
        tree: async () => [],
        list: async () => {
          throw new Error('fetch failed');
        },
      },
    };
    await getDocsSite();
    expect(log.warn).toHaveBeenCalledWith('Docs: BuildBase Docs unavailable', {
      error: 'fetch failed',
    });
    expect(log.debug).not.toHaveBeenCalled();
  });

  it('builds the nav from page folders when the folder tree fails', async () => {
    const folder = {
      _id: 'f-start',
      name: 'Quick start',
      slug: 'start',
      path: '',
    };
    client = {
      docs: {
        tree: async () => {
          throw new Error('Internal server error');
        },
        list: async () => ({
          docs: [
            {
              _id: 'd1',
              title: 'Quick start',
              slug: 'quick-start',
              folder,
              published: true,
            },
          ],
          hasNextPage: false,
        }),
      },
    };
    const site = await getDocsSite();
    expect(site.failed).toBeFalsy();
    expect(site.nav.pages.map((p) => p.path)).toEqual(['start/quick-start']);
    expect(log.warn).toHaveBeenCalledWith(
      'Docs: folder tree unavailable, using page folders',
      { error: 'Internal server error' }
    );
  });

  it('logs a failed page read at warn level with the reason (#881)', async () => {
    client = {
      docs: {
        byPath: async () => {
          throw new Error('timeout');
        },
      },
    };
    expect(await getDocPage('a/b')).toBeNull();
    expect(log.warn).toHaveBeenCalledWith('Docs: page unavailable', {
      path: 'a/b',
      error: 'timeout',
    });
  });

  it('reads an empty site as empty, not failed', async () => {
    client = {
      docs: {
        tree: async () => [],
        list: async () => ({ docs: [], hasNextPage: false }),
      },
    };
    const site = await getDocsSite();
    expect(site.failed).toBeFalsy();
    expect(site.nav.pages).toEqual([]);
  });
});

describe('/docs page copy', () => {
  it('uses the plain load-failure message and no longer names the token', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const page = readFileSync(
      path.resolve(__dirname, '../app/[locale]/(marketing)/docs/page.tsx'),
      'utf8'
    );
    expect(page).toContain(
      "The documentation couldn't be loaded just now. Please try again in a minute."
    );
    expect(page).not.toContain('no BuildBase token configured');
  });
});
