/**
 * Content Security Policy and the other security headers, built per request
 * by the proxy (src/proxy.ts). Hardening from a private security review
 * (SEC-12, SEC-15).
 *
 * Scripts are allowed by a per-request nonce with 'strict-dynamic': Next.js
 * reads the nonce from the request's CSP header while it renders and puts it
 * on its own scripts, and a script that carries it may load the scripts it
 * needs (the BuildBase SDK's consented tracking tags). Host names in
 * script-src are only a fallback for browsers without CSP level 3.
 *
 * Every page is rendered per request already (the site sends no-store on
 * HTML), so a nonce costs no caching.
 */

/**
 * Pages that show licence keys or account data, and /signin, whose `?next=`
 * can name an order: no third-party scripts and no referrer on these.
 * `/order` only redirects now, but stays private in case an old link lands.
 */
const PRIVATE_PREFIXES = ['/order', '/dashboard', '/signin'] as const;

/** Third-party scripts allowed on public pages only. */
const PUBLIC_SCRIPT_HOSTS = [
  // The Ship or Die hackathon's traffic verification script.
  'https://www.ship-or-die.com',
  // Cloudflare Web Analytics, which the zone can inject.
  'https://static.cloudflareinsights.com',
] as const;

/** Where those scripts report to. */
const PUBLIC_CONNECT_HOSTS = [
  'https://www.ship-or-die.com',
  'https://cloudflareinsights.com',
] as const;

/** Reels and posters (the R2 bucket's custom domain). */
const MEDIA_HOST = 'https://media.reelforge.buildbase.app';

/**
 * The RenderWeld media host (studio issue #620). Allowed next to the old host
 * while the media moves, so pointing GALLERY_MEDIA_URL at it, or cached pages
 * that still name the old host, never break a video. Drop the old host once
 * the move is done.
 */
const NEXT_MEDIA_HOST = 'https://media.renderweld.com';

/**
 * The gallery's media origin for `media-src`: GALLERY_MEDIA_URL's origin when it
 * is a valid http(s) URL (a Worker route, or a local static server for a
 * preview), otherwise the R2 custom domain. Only the origin is used, so a path
 * or query in the variable cannot widen the policy.
 */
export function mediaOrigin(raw: string | undefined): string {
  if (!raw) return MEDIA_HOST;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:')
      return MEDIA_HOST;
    return url.origin;
  } catch {
    return MEDIA_HOST;
  }
}

/**
 * The media-src origins: the configured one, plus the other R2 host while the
 * media moves (#620), so either value of GALLERY_MEDIA_URL keeps both working.
 * Any other origin (a local preview) stays on its own.
 */
function mediaSources(raw: string | undefined): string[] {
  const origin = mediaOrigin(raw);
  return origin === MEDIA_HOST || origin === NEXT_MEDIA_HOST
    ? [...new Set([origin, NEXT_MEDIA_HOST, MEDIA_HOST])]
    : [origin];
}

/**
 * Stripe Connect's embedded screens (the affiliate's payout account, issue
 * #185): Connect.js and Stripe.js load from these hosts, draw in frames
 * from them and call Stripe's API.
 */
const STRIPE_CONNECT_SCRIPT_HOSTS = [
  'https://connect-js.stripe.com',
  'https://js.stripe.com',
] as const;
const STRIPE_CONNECT_API = 'https://api.stripe.com';

/** Pages that mount Stripe Connect: only the affiliate page. */
const STRIPE_CONNECT_PATHS = ['/dashboard/affiliate'] as const;

/** Whether a page path (with or without a locale prefix) mounts Stripe Connect. */
export function usesStripeConnect(pathname: string): boolean {
  const path = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '') || '/';
  return STRIPE_CONNECT_PATHS.some(
    (p) => path === p || path.startsWith(`${p}/`)
  );
}

export type PageScope = 'public' | 'private';

/** Whether a page path (with or without a locale prefix) is private. */
export function pageScope(pathname: string): PageScope {
  const path = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '') || '/';
  return PRIVATE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
    ? 'private'
    : 'public';
}

/** A fresh, unguessable nonce (128 bits, base64). */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/**
 * The BuildBase server the browser talks to: its origin for fetch and the
 * matching ws:/wss: origin for the notification inbox's live connection.
 */
export function buildbaseOrigins(serverUrl: string | undefined): string[] {
  if (!serverUrl) return [];
  try {
    const url = new URL(serverUrl);
    const socket = `${url.protocol === 'https:' ? 'wss' : 'ws'}://${url.host}`;
    return [url.origin, socket];
  } catch {
    return [];
  }
}

export interface PageCspOptions {
  nonce: string;
  scope: PageScope;
  /** `next dev`: React's dev tooling needs eval, and there is no HTTPS. */
  dev?: boolean;
  /** NEXT_PUBLIC_BUILDBASE_SERVER_URL. */
  buildbaseServerUrl?: string;
  /** GALLERY_MEDIA_URL (see mediaOrigin). */
  galleryMediaUrl?: string;
  /** The page mounts Stripe Connect (see usesStripeConnect). */
  stripeConnect?: boolean;
}

/** The Content-Security-Policy for an HTML page. */
export function pageCsp({
  nonce,
  scope,
  dev = false,
  buildbaseServerUrl,
  galleryMediaUrl,
  stripeConnect = false,
}: PageCspOptions): string {
  const isPublic = scope === 'public';
  const stripeHosts = stripeConnect ? STRIPE_CONNECT_SCRIPT_HOSTS : [];
  const bb = buildbaseOrigins(buildbaseServerUrl);
  const directives: string[] = [
    "default-src 'self'",
    [
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
      ...(isPublic ? PUBLIC_SCRIPT_HOSTS : []),
      ...stripeHosts,
      ...(dev ? ["'unsafe-eval'"] : []),
    ].join(' '),
    // Inline style attributes (Radix, sonner, next-themes) need this; styles
    // cannot run code.
    "style-src 'self' 'unsafe-inline'",
    // Avatars and console images come from several https hosts.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    ["media-src 'self' blob:", ...mediaSources(galleryMediaUrl)].join(' '),
    [
      "connect-src 'self'",
      ...bb,
      ...(isPublic ? PUBLIC_CONNECT_HOSTS : []),
      ...(stripeConnect ? [STRIPE_CONNECT_API] : []),
    ]
      .join(' ')
      .trim(),
    ["frame-src 'self'", ...stripeHosts].join(' '),
    // Sentry Session Replay compresses in a worker it starts from a blob:
    // URL; without blob: the browser refuses it on every page (#739).
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // Not in development: it would turn http://localhost calls into https.
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ];
  return directives.join('; ');
}

/** The policy for API responses: they render nothing and load nothing. */
export const API_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * Headers every response gets, pages and /api alike. HSTS is also set at the
 * Cloudflare zone, which takes precedence there.
 */
export function baseSecurityHeaders(scope: PageScope): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    // Private pages can carry an order id in the address: send no referrer.
    'Referrer-Policy':
      scope === 'private' ? 'no-referrer' : 'strict-origin-when-cross-origin',
    'Permissions-Policy':
      'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  };
}

/** API routes that return personal data: never cached. */
const NO_STORE_API_PREFIXES = [
  '/api/auth/',
  '/api/user/',
  '/api/notifications/',
  '/api/events',
  '/api/mcp',
] as const;

/** Security headers for an /api response. */
export function apiSecurityHeaders(pathname: string): Record<string, string> {
  return {
    ...baseSecurityHeaders('private'),
    'Content-Security-Policy': API_CSP,
    ...(NO_STORE_API_PREFIXES.some((p) => pathname.startsWith(p))
      ? { 'Cache-Control': 'no-store' }
      : {}),
  };
}
