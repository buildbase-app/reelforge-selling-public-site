'use client';

import { FileText } from 'lucide-react';
import type { BuyerOrderView, HoldingView } from '@buildbase/sdk';
import { Button } from '@/components/ui/button';
import { savePdf } from '@/components/feedback/download';
import type { BillingDetails } from '@/lib/store/billing-details';
import { editionOfHolding } from '@/lib/store/edition';
import { licenceCertificatePdf } from '@/lib/store/licence-certificate';
import { useStoreItems } from './use-store-items';

/**
 * The licence certificate on the order page (studio issue #787): a PDF per
 * licence key holding, for the buyer's records or an audit. The edition
 * comes from the key's item, as the key's own badge does; the button waits
 * for the store's items so it never prints a guess.
 */
export function LicenceCertificates({
  order,
  holdings,
  billing,
}: {
  order: BuyerOrderView;
  holdings: HoldingView[];
  billing: BillingDetails | null;
}) {
  const { items, loading } = useStoreItems();
  const keys = holdings.filter(
    (h) => h.kind === 'license_key' && h.state === 'available'
  );
  if (keys.length === 0) return null;
  return (
    <div
      className="bg-card mt-4 rounded-xl border p-6 text-sm print:hidden"
      data-licence-certificate
    >
      <h3 className="text-base font-semibold">Licence certificate</h3>
      <p className="text-muted-foreground mt-1">
        A PDF of what you bought, its edition, the deployments your key allows,
        the version it covers, the licensee and the date, for your records. It
        shows only the last four characters of your key.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {keys.map((holding, i) => (
          <Button
            key={holding._id}
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() =>
              savePdf(
                () =>
                  licenceCertificatePdf({
                    order,
                    holding,
                    edition: editionOfHolding(holding.itemId, items),
                    billing,
                  }),
                `RenderWeld-licence-certificate-${order._id}${keys.length > 1 ? `-${i + 1}` : ''}.pdf`,
                'Licence certificate'
              )
            }
          >
            <FileText className="h-4 w-4" aria-hidden />
            Download licence certificate (PDF)
            {keys.length > 1 ? ` ${i + 1}` : ''}
          </Button>
        ))}
      </div>
    </div>
  );
}
