import { NextRequest, NextResponse } from 'next/server';
import { client } from '@/lib/buildbase';
import { prisma, setAuditContext } from '@/lib/db';
import { logger } from '@/lib/logger';
import { getSessionContext } from '@/lib/server-auth';
import { clientIp } from '@/lib/security/client-ip';
import {
  hasBillingDetails,
  parseBillingDetails,
  type BillingDetails,
} from '@/lib/store/billing-details';

/**
 * The optional company details on one of the signed-in buyer's orders
 * (studio issue #568): GET reads them, PUT sets them (all fields empty
 * removes them). BuildBase's checkout takes no company, address or VAT ID,
 * so the store keeps them, keyed by buyer and order.
 *
 * The caller comes from the session cookie, and the order must be theirs:
 * it is read from BuildBase with their own session (`me/orders/:id`), which
 * answers "not found" for anyone else's.
 */

/** BuildBase ids: letters, digits, `_` and `-`. */
const ORDER_ID = /^[A-Za-z0-9_-]{1,64}$/;

type RouteContext = { params: Promise<{ id: string }> };

type Caller =
  | { userId: string; orderId: string; error?: undefined }
  | { error: NextResponse };

async function caller(context: RouteContext): Promise<Caller> {
  const session = await getSessionContext();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  const { id } = await context.params;
  const notFound = {
    error: NextResponse.json({ error: 'Order not found' }, { status: 404 }),
  };
  if (!ORDER_ID.test(id)) return notFound;
  try {
    await client.forSession(session.sessionId).orders.get(id);
  } catch (err) {
    logger.debug('Order billing: order not readable for this buyer', {
      error: err instanceof Error ? err.message : String(err),
    });
    return notFound;
  }
  return { userId: session.userId, orderId: id };
}

function view(row: {
  company: string | null;
  address: string | null;
  vatId: string | null;
}): BillingDetails {
  return {
    company: row.company ?? '',
    address: row.address ?? '',
    vatId: row.vatId ?? '',
  };
}

/** GET /api/orders/:id/billing → { details: BillingDetails | null } */
export async function GET(_request: NextRequest, context: RouteContext) {
  const who = await caller(context);
  if (who.error) return who.error;
  const row = await prisma.orderBilling.findUnique({
    where: { userId_orderId: { userId: who.userId, orderId: who.orderId } },
  });
  return NextResponse.json({ details: row ? view(row) : null });
}

/** PUT /api/orders/:id/billing { company?, address?, vatId? } */
export async function PUT(request: NextRequest, context: RouteContext) {
  const who = await caller(context);
  if (who.error) return who.error;
  const parsed = parseBillingDetails(await request.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  setAuditContext({
    userId: who.userId,
    ipAddress: clientIp(request.headers),
    userAgent: request.headers.get('user-agent') || undefined,
    source: 'api',
  });
  const key = { userId: who.userId, orderId: who.orderId };
  if (!hasBillingDetails(parsed.details)) {
    await prisma.orderBilling.deleteMany({ where: key });
    return NextResponse.json({ details: null });
  }
  const data = {
    company: parsed.details.company || null,
    address: parsed.details.address || null,
    vatId: parsed.details.vatId || null,
  };
  const row = await prisma.orderBilling.upsert({
    where: { userId_orderId: key },
    create: { ...key, ...data },
    update: data,
  });
  return NextResponse.json({ details: view(row) });
}
