'use client';

import '@/lib/zod-jitless';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import {
  LogOut,
  ChevronUp,
  ChevronsUpDown,
  User,
  UserCircle,
  Building2,
  KeyRound,
  Wrench,
  HandCoins,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  useSaaSAuth,
  useSaaSWorkspaces,
  WorkspaceSwitcher,
  WhenAuthenticated,
} from '@buildbase/sdk/react';
import { LanguageSwitcher } from './language-switcher';
import {
  setSignOutFailed,
  setSigningOut,
  SIGNED_OUT_PARAM,
} from './auth/sign-in-return';
import { dismissToast, toast } from './feedback/toast-store';
import { BrandLogo } from './brand-logo';
import { AFFILIATE_PATH, AFFILIATE_PROGRAM_ID } from '@/lib/store/affiliate';

type NavKey = 'licences' | 'setup' | 'affiliate';

type NavItem = {
  navKey: NavKey;
  url: string;
  icon: typeof KeyRound;
};

/**
 * The account area is two pages (three with the affiliate program). Profile, security and notifications are
 * BuildBase's account window, opened by Account below. A RenderWeld buyer
 * has one account and no team, seats or subscription, so the sidebar shows
 * no workspace settings, and the workspace switcher only to someone who
 * belongs to more than one workspace (studio issue #763).
 */
const items: NavItem[] = [
  { navKey: 'licences', url: '/dashboard/licences', icon: KeyRound },
  { navKey: 'setup', url: '/dashboard/setup', icon: Wrench },
  // Only once an affiliate program is set (issue #185).
  ...(AFFILIATE_PROGRAM_ID
    ? [{ navKey: 'affiliate' as const, url: AFFILIATE_PATH, icon: HandCoins }]
    : []),
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const t = useTranslations('common');
  const title = t(`nav.${item.navKey}`);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={title}
        className="h-9"
      >
        <Link href={item.url}>
          <item.icon />
          <span>{title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/**
 * Whether this browser's session is really over: the site's session cookie
 * is gone (the store answers no session id). A failed read counts as not
 * over, so a sign-out that didn't finish is never reported as done.
 */
async function sessionEnded(): Promise<boolean> {
  try {
    await fetch('/api/auth/signout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const res = await fetch('/api/auth/session', { cache: 'no-store' });
    if (!res.ok) return false;
    const body = (await res.json()) as { sessionId?: unknown };
    return !body?.sessionId;
  } catch {
    return false;
  }
}

export function AppSidebar({ side = 'left' }: { side?: 'left' | 'right' }) {
  const pathname = usePathname();
  const { user, signOut, openWorkspaceSettings } = useSaaSAuth();
  const { workspaces } = useSaaSWorkspaces();
  const { setOpenMobile } = useSidebar();
  const t = useTranslations('common');
  const [signingOut, setBusy] = useState(false);
  // A ref, so the toast's retry (made by an earlier render) sees it too.
  const busy = useRef(false);

  // Says it is signing out, then lands on the home page with "You're signed
  // out." (issue #133); a failure says so, with a retry.
  const handleSignOut = async () => {
    if (busy.current) return;
    busy.current = true;
    setBusy(true);
    setSigningOut(true);
    const id = toast.loading('Signing you out…');
    try {
      await signOut();
    } catch {
      // Checked below: what counts is whether the session is gone.
    }
    if (await sessionEnded()) {
      window.location.assign(`/?${SIGNED_OUT_PARAM}=1`);
      return;
    }
    // The SDK may say signed out while the site's cookie stays (its
    // sign-out call failed): say so, and stay put rather than start a new
    // sign-in from /signin (DashboardLayoutClient).
    busy.current = false;
    setBusy(false);
    setSignOutFailed();
    dismissToast(id);
    toast.error("You're still signed in: signing out didn't finish.", {
      action: { label: 'Try again', onClick: () => void handleSignOut() },
    });
  };

  // On a phone the sidebar is a sheet over the page. Close it once a page is
  // picked, and before the account window opens, so neither is left under it.
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  const openAccount = () => {
    setOpenMobile(false);
    openWorkspaceSettings('profile');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Sidebar side={side}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <Link
              href="/"
              aria-label={t('nav.home')}
              className="flex h-9 items-center rounded-md px-2"
            >
              <BrandLogo />
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
        <WhenAuthenticated>
          {workspaces.length > 1 && (
            <WorkspaceSwitcher
              trigger={(isLoading, currentWorkspace) => {
                if (isLoading) {
                  return (
                    <div className="bg-sidebar-accent text-muted-foreground flex h-10 items-center gap-2 rounded-md px-3 text-sm">
                      <div className="bg-muted h-6 w-6 rounded" />
                      <span className="flex-1">{t('buttons.loading')}</span>
                    </div>
                  );
                }
                return (
                  <div className="hover:bg-sidebar-accent group flex h-10 w-full cursor-pointer items-center gap-2 rounded-md px-3 transition-colors">
                    {currentWorkspace?.image ? (
                      <Image
                        src={currentWorkspace.image}
                        alt={currentWorkspace.name}
                        width={20}
                        height={20}
                        className="rounded"
                      />
                    ) : (
                      <div className="bg-primary/10 text-primary flex h-5 w-5 shrink-0 items-center justify-center rounded">
                        <Building2 className="h-3 w-3" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm leading-none font-medium">
                        {currentWorkspace?.name ?? t('nav.selectWorkspace')}
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs leading-none">
                        {t('nav.workspace')}
                      </p>
                    </div>
                    <ChevronsUpDown className="text-muted-foreground h-4 w-4 shrink-0 opacity-60 group-hover:opacity-100" />
                  </div>
                );
              }}
            />
          )}
        </WhenAuthenticated>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup className="py-0">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => (
                <NavLink
                  key={item.navKey}
                  item={item}
                  active={pathname === item.url}
                />
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={t('nav.account')}
                  className="h-9"
                  onClick={openAccount}
                >
                  <UserCircle />
                  <span>{t('nav.account')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <LanguageSwitcher label={t('language.select')} />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.image} alt={user?.name} />
                    <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user?.name}</span>
                    <span className="text-muted-foreground truncate text-xs">
                      {user?.email}
                    </span>
                  </div>
                  <ChevronUp className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="top"
                align="start"
                sideOffset={4}
              >
                <DropdownMenuItem onClick={openAccount}>
                  <User className="mr-2 h-4 w-4" />
                  {t('nav.profile')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={signingOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleSignOut();
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {t('buttons.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
