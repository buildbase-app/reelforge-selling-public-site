import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The store pages' header button while the SDK loads (studio issue #733). */

const auth = {
  status: 'loading' as string,
  isLoading: true,
  signIn: vi.fn(() => Promise.resolve()),
};

vi.mock('@buildbase/sdk/react', () => ({
  useSaaSAuth: () => auth,
  WhenAuthenticated: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock('@/components/auth/auth-island', () => ({
  reportSignInFailure: vi.fn(),
  SIGN_IN_TIMEOUT_MS: 10_000,
}));

import { ProviderAuthButton } from '@/components/auth/provider-auth-button';

describe('ProviderAuthButton while the SDK loads', () => {
  beforeEach(() => {
    auth.status = 'loading';
    auth.isLoading = true;
    auth.signIn.mockClear();
  });

  it('is enabled, and a press starts sign-in once the SDK answers', async () => {
    const { rerender } = render(<ProviderAuthButton />);
    const button = screen.getByRole('button', { name: 'buttons.signIn' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(auth.signIn).not.toHaveBeenCalled();

    auth.status = 'unauthenticated';
    auth.isLoading = false;
    rerender(<ProviderAuthButton />);
    await Promise.resolve();
    await Promise.resolve();
    expect(auth.signIn).toHaveBeenCalledTimes(1);
  });

  it('does not start sign-in when nobody pressed', async () => {
    const { rerender } = render(<ProviderAuthButton />);
    auth.status = 'unauthenticated';
    auth.isLoading = false;
    rerender(<ProviderAuthButton />);
    await Promise.resolve();
    expect(auth.signIn).not.toHaveBeenCalled();
  });
});
