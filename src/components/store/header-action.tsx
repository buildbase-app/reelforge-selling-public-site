import { getStoreCtaLabels, HeaderCta } from '@/components/store/store-ctas';
import { freeKeyFrom, getStoreItems, onSaleFrom } from '@/lib/store/items';

/**
 * The site header's primary action on every public page (studio issues
 * #215 and #731): "See pricing" until the store lists something, then
 * "Buy RenderWeld", decided from the same store read as the page's own
 * buttons (Next deduplicates the fetch within the render). The same action
 * on every page keeps the phone header the same from page to page.
 */
export async function HeaderAction({ locale }: { locale: string }) {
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
