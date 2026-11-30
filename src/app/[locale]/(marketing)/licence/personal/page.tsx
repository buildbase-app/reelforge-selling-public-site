import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/legal-page';
import { licencePersonal } from '@/content/pages/licence-personal';
import { buildPageMetadata } from '@/content/pages/page-metadata';
import type { Locale } from '@/i18n/config';

interface PersonalLicencePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: PersonalLicencePageProps): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    path: '/licence/personal',
    locale: locale as Locale,
    loader: licencePersonal,
  });
}

/** The full personal licence text (studio issue #704). */
export default async function PersonalLicencePage({
  params,
}: PersonalLicencePageProps) {
  const { locale } = await params;
  return (
    <LegalPage
      locale={locale}
      path="/licence/personal"
      loader={licencePersonal}
    />
  );
}
