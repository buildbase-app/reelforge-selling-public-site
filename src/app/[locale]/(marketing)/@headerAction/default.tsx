import { HeaderAction } from '@/components/store/header-action';

/** The same header action when the slot has no match (see `../layout.tsx`). */
export default async function DefaultHeaderAction({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <HeaderAction locale={locale} />;
}
