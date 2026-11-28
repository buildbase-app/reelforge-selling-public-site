import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A return from BuildBase's sign-in page that does not end signed in shows
 * "Sign-in didn't finish", including when the SDK refuses the return's
 * state, which it does without a word (studio issue #600).
 */

const auth = vi.hoisted(() => ({ status: 'unauthenticated' as string }));
const refresh = vi.fn();
const markSignInUnfinished = vi.fn();

vi.mock('@buildbase/sdk/react', () => ({
  useSaaSAuth: () => ({ status: auth.status, signIn: vi.fn() }),
}));
vi.mock('@/components/saas-provider', () => ({
  SaaSProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
}));
vi.mock('@/components/auth/token-exchange', () => ({
  markSignInUnfinished: () => markSignInUnfinished(),
}));

import AuthIslandSdk, {
  CALLBACK_RECHECK_MS,
  CALLBACK_RECHECKS,
} from '@/components/auth/auth-island-sdk';

const CALLBACK = '/?code=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&state=abc';

beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState({}, '', CALLBACK);
  auth.status = 'unauthenticated';
});

afterEach(() => {
  vi.useRealTimers();
  refresh.mockClear();
  markSignInUnfinished.mockClear();
  window.history.replaceState({}, '', '/');
});

describe('a sign-in return on a provider-free page', () => {
  it('waits while the code is still in the address', () => {
    render(<AuthIslandSdk request={{ kind: 'callback' }} />);
    expect(markSignInUnfinished).not.toHaveBeenCalled();
  });

  it('shows the notice once the SDK drops a refused return', () => {
    render(<AuthIslandSdk request={{ kind: 'callback' }} />);
    // The SDK refuses the state: it cleans the address, status unchanged.
    window.history.replaceState({}, '', '/');
    act(() => {
      vi.advanceTimersByTime(CALLBACK_RECHECK_MS);
    });
    expect(markSignInUnfinished).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(CALLBACK_RECHECK_MS * 4);
    });
    expect(markSignInUnfinished).toHaveBeenCalledTimes(1);
  });

  it('refreshes the page, with no notice, when the sign-in finishes', () => {
    const { rerender } = render(
      <AuthIslandSdk request={{ kind: 'callback' }} />
    );
    auth.status = 'authenticated';
    window.history.replaceState({}, '', '/');
    const request = { kind: 'callback' } as const;
    rerender(<AuthIslandSdk request={request} />);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(markSignInUnfinished).not.toHaveBeenCalled();
  });

  it('stops looking after a while', () => {
    render(<AuthIslandSdk request={{ kind: 'callback' }} />);
    // One tick at a time, so each recheck's render schedules the next.
    for (let i = 0; i < CALLBACK_RECHECKS + 5; i++) {
      act(() => {
        vi.advanceTimersByTime(CALLBACK_RECHECK_MS);
      });
    }
    expect(vi.getTimerCount()).toBe(0);
    expect(markSignInUnfinished).not.toHaveBeenCalled();
  });
});
