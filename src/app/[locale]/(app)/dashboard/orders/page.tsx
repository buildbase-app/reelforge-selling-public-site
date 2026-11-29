import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { OrderPage, orderMetadata } from './order-page';

export const metadata: Metadata = orderMetadata;

/**
 * Where checkout comes back to (`?ref=`, see last-order.ts): the order that
 * checkout became, else the buyer's newest order. Signed in only.
 */
export default async function OrdersRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrderPage />;
}
