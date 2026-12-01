// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Per-visitor rate limits on the API routes anyone can call (issue #112).
 * The Cloudflare bindings are replaced with counters that allow `limit`
 * calls per key, so the tests see exactly what the routes ask for.
 */

vi.mock('server-only', () => ({}));

const calls: Array<{ bucket: string; key: string }> = [];
let bindings: Record<string, unknown> = {};

function counter(bucket: string, limit: number) {
  const seen = new Map<string, number>();
  return {
    limit: async ({ key }: { key: string }) => {
      calls.push({ bucket, key });
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      return { success: n <= limit };
    },
  };
}

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: () => ({ env: bindings, ctx: undefined }),
}));

const BASE = 'https://renderweld.test';

beforeAll(() => {
  process.env.SKIP_ENV_VALIDATION = 'true';
  process.env.SYSTEM_SECRET = 'test-only-not-a-secret-0123456789abcdef';
  process.env.NEXT_PUBLIC_BUILDBASE_SERVER_URL = 'https://api.example.test/';
  process.env.NEXT_PUBLIC_BUILDBASE_ORG_ID = 'org1';
  process.env.NEXT_PUBLIC_BUILDBASE_FEATURE_REQUEST_FORM_ID = 'feat1';
});

afterEach(() => {
  calls.length = 0;
  bindings = {};
  vi.unstubAllGlobals();
});

function formPost(ip?: string) {
  return new NextRequest(new URL('/api/public-forms/feature/submit', BASE), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(ip ? { 'cf-connecting-ip': ip } : {}),
    },
    body: JSON.stringify({ message: 'hi' }),
  });
}

const formParams = {
  params: Promise.resolve({ form: 'feature', step: 'submit' }),
};

function stubUpstream() {
  const fetchMock = vi.fn(async () =>
    Response.json({ success: true }, { status: 201 })
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('rateLimit', () => {
  it('lets a call through with no binding (local dev, tests)', async () => {
    const { rateLimit } = await import('@/lib/security/rate-limit');
    const req = new Request(BASE, {
      headers: { 'cf-connecting-ip': '203.0.113.7' },
    });
    expect(await rateLimit(req, 'RL_FORMS', 'x')).toBeNull();
  });

  it('lets a call through with no visitor IP', async () => {
    bindings = { RL_FORMS: counter('RL_FORMS', 0) };
    const { rateLimit } = await import('@/lib/security/rate-limit');
    expect(await rateLimit(new Request(BASE), 'RL_FORMS', 'x')).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('lets a call through when the limiter itself fails', async () => {
    bindings = {
      RL_FORMS: {
        limit: async () => {
          throw new Error('unavailable');
        },
      },
    };
    const { rateLimit } = await import('@/lib/security/rate-limit');
    const req = new Request(BASE, {
      headers: { 'cf-connecting-ip': '203.0.113.7' },
    });
    expect(await rateLimit(req, 'RL_FORMS', 'x')).toBeNull();
  });

  it('keys by the Cloudflare visitor IP, never X-Forwarded-For', async () => {
    bindings = { RL_AUTH: counter('RL_AUTH', 5) };
    const { rateLimit } = await import('@/lib/security/rate-limit');
    const req = new Request(BASE, {
      headers: {
        'cf-connecting-ip': '203.0.113.7',
        'x-forwarded-for': '198.51.100.1',
      },
    });
    await rateLimit(req, 'RL_AUTH', 'auth-token');
    expect(calls).toEqual([
      { bucket: 'RL_AUTH', key: 'auth-token:203.0.113.7' },
    ]);
  });
});

describe('rateLimit with no binding (#888)', () => {
  it('warns once per process start and still lets every call through', async () => {
    vi.resetModules();
    const warn = vi.fn();
    vi.doMock('@/lib/logger', () => ({
      logger: { warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() },
    }));
    const { rateLimit } = await import('@/lib/security/rate-limit');
    const req = new Request(BASE, {
      headers: { 'cf-connecting-ip': '203.0.113.7' },
    });
    expect(await rateLimit(req, 'RL_FORMS', 'x')).toBeNull();
    expect(await rateLimit(req, 'RL_AUTH', 'y')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/binding missing/);
    vi.doUnmock('@/lib/logger');
    vi.resetModules();
  });
});

describe('/api/public-forms submit', () => {
  it('passes the first calls on and answers 429 past the limit, without calling BuildBase', async () => {
    bindings = { RL_FORMS: counter('RL_FORMS', 2) };
    const upstream = stubUpstream();
    const { POST } = await import('@/app/api/public-forms/[form]/[step]/route');

    expect((await POST(formPost('203.0.113.7'), formParams)).status).toBe(201);
    expect((await POST(formPost('203.0.113.7'), formParams)).status).toBe(201);
    const refused = await POST(formPost('203.0.113.7'), formParams);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('60');
    expect(upstream).toHaveBeenCalledTimes(2);

    // Another visitor is not affected.
    expect((await POST(formPost('198.51.100.9'), formParams)).status).toBe(201);
  });
});

describe('/api/auth/token', () => {
  it('is refused past the limit before the code is exchanged', async () => {
    bindings = { RL_AUTH: counter('RL_AUTH', 0) };
    const upstream = stubUpstream();
    const { POST } = await import('@/app/api/auth/token/route');
    const res = await POST(
      new NextRequest(new URL('/api/auth/token', BASE), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: BASE,
          'cf-connecting-ip': '203.0.113.7',
        },
        body: JSON.stringify({ code: 'abc' }),
      })
    );
    expect(res.status).toBe(429);
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe('/api/health?deep=true', () => {
  it('is refused past the limit; the plain check is not limited', async () => {
    bindings = { RL_PUBLIC: counter('RL_PUBLIC', 0) };
    const { GET } = await import('@/app/api/health/route');
    const headers = { 'cf-connecting-ip': '203.0.113.7' };
    expect(
      (await GET(new Request(`${BASE}/api/health?deep=true`, { headers })))
        .status
    ).toBe(429);
    expect(
      (await GET(new Request(`${BASE}/api/health`, { headers }))).status
    ).toBe(200);
  });
});
