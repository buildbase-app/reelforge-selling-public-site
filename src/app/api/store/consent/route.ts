import { NextRequest, NextResponse } from 'next/server';
import { setAuditContext } from '@/lib/db';
import { getSessionContext } from '@/lib/server-auth';
import { logger } from '@/lib/logger';
import { clientIp } from '@/lib/security/client-ip';
import { isValidationError, validateBody } from '@/lib/validation/api';
import {
  orderConsentSchema,
  saveOrderConsent,
} from '@/lib/store/order-consent';

/**
 * POST /api/store/consent: what the signed-in buyer ticked for one of
 * their orders (studio issues #565, #768), sent by the pricing page as the
 * order starts. The order must be the caller's own: BuildBase answers
 * "not found" for anyone else's, and nothing is kept then.
 */
export async function POST(request: NextRequest) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const body = await validateBody(request, orderConsentSchema);
  if (isValidationError(body)) return body;

  try {
    await session.bb.commerce.order(body.orderId);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Order not found' },
      { status: 404 }
    );
  }

  setAuditContext({
    userId: session.userId,
    ipAddress: clientIp(request.headers),
    userAgent: request.headers.get('user-agent') || undefined,
    source: 'api',
  });

  try {
    const saved = await saveOrderConsent(body);
    return NextResponse.json(
      { success: true, acceptedAt: saved.acceptedAt },
      { status: 201 }
    );
  } catch (error) {
    logger.error('Order consent not saved', {
      orderId: body.orderId,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { success: false, error: 'Not saved' },
      { status: 500 }
    );
  }
}
