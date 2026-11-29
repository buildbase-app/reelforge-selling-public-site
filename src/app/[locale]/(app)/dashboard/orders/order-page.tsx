import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { OrderView } from '@/components/store/order-view';

/**
 * The order page's frame, for /dashboard/orders and /dashboard/orders/<id>.
 * No order data is read on the server: the browser reads it from BuildBase
 * with the buyer's own session, so the HTML holds none of it.
 */
export function OrderPage({ id }: { id?: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl py-4 md:py-8">
      <Suspense
        fallback={
          <div className="text-muted-foreground flex items-center gap-2 py-16 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Loading your order…
          </div>
        }
      >
        <OrderView id={id} />
      </Suspense>
    </div>
  );
}

/** Generic words only: an order's number or contents never go in metadata. */
export const orderMetadata = {
  title: 'Your order',
  description: 'Your RenderWeld order, receipt and licence key.',
  robots: { index: false, follow: false },
};
