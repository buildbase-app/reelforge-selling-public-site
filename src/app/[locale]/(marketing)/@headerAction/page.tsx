import { HeaderAction } from '@/components/store/header-action';

/** The header's primary action on `/` (see `../layout.tsx`). */
export default async function HomeHeaderAction({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <HeaderAction locale={locale} />;
}
