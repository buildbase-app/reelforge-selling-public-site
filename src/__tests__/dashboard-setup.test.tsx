import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The account area is Licences and Setup. Profile, security, team, billing,
 * notifications and the inbox are BuildBase's account window and the bell,
 * so the site's own copies are gone and their old links land on Licences.
 */

const state = { holdings: [] as unknown[], loading: false };

vi.mock('@buildbase/sdk/react', () => ({
  useHoldings: () => ({ holdings: state.holdings, loading: state.loading }),
}));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock('@/components/support-contact', () => ({
  SupportContact: () => <span>Contact us</span>,
}));

import {
  firstUsableKey,
  KEY_PLACEHOLDER,
  licenceEnvLine,
  QUICK_START_HREF,
  SetupGuide,
} from '@/components/store/setup-guide';

const ROOT = join(__dirname, '..', '..');
const DASHBOARD = join(ROOT, 'src', 'app', '[locale]', '(app)', 'dashboard');
const REMOVED = [
  'inbox',
  'invoices',
  'notifications',
  'profile',
  'security',
  'settings',
  'team',
];

function keyHolding(key: string, state: string = 'available') {
  return {
    kind: 'license_key',
    state,
    content: state === 'available' ? { keys: [{ key }] } : null,
  };
}

beforeEach(() => {
  state.holdings = [];
  state.loading = false;
});

describe('firstUsableKey', () => {
  it('takes the first available key and skips files and expired keys', () => {
    expect(
      firstUsableKey([
        { kind: 'file', state: 'available', content: { releases: [] } },
        keyHolding('RW-OLD', 'expired'),
        keyHolding('RW-1234'),
        keyHolding('RW-5678'),
      ] as never)
    ).toBe('RW-1234');
  });

  it('is null with no key', () => {
    expect(firstUsableKey([])).toBeNull();
  });
});

describe('licenceEnvLine', () => {
  it('puts the key in the RENDERWELD_LICENCE_KEY line', () => {
    expect(licenceEnvLine('RW-1234')).toBe('RENDERWELD_LICENCE_KEY=RW-1234');
    expect(licenceEnvLine(null)).toBe(
      `RENDERWELD_LICENCE_KEY=${KEY_PLACEHOLDER}`
    );
  });
});

describe('Setup page', () => {
  it("shows the person's own key in the settings line and links the Quick start", () => {
    state.holdings = [keyHolding('RW-1234')];
    render(<SetupGuide />);
    expect(
      screen.getByText('RENDERWELD_LICENCE_KEY=RW-1234')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'docker compose exec renderweld renderweld licence status'
      )
    ).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Quick start' })) {
      expect(link).toHaveAttribute('href', QUICK_START_HREF);
    }
    expect(document.querySelector('[data-no-key]')).toBeNull();
  });

  it('without a key, offers one and shows the placeholder', () => {
    render(<SetupGuide />);
    expect(screen.getByRole('link', { name: 'Get a key' })).toHaveAttribute(
      'href',
      '/pricing'
    );
    expect(
      screen.getByText(`RENDERWELD_LICENCE_KEY=${KEY_PLACEHOLDER}`)
    ).toBeInTheDocument();
  });

  it('counts deployments, not servers, when moving a key (studio issue #660)', () => {
    const { container } = render(<SetupGuide />);
    const text = container.textContent ?? '';
    expect(text).toContain(
      'Replacing this deployment with a new one (a fresh database)?'
    );
    expect(text).toContain(
      'Moving the same database to another server keeps its activation.'
    );
    expect(text).not.toContain('Moving to another server?');
  });
});

describe('Pages BuildBase already provides', () => {
  it('are gone from the dashboard', () => {
    for (const page of REMOVED) {
      expect(existsSync(join(DASHBOARD, page))).toBe(false);
    }
    expect(existsSync(join(DASHBOARD, 'licences', 'page.tsx'))).toBe(true);
    expect(existsSync(join(DASHBOARD, 'setup', 'page.tsx'))).toBe(true);
  });

  it('send old links to Licences', () => {
    const config = readFileSync(join(ROOT, 'next.config.ts'), 'utf8');
    expect(config).toContain(`'/dashboard/:page(${REMOVED.join('|')})'`);
    expect(config).toMatch(/destination: '\/dashboard\/licences'/);
  });

  it('are not in the sidebar, which opens the account window instead', () => {
    const sidebar = readFileSync(
      join(ROOT, 'src', 'components', 'app-sidebar.tsx'),
      'utf8'
    );
    for (const page of REMOVED) {
      expect(sidebar).not.toContain(`/dashboard/${page}`);
    }
    expect(sidebar).toContain("openWorkspaceSettings('profile')");
  });
});
