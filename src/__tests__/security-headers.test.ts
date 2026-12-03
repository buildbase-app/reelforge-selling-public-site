// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import {
  API_CSP,
  apiSecurityHeaders,
  createNonce,
  mediaOrigin,
  pageCsp,
  pageScope,
  usesStripeConnect,
} from '@/lib/security/csp';
import { refuseCrossSiteRequest } from '@/lib/security/request-guard';
import { proxy } from '@/proxy';

/**
 * Content Security Policy, security headers and the same-origin guard
 * (private security review SEC-12, SEC-14, SEC-15).
 */

const SITE = 'https://reelforge.example';
const BB = 'https://api.example.test';

function directive(csp: string, name: string): string {
  return (
    csp
      .split(';')
      .map((d) => d.trim())
      .find((d) => d === name || d.startsWith(`${name} `)) ?? ''
  );
}

describe('pageScope', () => {
  it.each([
    ['/', 'public'],
    ['/pricing', 'public'],
    ['/docs/install', 'public'],
    ['/licence', 'public'],
    ['/order', 'private'],
    ['/order/', 'private'],
    ['/en/order', 'private'],
    ['/dashboard', 'private'],
    ['/dashboard/licences', 'private'],
    ['/de/dashboard/licences', 'private'],
    ['/orders-faq', 'public'],
    ['/dashboards', 'public'],
    ['/signin', 'private'],
  ])('%s is %s', (path, scope) => {
    expect(pageScope(path)).toBe(scope);
  });
});

describe('createNonce', () => {
  it('is unique and 128 bits of base64', () => {
    const nonces = new Set(Array.from({ length: 1000 }, () => createNonce()));
    expect(nonces.size).toBe(1000);
    for (const n of nonces) expect(n).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});

describe('pageCsp (production)', () => {
  const nonce = 'TESTNONCE0000000000000==';
  const pub = pageCsp({ nonce, scope: 'public', buildbaseServerUrl: BB });
  const priv = pageCsp({ nonce, scope: 'private', buildbaseServerUrl: BB });

  it('allows scripts by nonce only, with strict-dynamic', () => {
    for (const csp of [pub, priv]) {
      const scripts = directive(csp, 'script-src');
      expect(scripts).toContain(`'nonce-${nonce}'`);
      expect(scripts).toContain("'strict-dynamic'");
      expect(scripts).not.toContain('unsafe-inline');
      expect(scripts).not.toContain('unsafe-eval');
    }
  });

  it('keeps third-party scripts and their hosts off private pages', () => {
    expect(directive(pub, 'script-src')).toContain(
      'https://www.ship-or-die.com'
    );
    expect(priv).not.toContain('ship-or-die');
    expect(priv).not.toContain('cloudflareinsights');
  });

  it('lists exact origins in connect-src', () => {
    for (const csp of [pub, priv]) {
      const connect = directive(csp, 'connect-src').split(' ');
      expect(connect).toContain("'self'");
      expect(connect).toContain(BB);
      expect(connect).toContain('wss://api.example.test');
      expect(connect).not.toContain('https:');
    }
    expect(directive(priv, 'connect-src')).toBe(
      `connect-src 'self' ${BB} wss://api.example.test`
    );
  });

  it('sets the locked-down directives', () => {
    for (const csp of [pub, priv]) {
      expect(directive(csp, 'object-src')).toBe("object-src 'none'");
      expect(directive(csp, 'base-uri')).toBe("base-uri 'self'");
      expect(directive(csp, 'frame-ancestors')).toBe("frame-ancestors 'none'");
      expect(directive(csp, 'form-action')).toBe("form-action 'self'");
      expect(directive(csp, 'frame-src')).toBe("frame-src 'self'");
      // Sentry Replay's compression worker starts from a blob: URL (#739).
      expect(directive(csp, 'worker-src')).toBe("worker-src 'self' blob:");
      expect(directive(csp, 'media-src')).toContain(
        'https://media.reelforge.buildbase.app'
      );
      expect(directive(csp, 'img-src')).not.toBe('');
      expect(directive(csp, 'upgrade-insecure-requests')).not.toBe('');
    }
  });

  it('development adds eval for React tooling and no https upgrade', () => {
    const dev = pageCsp({ nonce, scope: 'public', dev: true });
    expect(directive(dev, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(dev, 'script-src')).not.toContain('unsafe-inline');
    expect(dev).not.toContain('upgrade-insecure-requests');
  });
});

describe('Stripe Connect on the affiliate page (issue #185)', () => {
  const nonce = 'TESTNONCE0000000000000==';

  it('applies to the affiliate page only, with or without a locale', () => {
    expect(usesStripeConnect('/dashboard/affiliate')).toBe(true);
    expect(usesStripeConnect('/en/dashboard/affiliate')).toBe(true);
    expect(usesStripeConnect('/dashboard/licences')).toBe(false);
    expect(usesStripeConnect('/pricing')).toBe(false);
    expect(usesStripeConnect('/dashboard/affiliates-old')).toBe(false);
  });

  it("allows Stripe's hosts only when asked", () => {
    const off = pageCsp({ nonce, scope: 'private', buildbaseServerUrl: BB });
    expect(off).not.toContain('stripe.com');
    expect(directive(off, 'frame-src')).toBe("frame-src 'self'");

    const on = pageCsp({
      nonce,
      scope: 'private',
      buildbaseServerUrl: BB,
      stripeConnect: true,
    });
    expect(directive(on, 'frame-src')).toBe(
      "frame-src 'self' https://connect-js.stripe.com https://js.stripe.com"
    );
    expect(directive(on, 'script-src')).toContain(
      'https://connect-js.stripe.com'
    );
    expect(directive(on, 'script-src')).toContain("'strict-dynamic'");
    expect(directive(on, 'connect-src').split(' ')).toContain(
      'https://api.stripe.com'
    );
  });
});

describe('media hosts during the move (studio issue #620)', () => {
  it('allows both the RenderWeld and the old media host', () => {
    const csp = pageCsp({ nonce: 'n', scope: 'public' });
    expect(directive(csp, 'media-src')).toBe(
      "media-src 'self' blob: https://media.reelforge.buildbase.app https://media.renderweld.com"
    );
  });

  it('keeps both hosts when GALLERY_MEDIA_URL points at the new one', () => {
    const csp = pageCsp({
      nonce: 'n',
      scope: 'public',
      galleryMediaUrl: 'https://media.renderweld.com',
    });
    expect(directive(csp, 'media-src')).toBe(
      "media-src 'self' blob: https://media.renderweld.com https://media.reelforge.buildbase.app"
    );
  });

  it('keeps a preview origin on its own', () => {
    const csp = pageCsp({
      nonce: 'n',
      scope: 'private',
      galleryMediaUrl: 'http://localhost:8080/reels',
    });
    expect(directive(csp, 'media-src')).toBe(
      "media-src 'self' blob: http://localhost:8080"
    );
  });
});

describe('gallery media origin', () => {
  it('uses the R2 custom domain by default', () => {
    expect(mediaOrigin(undefined)).toBe(
      'https://media.reelforge.buildbase.app'
    );
  });

  it("uses only GALLERY_MEDIA_URL's origin", () => {
    expect(mediaOrigin('https://cdn.example.com/reels/x.json?y=1')).toBe(
      'https://cdn.example.com'
    );
  });

  it('falls back for invalid or non-http values', () => {
    expect(mediaOrigin('not a url')).toBe(
      'https://media.reelforge.buildbase.app'
    );
    expect(mediaOrigin('javascript:alert(1)')).toBe(
      'https://media.reelforge.buildbase.app'
    );
    expect(mediaOrigin('https://a.example.com; script-src *')).not.toContain(
      ';'
    );
  });

  it('puts the configured origin in media-src', () => {
    const csp = pageCsp({
      nonce: 'N',
      scope: 'public',
      galleryMediaUrl: 'http://localhost:9000/gallery',
    });
    expect(directive(csp, 'media-src')).toBe(
      "media-src 'self' blob: http://localhost:9000"
    );
  });
});

describe('apiSecurityHeaders', () => {
  it('locks API responses down and never caches personal data', () => {
    const h = apiSecurityHeaders('/api/auth/session');
    expect(h['Content-Security-Policy']).toBe(API_CSP);
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['Referrer-Policy']).toBe('no-referrer');
    expect(h['Strict-Transport-Security']).toBe(
      'max-age=63072000; includeSubDomains; preload'
    );
    expect(h['Cache-Control']).toBe('no-store');
    expect(apiSecurityHeaders('/api/health')['Cache-Control']).toBeUndefined();
  });
});

function req(
  path: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  } = {}
): NextRequest {
  return new NextRequest(new URL(path, SITE), {
    method: init.method ?? 'GET',
    headers: init.headers,
    body: init.body,
  });
}

describe('refuseCrossSiteRequest', () => {
  const json = { 'content-type': 'application/json' };

  it('lets safe methods through', () => {
    expect(refuseCrossSiteRequest(req('/api/auth/session'))).toBeNull();
  });

  it('refuses a form-shaped text/plain POST', () => {
    const res = refuseCrossSiteRequest(
      req('/api/auth/token', {
        method: 'POST',
        headers: { 'content-type': 'text/plain', origin: SITE },
        body: '{}',
      })
    );
    expect(res?.status).toBe(415);
  });

  it('refuses a POST from another origin', () => {
    const res = refuseCrossSiteRequest(
      req('/api/auth/token', {
        method: 'POST',
        headers: { ...json, origin: 'https://other.example' },
        body: '{}',
      })
    );
    expect(res?.status).toBe(403);
  });

  it('refuses a sibling subdomain (same-site, not same-origin)', () => {
    const res = refuseCrossSiteRequest(
      req('/api/events', {
        method: 'POST',
        headers: { ...json, 'sec-fetch-site': 'same-site' },
        body: '{}',
      })
    );
    expect(res?.status).toBe(403);
  });

  it('refuses an opaque origin and a cross-site DELETE', () => {
    expect(
      refuseCrossSiteRequest(
        req('/api/auth/signout', {
          method: 'POST',
          headers: { ...json, origin: 'null' },
          body: '{}',
        })
      )?.status
    ).toBe(403);
    expect(
      refuseCrossSiteRequest(
        req('/api/user/delete', {
          method: 'DELETE',
          headers: { origin: 'https://other.example' },
        })
      )?.status
    ).toBe(403);
  });

  it('lets a same-origin JSON request through', () => {
    expect(
      refuseCrossSiteRequest(
        req('/api/notifications/preferences', {
          method: 'PATCH',
          headers: { ...json, origin: SITE, 'sec-fetch-site': 'same-origin' },
          body: '{}',
        })
      )
    ).toBeNull();
  });

  it('leaves server-to-server routes to their own authentication', () => {
    for (const path of [
      '/api/webhooks/buildbase',
      '/api/buildbase/provision',
      '/api/auth/oauth2-token',
      '/api/mcp',
    ]) {
      expect(
        refuseCrossSiteRequest(
          req(path, {
            method: 'POST',
            headers: { 'content-type': 'text/plain' },
            body: 'x',
          })
        )
      ).toBeNull();
    }
  });
});

/** A request with a session cookie (its value is checked by BuildBase, not here). */
const SIGNED_IN = 'bb-session-id=s1';

describe('proxy', () => {
  function nonceOf(res: Response): string {
    const csp = res.headers.get('content-security-policy') ?? '';
    return /'nonce-([^']+)'/.exec(csp)?.[1] ?? '';
  }

  it('sends a fresh nonce on every page and forwards it to rendering', () => {
    const a = proxy(req('/'));
    const b = proxy(req('/'));
    expect(nonceOf(a)).not.toBe('');
    expect(nonceOf(a)).not.toBe(nonceOf(b));
    // Request headers forwarded by the locale middleware to the page.
    expect(a.headers.get('x-middleware-request-x-nonce')).toBe(nonceOf(a));
    expect(a.headers.get('x-middleware-request-x-page-scope')).toBe('public');
    expect(a.headers.get('x-middleware-request-content-security-policy')).toBe(
      a.headers.get('content-security-policy')
    );
    expect(
      directive(a.headers.get('content-security-policy') ?? '', 'script-src')
    ).not.toContain('unsafe-inline');
  });

  it('overwrites a client-sent nonce or scope', () => {
    const res = proxy(
      req('/dashboard/licences', {
        headers: {
          'x-nonce': 'evil',
          'x-page-scope': 'public',
          cookie: SIGNED_IN,
        },
      })
    );
    expect(res.headers.get('x-middleware-request-x-nonce')).not.toBe('evil');
    expect(res.headers.get('x-middleware-request-x-page-scope')).toBe(
      'private'
    );
  });

  it('gives order, account and sign-in pages the private policy', () => {
    for (const path of [
      '/dashboard/orders/order_1',
      '/dashboard/licences',
      '/signin',
    ]) {
      const res = proxy(req(path, { headers: { cookie: SIGNED_IN } }));
      const csp = res.headers.get('content-security-policy') ?? '';
      expect(csp).not.toContain('ship-or-die');
      expect(res.headers.get('referrer-policy')).toBe('no-referrer');
      expect(res.headers.get('strict-transport-security')).toContain(
        'max-age=63072000'
      );
    }
  });

  it('puts security headers on /api responses', () => {
    const res = proxy(req('/api/health'));
    expect(res.headers.get('content-security-policy')).toBe(API_CSP);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('strict-transport-security')).toContain(
      'includeSubDomains'
    );
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });

  it('refuses a cross-site sign-in POST before it reaches the route', () => {
    const res = proxy(
      req('/api/auth/token', {
        method: 'POST',
        headers: {
          'content-type': 'text/plain',
          origin: 'https://other.example',
        },
        body: '{"code":"x"}',
      })
    );
    expect(res.status).toBe(415);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
});

describe('private pages (sign-in first, under /dashboard)', () => {
  function location(res: Response): string {
    return (
      new URL(res.headers.get('location') ?? '', SITE).pathname +
      new URL(res.headers.get('location') ?? '', SITE).search
    );
  }

  it('sends a signed-out visitor on any /dashboard page to sign in, then back', () => {
    for (const path of [
      '/dashboard',
      '/dashboard/orders/order_1',
      '/dashboard/orders?ref=abc',
      '/de/dashboard/licences',
    ]) {
      const res = proxy(req(path));
      expect(res.status).toBe(307);
      expect(location(res)).toBe(`/signin?next=${encodeURIComponent(path)}`);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    }
  });

  it('lets a signed-in visitor, and a sign-in return, through', () => {
    expect(
      proxy(
        req('/dashboard/orders/order_1', { headers: { cookie: SIGNED_IN } })
      ).status
    ).not.toBe(307);
    // BuildBase's sign-in comes back with a code before the cookie is set.
    const back = proxy(req('/dashboard/orders?ref=abc&code=c1&state=s1'));
    expect(back.headers.get('location')).toBeNull();
  });

  it('moves old /order links to the dashboard, dropping a guest token', () => {
    const cases: [string, string][] = [
      [
        '/order?id=6b0b3cd7f87a00bdf4bea1dc',
        '/dashboard/orders/6b0b3cd7f87a00bdf4bea1dc',
      ],
      ['/order?order=o_1&token=secret', '/dashboard/orders/o_1'],
      ['/order?ref=abc123', '/dashboard/orders?ref=abc123'],
      ['/order', '/dashboard/orders'],
      ['/en/order?id=o_2', '/dashboard/orders/o_2'],
      // Not an id: no path injection, just the orders page.
      ['/order?id=../../evil', '/dashboard/orders'],
      ['/order?id=%2F%2Fevil.example', '/dashboard/orders'],
    ];
    for (const [from, to] of cases) {
      const res = proxy(req(from));
      expect(res.status).toBe(308);
      expect(location(res)).toBe(to);
      expect(res.headers.get('location')).not.toContain('token');
      expect(new URL(res.headers.get('location')!, SITE).origin).toBe(
        new URL(SITE).origin
      );
    }
  });

  it('leaves public pages alone, signed out', () => {
    for (const path of ['/', '/pricing', '/orders-faq', '/dashboards']) {
      expect(proxy(req(path)).headers.get('location')).toBeNull();
    }
  });
});
