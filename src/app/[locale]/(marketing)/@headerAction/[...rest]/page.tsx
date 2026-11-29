import { HeaderAction } from '@/components/store/header-action';

/**
 * The header's primary action on every page but `/`: the same as the home
 * page's, so the phone header does not change from page to page (studio
 * issue #731). A catch-all as well as `default.tsx`: on a client-side
 * navigation a slot with no match keeps showing what it showed before.
 */
export default async function PageHeaderAction({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <HeaderAction locale={locale} />;
}
