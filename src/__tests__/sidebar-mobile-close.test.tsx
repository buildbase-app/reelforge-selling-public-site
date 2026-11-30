import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * On a phone the dashboard sidebar is a sheet over the page. It closes once
 * a page is picked, and before the account window opens, so the sheet is
 * never left on top of either.
 */

const { sidebar, auth, route, Pass, Button } = vi.hoisted(() => {
  const Pass = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  );
  const Button = ({
    children,
    onClick,
  }: {
    children?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  );
  return {
    sidebar: { setOpenMobile: vi.fn() },
    auth: { openWorkspaceSettings: vi.fn(), signOut: vi.fn() },
    route: { pathname: '/dashboard/licences' },
    Pass,
    Button,
  };
});

vi.mock('@/components/ui/sidebar', () => ({
  Sidebar: Pass,
  SidebarContent: Pass,
  SidebarFooter: Pass,
  SidebarGroup: Pass,
  SidebarGroupContent: Pass,
  SidebarHeader: Pass,
  SidebarMenu: Pass,
  SidebarMenuItem: Pass,
  SidebarSeparator: () => null,
  SidebarMenuButton: Button,
  useSidebar: () => sidebar,
}));
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: Pass,
  DropdownMenuContent: () => null,
  DropdownMenuItem: Pass,
  DropdownMenuSeparator: () => null,
  DropdownMenuTrigger: Pass,
}));
vi.mock('@/components/ui/avatar', () => ({
  Avatar: Pass,
  AvatarImage: () => null,
  AvatarFallback: Pass,
}));
vi.mock('@buildbase/sdk/react', () => ({
  useSaaSAuth: () => ({ user: { name: 'Test User' }, ...auth }),
  useSaaSWorkspaces: () => ({ workspaces: [] }),
  WorkspaceSwitcher: () => null,
  WhenAuthenticated: Pass,
}));
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  usePathname: () => route.pathname,
}));
vi.mock('@/components/language-switcher', () => ({
  LanguageSwitcher: () => null,
}));
vi.mock('@/components/brand-logo', () => ({ BrandLogo: () => null }));

import { AppSidebar } from '@/components/app-sidebar';

beforeEach(() => {
  sidebar.setOpenMobile.mockReset();
  auth.openWorkspaceSettings.mockReset();
  route.pathname = '/dashboard/licences';
});

describe('the phone sidebar', () => {
  it('closes when the page changes', () => {
    const { rerender } = render(<AppSidebar />);
    sidebar.setOpenMobile.mockReset();

    route.pathname = '/dashboard/setup';
    act(() => rerender(<AppSidebar />));

    expect(sidebar.setOpenMobile).toHaveBeenCalledWith(false);
  });

  it('closes before the account window opens', () => {
    render(<AppSidebar />);
    sidebar.setOpenMobile.mockReset();

    fireEvent.click(screen.getByRole('button', { name: 'nav.account' }));

    expect(sidebar.setOpenMobile).toHaveBeenCalledWith(false);
    expect(auth.openWorkspaceSettings).toHaveBeenCalledWith('profile');
    expect(sidebar.setOpenMobile.mock.invocationCallOrder[0]).toBeLessThan(
      auth.openWorkspaceSettings.mock.invocationCallOrder[0]
    );
  });
});
