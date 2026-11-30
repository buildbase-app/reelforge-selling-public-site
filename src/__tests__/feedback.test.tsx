import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dismissToast,
  getToasts,
  MAX_TOASTS,
  resetToasts,
  toast,
} from '@/components/feedback/toast-store';
import { Toasts } from '@/components/feedback/toasts';
import {
  beginSignInReturn,
  finishSignInReturn,
  isSignInReturn,
  isSignInReturnPending,
  resetSignInReturn,
  SIGN_IN_RETURN_TIMEOUT_MS,
  SIGNED_IN,
} from '@/components/auth/sign-in-return';
import {
  clearSignInUnfinished,
  isSignInUnfinished,
  markSignInUnfinished,
} from '@/components/auth/token-exchange';

/**
 * Every action says what happened (issue #133): toasts for "Copied",
 * "Saved" and failures, read out by screen readers, and a "Signing you in…"
 * state on the way back from BuildBase's sign-in that always ends.
 */

beforeEach(() => {
  vi.useFakeTimers();
  resetToasts();
  resetSignInReturn();
  clearSignInUnfinished();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('toasts', () => {
  it('the live regions are on the page before any toast', () => {
    render(<Toasts />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
  });

  it('a success closes by itself; an error stays until closed', () => {
    toast.success('Copied');
    const err = toast.error('Could not save');
    expect(getToasts().map((t) => t.message)).toEqual([
      'Copied',
      'Could not save',
    ]);
    vi.advanceTimersByTime(5000);
    expect(getToasts().map((t) => t.message)).toEqual(['Could not save']);
    dismissToast(err);
    expect(getToasts()).toEqual([]);
  });

  it('the same words again replace the earlier toast', () => {
    toast.success('Copied');
    toast.success('Copied');
    expect(getToasts()).toHaveLength(1);
  });

  it(`keeps at most ${MAX_TOASTS}, dropping the oldest`, () => {
    for (const m of ['a', 'b', 'c', 'd']) toast.info(m);
    expect(getToasts().map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });

  it('reads successes politely and errors at once, in separate regions', async () => {
    vi.useRealTimers();
    render(<Toasts />);
    act(() => {
      toast.success('Invoice details saved');
      toast.error("Couldn't copy");
    });
    // The cards load with the first toast; the regions are there before.
    await screen.findByText("Couldn't copy");
    const polite = screen.getByRole('status');
    const alert = screen.getByRole('alert');
    expect(polite).toHaveAttribute('aria-live', 'polite');
    expect(polite.textContent).toContain('Invoice details saved');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert.textContent).toContain("Couldn't copy");
  });

  it('an error can offer a retry, and can be closed', async () => {
    vi.useRealTimers();
    const retry = vi.fn();
    render(<Toasts />);
    act(() => {
      toast.error('Sign-out failed', {
        action: { label: 'Try again', onClick: retry },
      });
    });
    const again = await screen.findByRole('button', { name: 'Try again' });
    act(() => again.click());
    expect(retry).toHaveBeenCalled();
    expect(getToasts()).toEqual([]);
    act(() => {
      toast.error("Couldn't copy");
    });
    const close = await screen.findByRole('button', { name: 'Close' });
    act(() => close.click());
    expect(getToasts()).toEqual([]);
  });
});

describe('back from sign-in', () => {
  it('knows a sign-in return by its code', () => {
    expect(isSignInReturn('?code=abc&state=xyz')).toBe(true);
    expect(isSignInReturn('?ref=home')).toBe(false);
  });

  it('shows "Signing you in…" until the session is known, then says so', () => {
    beginSignInReturn();
    expect(isSignInReturnPending()).toBe(true);
    finishSignInReturn();
    expect(isSignInReturnPending()).toBe(false);
    expect(getToasts().map((t) => t.message)).toEqual([SIGNED_IN]);
  });

  it('gives way to "Sign-in didn\'t finish" when the sign-in fails', () => {
    beginSignInReturn();
    markSignInUnfinished();
    expect(isSignInReturnPending()).toBe(false);
    expect(getToasts()).toEqual([]);
  });

  it('never spins forever: no answer counts as unfinished', () => {
    beginSignInReturn();
    vi.advanceTimersByTime(SIGN_IN_RETURN_TIMEOUT_MS);
    expect(isSignInReturnPending()).toBe(false);
    expect(isSignInUnfinished()).toBe(true);
  });
});
