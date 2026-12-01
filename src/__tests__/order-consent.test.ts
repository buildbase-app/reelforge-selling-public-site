// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * POST /api/store/consent keeps what a buyer ticked against their own
 * BuildBase order (studio issues #565, #588, #768): the version of each
 * legal document, the noncommercial promise on a free claim, and the time.
 */

vi.mock('server-only', () => ({}));

const session = {
  value: null as null | {
    userId: string;
    bb: { commerce: { order: ReturnType<typeof vi.fn> } };
  },
};
vi.mock('@/lib/server-auth', () => ({
  getSessionContext: async () => session.value,
}));

const { upsert, audit } = vi.hoisted(() => ({
  upsert: vi.fn(),
  audit: vi.fn(),
}));
vi.mock('@/lib/db', () => ({
  prisma: { orderConsent: { upsert, findUnique: vi.fn() } },
  setAuditContext: (ctx: unknown) => audit(ctx),
}));

import { POST } from '@/app/api/store/consent/route';
import { orderConsentSchema } from '@/lib/store/order-consent';

const order = vi.fn();

function post(body: unknown): NextRequest {
  return new NextRequest('http://localhost:3000/api/store/consent', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'cf-connecting-ip': '1.2.3.4',
    },
    body: JSON.stringify(body),
  });
}

const PAID = {
  orderId: 'ord_paid1',
  kind: 'checkout',
  versions: {
    terms: '2026-11-30',
    licence: '2026-11-30',
    refund: '2026-11-30',
  },
  noncommercial: false,
};
const FREE = {
  orderId: 'ord_free1',
  kind: 'free_claim',
  versions: { terms: '2026-11-30', licence: '2026-11-30' },
  noncommercial: true,
};

beforeEach(() => {
  order.mockReset();
  order.mockResolvedValue({ _id: 'ord' });
  upsert.mockReset();
  upsert.mockResolvedValue({ acceptedAt: new Date('2026-11-30T10:00:00Z') });
  audit.mockReset();
  session.value = { userId: 'user_1', bb: { commerce: { order } } };
});

describe('POST /api/store/consent', () => {
  it('refuses a caller with no session, before touching anything', async () => {
    session.value = null;
    const res = await POST(post(PAID));
    expect(res.status).toBe(401);
    expect(order).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('keeps a paid order’s versions; the first acceptance stands', async () => {
    const res = await POST(post(PAID));
    expect(res.status).toBe(201);
    expect(order).toHaveBeenCalledWith('ord_paid1');
    expect(upsert).toHaveBeenCalledWith({
      where: { orderId: 'ord_paid1' },
      create: {
        orderId: 'ord_paid1',
        kind: 'checkout',
        termsVersion: '2026-11-30',
        licenceVersion: '2026-11-30',
        refundVersion: '2026-11-30',
        noncommercial: false,
      },
      update: {},
    });
    // The audit row beside it says who sent it, from where.
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user_1', ipAddress: '1.2.3.4' })
    );
  });

  it('keeps a free claim with its noncommercial promise and no refund version', async () => {
    const res = await POST(post(FREE));
    expect(res.status).toBe(201);
    expect(upsert.mock.calls[0]![0].create).toEqual({
      orderId: 'ord_free1',
      kind: 'free_claim',
      termsVersion: '2026-11-30',
      licenceVersion: '2026-11-30',
      refundVersion: null,
      noncommercial: true,
    });
  });

  it('keeps nothing for an order that is not the caller’s', async () => {
    order.mockRejectedValue(new Error('not found'));
    const res = await POST(post(PAID));
    expect(res.status).toBe(404);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('refuses a malformed record', async () => {
    for (const body of [
      { ...PAID, orderId: '../x' },
      { ...PAID, versions: { ...PAID.versions, terms: 'latest' } },
      { ...PAID, versions: { terms: '2026-11-30', licence: '2026-11-30' } },
      { ...PAID, kind: 'gift' },
      // A free Personal claim without the noncommercial promise (#768).
      { ...FREE, noncommercial: false },
    ]) {
      const res = await POST(post(body));
      expect(res.status).toBe(400);
    }
    expect(upsert).not.toHaveBeenCalled();
  });

  it('says so when the record cannot be saved', async () => {
    upsert.mockRejectedValue(new Error('D1 down'));
    const res = await POST(post(PAID));
    expect(res.status).toBe(500);
  });
});

describe('orderConsentSchema', () => {
  it('takes a licence by its own version number, or the older summary date', () => {
    for (const licence of ['1.0', '1.0.0', '2026-11-30'])
      expect(
        orderConsentSchema.safeParse({
          ...PAID,
          versions: { ...PAID.versions, licence },
        }).success
      ).toBe(true);
    for (const licence of ['latest', '1', 'v1.0', ''])
      expect(
        orderConsentSchema.safeParse({
          ...PAID,
          versions: { ...PAID.versions, licence },
        }).success
      ).toBe(false);
  });

  it('needs the refund version on a paid order', () => {
    expect(orderConsentSchema.safeParse(PAID).success).toBe(true);
    expect(
      orderConsentSchema.safeParse({ ...PAID, versions: FREE.versions }).success
    ).toBe(false);
  });

  it('needs the noncommercial promise on a free Personal claim (#768)', () => {
    expect(orderConsentSchema.safeParse(FREE).success).toBe(true);
    expect(
      orderConsentSchema.safeParse({ ...FREE, noncommercial: false }).success
    ).toBe(false);
    // A paid order makes no such promise, and needs none.
    expect(
      orderConsentSchema.safeParse({ ...PAID, noncommercial: false }).success
    ).toBe(true);
  });
});
