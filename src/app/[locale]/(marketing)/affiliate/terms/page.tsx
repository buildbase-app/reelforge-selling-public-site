import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/legal-page';
import { affiliateTerms } from '@/content/pages/affiliate-terms';
import { buildPageMetadata } from '@/content/pages/page-metadata';
import { AFFILIATE_TERMS_PATH } from '@/content/affiliate-facts';
import type { Locale } from '@/i18n/config';

interface AffiliateTermsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: AffiliateTermsPageProps): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    path: AFFILIATE_TERMS_PATH,
    locale: locale as Locale,
    loader: affiliateTerms,
  });
}

export default async function AffiliateTermsPage({
  params,
}: AffiliateTermsPageProps) {
  const { locale } = await params;
  return (
    <LegalPage
      locale={locale}
      path={AFFILIATE_TERMS_PATH}
      loader={affiliateTerms}
    />
  );
}
