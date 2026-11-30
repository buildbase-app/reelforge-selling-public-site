// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { parseBillingDetails } from '@/lib/store/billing-details';

/**
 * The optional company name, address and VAT ID on an order's invoice
 * (studio issue #568): checked the same way everywhere, and kept only for
 * the signed-in buyer's own order.
 */

const state = vi.hoisted(() => ({
  session: { sessionId: 's1', userId: 'u1' } as {
    sessionId: string;
    userId: string;
  } | null,
  ownOrders: new Set(['order_1']),
  upsert: vi.fn(async (args: { create: object }) => args.create),
  deleteMany: vi.fn(async () => ({ count: 1 })),
  findUnique: vi.fn(async (): Promise<unknown> => null),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server-auth', () => ({
  getSessionContext: async () => state.session,
}));
vi.mock('@/lib/buildbase', () => ({
  client: {
    forSession: () => ({
      orders: {
        get: async (id: string) => {
          if (!state.ownOrders.has(id)) throw new Error('Not found');
          return { _id: id };
        },
      },
    }),
  },
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    orderBilling: {
      upsert: state.upsert,
      deleteMany: state.deleteMany,
      findUnique: state.findUnique,
    },
  },
  setAuditContext: vi.fn(),
}));

function put(id: string, body: unknown) {
  return [
    new NextRequest(`http://localhost/api/orders/${id}/billing`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  ] as const;
}

afterEach(() => {
  state.session = { sessionId: 's1', userId: 'u1' };
  state.upsert.mockClear();
  state.deleteMany.mockClear();
  state.findUnique.mockClear();
});

describe('parseBillingDetails', () => {
  it('trims each field, keeps address lines and upper-cases the VAT ID', () => {
    expect(
      parseBillingDetails({
        company: '  Studio  Ltd ',
        address: ' 1 Main St \r\n\r\n 10115 Berlin ',
        vatId: ' de123456789 ',
      })
    ).toEqual({
      ok: true,
      details: {
        company: 'Studio Ltd',
        address: '1 Main St\n10115 Berlin',
        vatId: 'DE123456789',
      },
    });
  });

  it('takes every field as optional', () => {
    expect(parseBillingDetails({})).toEqual({
      ok: true,
      details: { company: '', address: '', vatId: '' },
    });
  });

  it('refuses a VAT ID with other characters, overlong values and non-text', () => {
    expect(parseBillingDetails({ vatId: 'DE<123>' }).ok).toBe(false);
    expect(parseBillingDetails({ company: 'x'.repeat(201) }).ok).toBe(false);
    expect(parseBillingDetails({ address: 'a\nb\nc\nd\ne\nf\ng' }).ok).toBe(
      false
    );
    expect(parseBillingDetails({ company: 42 }).ok).toBe(false);
    expect(parseBillingDetails(null).ok).toBe(false);
  });
});

describe('/api/orders/:id/billing', () => {
  it('saves the details for the signed-in buyer and their own order', async () => {
    const { PUT } = await import('@/app/api/orders/[id]/billing/route');
    const res = await PUT(
      ...put('order_1', { company: 'Studio Ltd', vatId: 'de 123' })
    );
    expect(res.status).toBe(200);
    expect(state.upsert).toHaveBeenCalledWith({
      where: { userId_orderId: { userId: 'u1', orderId: 'order_1' } },
      create: {
        userId: 'u1',
        orderId: 'order_1',
        company: 'Studio Ltd',
        address: null,
        vatId: 'DE 123',
      },
      update: { company: 'Studio Ltd', address: null, vatId: 'DE 123' },
    });
    await expect(res.json()).resolves.toEqual({
      details: { company: 'Studio Ltd', address: '', vatId: 'DE 123' },
    });
  });

  it("answers not found for someone else's order and writes nothing", async () => {
    const { PUT } = await import('@/app/api/orders/[id]/billing/route');
    const res = await PUT(...put('order_other', { company: 'X' }));
    expect(res.status).toBe(404);
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it('removes the details when every field is empty', async () => {
    const { PUT } = await import('@/app/api/orders/[id]/billing/route');
    const res = await PUT(...put('order_1', { company: ' ', vatId: '' }));
    expect(res.status).toBe(200);
    expect(state.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'u1', orderId: 'order_1' },
    });
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it('refuses details that do not pass the check', async () => {
    const { PUT } = await import('@/app/api/orders/[id]/billing/route');
    const res = await PUT(...put('order_1', { vatId: '<script>' }));
    expect(res.status).toBe(400);
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it('reads the saved details, or null', async () => {
    const { GET } = await import('@/app/api/orders/[id]/billing/route');
    const [req, ctx] = put('order_1', {});
    await expect((await GET(req, ctx)).json()).resolves.toEqual({
      details: null,
    });
    state.findUnique.mockImplementationOnce(async () => ({
      company: 'Studio Ltd',
      address: null,
      vatId: 'DE123',
    }));
    const [req2, ctx2] = put('order_1', {});
    await expect((await GET(req2, ctx2)).json()).resolves.toEqual({
      details: { company: 'Studio Ltd', address: '', vatId: 'DE123' },
    });
  });
});
