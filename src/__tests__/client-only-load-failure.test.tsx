import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { clientOnly } from '@/components/client-only';

/**
 * A chunk that fails to load must not take the page down (studio issue
 * #596): with the tracking chunk blocked, the page and its sign-in stay.
 */

const chunkError = () =>
  Object.assign(new Error('Failed to load chunk /_next/static/chunks/x.js'), {
    name: 'ChunkLoadError',
  });

describe('clientOnly when the chunk fails to load', () => {
  it('renders the fallback instead of throwing to the error boundary', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const Blocked = clientOnly<object>(
      () => Promise.reject(chunkError()),
      <span>fallback</span>
    );
    await act(async () => {
      render(
        <main>
          <p>page</p>
          <Blocked />
        </main>
      );
    });
    expect(screen.getByText('page')).toBeTruthy();
    expect(screen.getByText('fallback')).toBeTruthy();
  });

  it('tries the import again on the next render', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const load = vi
      .fn<() => Promise<{ default: (p: { n: number }) => React.ReactNode }>>()
      .mockRejectedValueOnce(chunkError())
      .mockResolvedValue({ default: ({ n }) => <span>loaded {n}</span> });
    const Island = clientOnly(load);
    let rerender!: (ui: React.ReactNode) => void;
    await act(async () => {
      ({ rerender } = render(<Island n={1} />));
    });
    expect(screen.queryByText(/loaded/)).toBeNull();
    await act(async () => {
      rerender(<Island n={2} />);
    });
    expect(screen.getByText('loaded 2')).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
