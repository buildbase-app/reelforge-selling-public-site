import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/legal-page';
import { licenceCommercial } from '@/content/pages/licence-commercial';
import { buildPageMetadata } from '@/content/pages/page-metadata';
import type { Locale } from '@/i18n/config';

interface CommercialLicencePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: CommercialLicencePageProps): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    path: '/licence/commercial',
    locale: locale as Locale,
    loader: licenceCommercial,
  });
}

/** The full commercial licence text (studio issue #704). */
export default async function CommercialLicencePage({
  params,
}: CommercialLicencePageProps) {
  const { locale } = await params;
  return (
    <LegalPage
      locale={locale}
      path="/licence/commercial"
      loader={licenceCommercial}
    />
  );
}
