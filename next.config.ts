import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import bundleAnalyzer from '@next/bundle-analyzer';
import { withSentryConfig, type SentryBuildOptions } from '@sentry/nextjs';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/**
 * The test copy (https://dev.renderweld.com, formerly
 * https://reelforge-dev.buildbase.app) must not be indexed.
 * NEXT_PUBLIC_SITE_URL is the dev URL in that build (`npm run deploy:dev`)
 * and the production URL otherwise (.env.production).
 */
const isNoindexSite = /reelforge-dev|\/\/dev\.renderweld\.com/.test(
  process.env.NEXT_PUBLIC_SITE_URL ?? ''
);

const nextConfig: NextConfig = {
  // No `x-powered-by: Next.js` header.
  poweredByHeader: false,
  // `next dev` would otherwise append a block to AGENTS.md on every start
  // (a maintainer-only file); this repo's agent rules live there already.
  agentRules: false,
  // Next 16.4's dev server checks parallel-route slots without their
  // default.tsx files (`next build` passes them), so it reports every page
  // under (app) as "not part of a complete route" and answers 404 for
  // /pricing, /order and /dashboard. Builds keep strict matching.
  ...(process.env.NODE_ENV === 'development'
    ? { deprecated: { looseRouteMatching: true as const } }
    : {}),
  // Other names people type for the sign-in page (studio issue #597). A
  // redirect keeps the query, so ?next= goes along.
  async redirects() {
    return [
      { source: '/login', destination: '/signin', permanent: true },
      { source: '/sign-in', destination: '/signin', permanent: true },
      // The waitlist is gone (RenderWeld is on sale); old links and
      // bookmarks land on the prices.
      { source: '/waitlist', destination: '/pricing', permanent: true },
      // /trust: how to check that an image is the official, signed build
      // (studio issue #117). The steps live in the Docker install guide.
      {
        source: '/trust',
        destination: '/docs/install/docker#verify-the-image',
        permanent: false,
      },
      // Account pages that BuildBase's account window now covers (profile,
      // security, team, billing, notifications); old links land on Licences.
      // Not permanent, in case a page comes back.
      {
        source:
          '/dashboard/:page(inbox|invoices|notifications|profile|security|settings|team)',
        destination: '/dashboard/licences',
        permanent: false,
      },
    ];
  },
  async headers() {
    return isNoindexSite
      ? [
          {
            source: '/:path*',
            headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
          },
        ]
      : [];
  },
  // Next.js externalises @prisma/client and traces the whole package, which
  // drags in the Prisma CLI, its dev server (PGlite) and query compilers for
  // every database. OpenNext bundles every traced .wasm into the Worker, which
  // pushed it past Cloudflare's 64 MiB limit. The app only needs the SQLite
  // compiler that the generated client (src/generated/prisma) ships itself.
  outputFileTracingExcludes: {
    '*': [
      'node_modules/prisma/**',
      'node_modules/@prisma/dev/**',
      'node_modules/@prisma/engines/**',
      'node_modules/@prisma/fetch-engine/**',
      'node_modules/@prisma/studio-core/**',
      'node_modules/@prisma/streams-local/**',
      'node_modules/@prisma/query-plan-executor/**',
      'node_modules/@electric-sql/**',
      'node_modules/@prisma/client/runtime/*.{cockroachdb,mysql,postgresql,sqlserver}.*',
      'node_modules/@prisma/client/runtime/*.{cockroachdb,mysql,postgresql,sqlserver}.wasm*',
    ],
  },
};

// Compose plugins: first intl, then bundle analyzer
const composedConfig = withBundleAnalyzer(withNextIntl(nextConfig));

// Only wrap with Sentry if DSN is configured. Leave NEXT_PUBLIC_SENTRY_DSN
// unset for Cloudflare Workers builds: @sentry/nextjs's server SDK targets
// Node.js and Vercel's edge runtime, not workerd (see DEPLOY_CLOUDFLARE.md).
const isSentryEnabled = !!process.env.NEXT_PUBLIC_SENTRY_DSN;

// Sentry configuration options
const sentryConfig: SentryBuildOptions = {
  // Suppress source map upload logs
  silent: !process.env.CI,

  // Upload source maps for better stack traces
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Route browser requests to Sentry through a Next.js rewrite
  // to circumvent ad-blockers (optional)
  tunnelRoute: '/monitoring',

  // Source map options
  sourcemaps: {
    // Delete source maps after upload to hide them from clients
    deleteSourcemapsAfterUpload: true,
  },

  // Bundle size optimizations
  bundleSizeOptimizations: {
    // Tree-shake Sentry debug statements
    excludeDebugStatements: true,
  },

  // Webpack-specific options
  webpack: {
    // Enable component annotations for better error context
    reactComponentAnnotation: {
      enabled: true,
    },
    // Automatically instrument API routes
    autoInstrumentServerFunctions: true,
    autoInstrumentMiddleware: true,
    autoInstrumentAppDirectory: true,
  },
};

// Export with or without Sentry wrapper based on configuration
export default isSentryEnabled
  ? withSentryConfig(composedConfig, sentryConfig)
  : composedConfig;

// Gives `next dev` the Cloudflare bindings from wrangler.jsonc (a local D1
// for `DB`), so getCloudflareContext() works outside the Workers runtime.
initOpenNextCloudflareForDev();
