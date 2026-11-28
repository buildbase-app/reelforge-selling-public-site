import { redirect } from '@/i18n/routing';

/**
 * The account area is two pages: Licences and Setup. Everything else about
 * the account (profile, security, team, billing, notifications) is in
 * BuildBase's account window, opened from the sidebar.
 */
export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: '/dashboard/licences', locale });
}
