import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/i18n/link', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { NotOnSale } from '@/components/store/offer-grid';

/** One heading level under the home page's Pricing h2 (studio issue #735). */
describe('NotOnSale heading', () => {
  it('is an h2 by default, for /pricing', () => {
    render(<NotOnSale unreachable={false} />);
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('is an h3 under the home page section', () => {
    render(<NotOnSale unreachable={false} headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });
});
