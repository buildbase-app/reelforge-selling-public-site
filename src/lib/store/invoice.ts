import {
  formatMinorAmountIntl,
  getCurrencyDecimals,
  type BuyerOrderView,
} from '@buildbase/sdk';
import { companyAddressLine, siteConfig } from '@/config/site';
import { canEncode, PdfDocument } from '@/lib/pdf/simple-pdf';
import type { BillingDetails } from './billing-details';

/**
 * The order page as an invoice (studio issue #576): its number, and the
 * same facts as a PDF. The seller is the company in src/config/site.ts; the
 * buyer, the lines and the amounts are the order's, as BuildBase reports
 * them; the buyer's company details are the ones they added (#568).
 */

/**
 * The invoice number: "RW-", the year it was paid (UTC) and the BuildBase
 * order id. The order id is unique, so every invoice number is, and the
 * same order always gets the same number. Null for an unpaid order.
 */
export function invoiceNumber(
  order: Pick<BuyerOrderView, '_id' | 'paidAt'>
): string | null {
  if (!order.paidAt) return null;
  const year = new Date(order.paidAt).getUTCFullYear();
  return `RW-${year}-${order._id.toUpperCase()}`;
}

/** "23 November 2026", in UTC so every reader sees the same day. */
export function invoiceDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

/**
 * An amount as the PDF can print it: "$149.00", or "149.00 INR" when the
 * currency's sign is one the PDF's font has no code for.
 */
export function pdfMoney(minor: number, currency: string): string {
  const formatted = formatMinorAmountIntl(minor, currency, 'en');
  if (canEncode(formatted)) return formatted;
  const decimals = getCurrencyDecimals(currency);
  return `${(minor / 10 ** decimals).toFixed(decimals)} ${currency.toUpperCase()}`;
}

/** The order's lines as the invoice names them. */
export function lineLabel(line: BuyerOrderView['lines'][number]): string {
  return `${line.itemTitle}${line.variantLabel ? `: ${line.variantLabel}` : ''}${line.quantity > 1 ? ` x ${line.quantity}` : ''}`;
}

/** The buyer's name and email, or whichever the order has. */
function buyerLines(order: BuyerOrderView): string[] {
  const { name, email } = order.buyer;
  return [name, email].filter((v): v is string => !!v);
}

/** The invoice PDF for a paid order. */
export function invoicePdf(
  order: BuyerOrderView,
  billing: BillingDetails | null
): Uint8Array {
  const number = invoiceNumber(order) ?? order._id;
  const money = (minor: number) => pdfMoney(minor, order.currency);
  const { company } = siteConfig;
  const doc = new PdfDocument(`Invoice ${number}`);

  doc.text('Invoice', { size: 20, bold: true });
  doc.gap(10);
  doc.field('Invoice number', number);
  if (order.paidAt) doc.field('Invoice date', invoiceDate(order.paidAt));
  doc.field('Order number', order._id);
  doc.gap(12);

  doc.text('Sold by', { bold: true });
  doc.text(company.legalName);
  doc.text(companyAddressLine);
  if (company.taxId) doc.text(`Tax number: ${company.taxId}`);
  doc.gap(12);

  doc.text('Bill to', { bold: true });
  if (billing?.company) doc.text(billing.company);
  for (const line of buyerLines(order)) doc.text(line);
  if (billing?.address) doc.text(billing.address);
  if (billing?.vatId) doc.text(`VAT ID: ${billing.vatId}`);
  doc.gap(12);

  doc.row('Description', 'Amount', { bold: true });
  doc.rule();
  for (const line of order.lines) doc.row(lineLabel(line), money(line.total));
  doc.rule();
  doc.row('Subtotal', money(order.subtotal));
  if (order.discount && order.discount > 0) {
    const code = order.coupon?.code;
    doc.row(
      code ? `Discount (${code})` : 'Discount',
      `-${money(order.discount)}`
    );
  }
  if (typeof order.tax === 'number') doc.row('Tax', money(order.tax));
  doc.row('Total', money(order.total), { bold: true });
  if (order.refunded > 0) doc.row('Refunded', `-${money(order.refunded)}`);
  doc.gap(12);

  if (order.paidAt) {
    doc.text(`Paid on ${invoiceDate(order.paidAt)}.`, { gray: 0.3 });
  }
  const contact = siteConfig.contact.support ?? siteConfig.contact.page;
  doc.text(`Questions about this invoice: ${contact}`, { gray: 0.3 });

  return doc.build();
}
