import { getStoreCtaLabels, HeaderCta } from '@/components/store/store-ctas';
import { freeKeyFrom, getStoreItems, onSaleFrom } from '@/lib/store/items';

/**
 * The home page's primary action in the site header (studio issue #215):
 * "See pricing" until the store lists something, then "Buy RenderWeld",
 * decided from the same store read as the page's own buttons (Next
 * deduplicates the fetch within the render).
 */
export default async function HomeHeaderAction({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [labels, store] = await Promise.all([
    getStoreCtaLabels(locale),
    getStoreItems(),
  ]);
  return (
    <HeaderCta
      labels={labels}
      onSale={onSaleFrom(store)}
      freeKey={freeKeyFrom(store)}
    />
  );
}
