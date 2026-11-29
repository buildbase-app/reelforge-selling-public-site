// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * /api/auth/oauth2-token mirrors the user the platform vouched for into the
 * store's database. It must key that row by the BuildBase user id, as the
 * web sign-in does (studio issue #601), never by email: an `upsert` where
 * email would rewrite the id of a row that still holds the address of an
 * account that changed it, handing that row to another account.
 */

const mirrorUser = vi.fn(async () => {});
const upsert = vi.fn(async () => ({}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/user-mirror', () => ({ mirrorUser }));
vi.mock('@/lib/db', () => ({
  prisma: { user: { upsert } },
  setAuditContext: () => {},
}));

const claims = {
  id: 'user-b',
  email: 'moved@example.test',
  name: 'B',
  image: '',
  role: 'user',
  emailVerified: true,
  blocked: false,
};

vi.mock('@buildbase/sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@buildbase/sdk')>();
  return {
    ...actual,
    handleAppTokenRequest: async (options: {
      mintToken: (c: typeof claims) => Promise<string>;
    }) => ({
      status: 200,
      body: { success: true, token: await options.mintToken(claims) },
    }),
    mintAgentToken: () => 'minted',
  };
});

beforeAll(() => {
  process.env.SKIP_ENV_VALIDATION = 'true';
  process.env.SYSTEM_SECRET = 'test-only-not-a-secret-0123456789abcdef';
  process.env.BUILDBASE_CLIENT_SECRET = 'test-client-secret';
});

beforeEach(() => {
  mirrorUser.mockClear();
  upsert.mockClear();
});

function call() {
  return new NextRequest('http://localhost:3000/api/auth/oauth2-token', {
    method: 'POST',
    headers: { authorization: 'Bearer platform-jwt' },
  });
}

describe('agent token user mirror', () => {
  it('writes the mirror by user id, never by email', async () => {
    const { POST } = await import('@/app/api/auth/oauth2-token/route');
    const res = await POST(call());
    expect(res.status).toBe(200);
    expect(mirrorUser).toHaveBeenCalledWith(
      'user-b',
      expect.objectContaining({ email: 'moved@example.test' })
    );
    expect(upsert).not.toHaveBeenCalled();
  });

  it('still mints the token when the mirror write fails', async () => {
    mirrorUser.mockRejectedValueOnce(new Error('db down'));
    const { POST } = await import('@/app/api/auth/oauth2-token/route');
    const res = await POST(call());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, token: 'minted' });
  });
});
