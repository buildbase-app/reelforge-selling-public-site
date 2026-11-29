import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { OrderPage, orderMetadata } from '../order-page';

export const metadata: Metadata = orderMetadata;

/** BuildBase order ids: letters, digits, `_` and `-`. */
const ORDER_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * One order and its receipt and licence keys, for the signed-in buyer who
 * owns it (BuildBase checks that on the read). Replaces /order?id=, which
 * now redirects here.
 */
export default async function OrderRoute({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!ORDER_ID.test(id)) notFound();
  return <OrderPage id={id} />;
}
