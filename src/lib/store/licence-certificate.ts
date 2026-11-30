import type { BuyerOrderView, HoldingView } from '@buildbase/sdk';
import { siteConfig } from '@/config/site';
import { RENDERWELD_IMAGE } from '@/config/image';
import { PdfDocument } from '@/lib/pdf/simple-pdf';
import type { BillingDetails } from './billing-details';
import type { Edition } from './edition';
import { invoiceDate } from './invoice';

/**
 * A licence certificate for one licence-key holding (studio issue #787):
 * a PDF that records what was bought, the edition, each key's deployment
 * limit, the major version it covers, the licensee and the date, as the
 * order and the holding report them. The licence key itself is never
 * written in full: only its last four characters, so the certificate can
 * be shared with an auditor without handing over the key.
 */

const EDITION_NAME: Record<Edition, string> = {
  personal: 'Personal licence (noncommercial use only)',
  commercial: 'Commercial licence',
};

/** The key's last four characters, ignoring the dashes between groups. */
export function keyEnding(key: string): string {
  return key.replace(/[^A-Za-z0-9]/g, '').slice(-4);
}

/** "3 deployments", "1 deployment" or "No limit". */
export function deploymentLimit(limit: number | null): string {
  if (limit === null) return 'No limit';
  return `${limit} deployment${limit === 1 ? '' : 's'}`;
}

/** "RenderWeld 1 (every 1.x release)", from the major version licence keys cover. */
export function majorVersionCovered(
  major: string = RENDERWELD_IMAGE.major
): string {
  return `RenderWeld ${major} (every ${major}.x release)`;
}

export interface CertificateInput {
  order: BuyerOrderView;
  holding: HoldingView;
  /** Null when neither the item nor its id tells which edition it is. */
  edition: Edition | null;
  billing: BillingDetails | null;
}

/** What was bought, as the order's line for this holding names it. */
function product({ order, holding }: CertificateInput): string {
  const line = order.lines.find((l) => l.lineKey === holding.source.lineKey);
  const title = line?.itemTitle ?? holding.itemTitle;
  return line?.variantLabel ? `${title}: ${line.variantLabel}` : title;
}

/** The licence certificate PDF for one licence-key holding. */
export function licenceCertificatePdf(input: CertificateInput): Uint8Array {
  const { order, holding, edition, billing } = input;
  const keys = holding.content?.keys ?? [];
  const date = order.paidAt ?? holding.createdAt;
  const { name, email } = order.buyer;
  const doc = new PdfDocument(`Licence certificate ${order._id}`);

  doc.text('Licence certificate', { size: 20, bold: true });
  doc.gap(10);
  doc.field('Licensor', siteConfig.company.legalName);
  doc.field(
    'Licensee',
    billing?.company || name || email || 'The buyer of the order below'
  );
  if (billing?.company && (name || email)) {
    doc.field('Bought by', [name, email].filter(Boolean).join(', '));
  } else if (name && email) {
    doc.field('Email', email);
  }
  doc.gap(8);
  doc.field('Product', product(input));
  doc.field('Edition', edition ? EDITION_NAME[edition] : 'Not known');
  doc.field('Version covered', majorVersionCovered());
  doc.field('Purchase date', invoiceDate(date));
  doc.field('Order number', order._id);
  doc.gap(8);

  if (keys.length === 0) {
    doc.field('Deployments allowed', 'Not stated');
  }
  keys.forEach((key, i) => {
    const label = keys.length > 1 ? `Key ${i + 1}` : 'Licence key';
    doc.field(label, `ending in ${keyEnding(key.key)}`);
    doc.field('Deployments allowed', deploymentLimit(key.activationLimit));
  });
  doc.gap(12);

  doc.text(
    'A deployment is one RenderWeld database and every server, machine or container that uses it.',
    { gray: 0.3 }
  );
  doc.text(`Licence terms: ${siteConfig.url.replace(/\/$/, '')}/licence`, {
    gray: 0.3,
  });
  doc.text(`Issued ${invoiceDate(new Date().toISOString())}.`, { gray: 0.3 });

  return doc.build();
}
