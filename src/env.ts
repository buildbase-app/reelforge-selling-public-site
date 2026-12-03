import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/**
 * Environment variables validation using @t3-oss/env-nextjs and Zod
 *
 * This validates environment variables at build time and provides
 * type-safe access throughout the application.
 *
 * Server-side variables are only available on the server.
 * Client-side variables (NEXT_PUBLIC_*) are available everywhere.
 */
export const env = createEnv({
  /**
   * Server-side environment variables schema
   * These are only available on the server.
   */
  server: {
    // Security
    SYSTEM_SECRET: z
      .string()
      .min(32, 'SYSTEM_SECRET must be at least 32 characters for security'),

    // BuildBase (server-side)
    BUILDBASE_CLIENT_SECRET: z
      .string()
      .min(1, 'BUILDBASE_CLIENT_SECRET is required'),

    // BuildBase OAuth2 — used by /api/auth/oauth2-token and /api/auth/oauth2-profile
    // This is the clientSecret from the OAuth2 auth settings (may differ from the main client secret)
    // Organization API token (console → Settings → API keys). Server-only.
    // Used for console content reads (src/lib/platform/content.ts) and the
    // published-items read behind server-rendered prices
    // (src/lib/store/items.ts), whose output is reduced to public fields.
    // Never add a route that uses it for a signed-in visitor without an
    // org-admin check (buildbase-app/reelforge-studio#4).
    BUILDBASE_API_TOKEN: z.string().optional(),
    // Shared secret for the platform's webhook deliveries.
    BUILDBASE_WEBHOOK_SECRET: z.string().optional(),
    BUILDBASE_CONTENT_WEBHOOK_SECRET: z.string().optional(),
    // Incoming webhook (Slack or Discord) for sale, refund and dispute
    // alerts (src/lib/store/sale-alert.ts). A secret: anyone with it can post.
    SALES_ALERT_WEBHOOK_URL: z.string().url().optional(),
    // Own secret for /api/buildbase/provision (a workflow's HTTP Webhook
    // action). Never the webhook signing key.
    BUILDBASE_PROVISION_SECRET: z.string().min(32).optional(),
    BUILDBASE_OAUTH2_CLIENT_ID: z.string().optional(),
    BUILDBASE_OAUTH2_CLIENT_SECRET: z.string().optional(),

    // Sentry (server-side, for source map uploads)
    SENTRY_ORG: z.string().optional(),
    SENTRY_PROJECT: z.string().optional(),
    SENTRY_AUTH_TOKEN: z.string().optional(),

    // Node environment
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
  },

  /**
   * Client-side environment variables schema
   * These are exposed to the browser (prefixed with NEXT_PUBLIC_)
   */
  client: {
    // Site URL
    NEXT_PUBLIC_SITE_URL: z
      .url('NEXT_PUBLIC_SITE_URL must be a valid URL')
      .optional()
      .default('https://example.com'),

    // BuildBase SDK
    NEXT_PUBLIC_BUILDBASE_SERVER_URL: z
      .url('NEXT_PUBLIC_BUILDBASE_SERVER_URL must be a valid URL')
      .optional()
      .default('https://api.console.buildbase.app'),

    NEXT_PUBLIC_BUILDBASE_ORG_ID: z
      .string()
      .min(1, 'NEXT_PUBLIC_BUILDBASE_ORG_ID is required'),

    NEXT_PUBLIC_BUILDBASE_CLIENT_ID: z
      .string()
      .min(1, 'NEXT_PUBLIC_BUILDBASE_CLIENT_ID is required'),

    // Key of a non-production BuildBase environment (console → Environments).
    // Empty or unset means production.
    NEXT_PUBLIC_BUILDBASE_ENVIRONMENT: z.string().optional(),

    NEXT_PUBLIC_BUILDBASE_REDIRECT_URL: z
      .url('NEXT_PUBLIC_BUILDBASE_REDIRECT_URL must be a valid URL')
      .optional()
      .default('http://localhost:3000'),

    // Sentry (client-side)
    NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),

    // Public support address shown on /contact, /help, order pages and in agent
    // documents. Optional: without it those pages link to /contact and /help.
    NEXT_PUBLIC_SUPPORT_EMAIL: z.email().optional(),

    // The seller's tax number printed on invoices (for example a VAT
    // registration number). Optional: without it invoices show none.
    NEXT_PUBLIC_SELLER_TAX_ID: z.string().optional(),

    // BuildBase form shown on /contact (console: Forms). Optional: without it
    // the page lists only its email addresses.
    NEXT_PUBLIC_BUILDBASE_CONTACT_FORM_ID: z.string().optional(),

    // BuildBase forms shown on /feedback. Optional: without one, its form is
    // left off the page and the page points to /contact.
    NEXT_PUBLIC_BUILDBASE_FEATURE_REQUEST_FORM_ID: z.string().optional(),
    NEXT_PUBLIC_BUILDBASE_TEMPLATE_REQUEST_FORM_ID: z.string().optional(),

    // The BuildBase affiliate program people join from /dashboard/affiliate
    // (console: Selling → Affiliates). Optional: without it the page says
    // the program is not open and nothing links to it.
    NEXT_PUBLIC_BUILDBASE_AFFILIATE_PROGRAM_ID: z.string().optional(),
  },

  /**
   * Map environment variables to the schema
   * This tells the library which env vars to validate
   */
  runtimeEnv: {
    // Server
    SYSTEM_SECRET: process.env.SYSTEM_SECRET,
    BUILDBASE_CLIENT_SECRET: process.env.BUILDBASE_CLIENT_SECRET,
    BUILDBASE_API_TOKEN: process.env.BUILDBASE_API_TOKEN,
    BUILDBASE_WEBHOOK_SECRET: process.env.BUILDBASE_WEBHOOK_SECRET,
    BUILDBASE_CONTENT_WEBHOOK_SECRET:
      process.env.BUILDBASE_CONTENT_WEBHOOK_SECRET,
    SALES_ALERT_WEBHOOK_URL: process.env.SALES_ALERT_WEBHOOK_URL,
    BUILDBASE_PROVISION_SECRET: process.env.BUILDBASE_PROVISION_SECRET,
    BUILDBASE_OAUTH2_CLIENT_ID: process.env.BUILDBASE_OAUTH2_CLIENT_ID,
    BUILDBASE_OAUTH2_CLIENT_SECRET: process.env.BUILDBASE_OAUTH2_CLIENT_SECRET,
    SENTRY_ORG: process.env.SENTRY_ORG,
    SENTRY_PROJECT: process.env.SENTRY_PROJECT,
    SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
    NODE_ENV: process.env.NODE_ENV,

    // Client
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_BUILDBASE_SERVER_URL:
      process.env.NEXT_PUBLIC_BUILDBASE_SERVER_URL,
    NEXT_PUBLIC_BUILDBASE_ORG_ID: process.env.NEXT_PUBLIC_BUILDBASE_ORG_ID,
    NEXT_PUBLIC_BUILDBASE_CLIENT_ID:
      process.env.NEXT_PUBLIC_BUILDBASE_CLIENT_ID,
    NEXT_PUBLIC_BUILDBASE_REDIRECT_URL:
      process.env.NEXT_PUBLIC_BUILDBASE_REDIRECT_URL,
    NEXT_PUBLIC_BUILDBASE_ENVIRONMENT:
      process.env.NEXT_PUBLIC_BUILDBASE_ENVIRONMENT,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    NEXT_PUBLIC_SELLER_TAX_ID: process.env.NEXT_PUBLIC_SELLER_TAX_ID,
    NEXT_PUBLIC_BUILDBASE_CONTACT_FORM_ID:
      process.env.NEXT_PUBLIC_BUILDBASE_CONTACT_FORM_ID,
    NEXT_PUBLIC_BUILDBASE_FEATURE_REQUEST_FORM_ID:
      process.env.NEXT_PUBLIC_BUILDBASE_FEATURE_REQUEST_FORM_ID,
    NEXT_PUBLIC_BUILDBASE_TEMPLATE_REQUEST_FORM_ID:
      process.env.NEXT_PUBLIC_BUILDBASE_TEMPLATE_REQUEST_FORM_ID,
    NEXT_PUBLIC_BUILDBASE_AFFILIATE_PROGRAM_ID:
      process.env.NEXT_PUBLIC_BUILDBASE_AFFILIATE_PROGRAM_ID,
  },

  /**
   * Run validation on build and in Edge runtime
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,

  /**
   * Throw if accessing server-side env on client
   */
  emptyStringAsUndefined: true,
});

/**
 * Alias for SITE_URL that falls back to NEXT_PUBLIC_SITE_URL
 * Used in sitemap.ts, robots.ts, and layout.tsx
 */
export const siteUrl =
  process.env.SITE_URL || env.NEXT_PUBLIC_SITE_URL || 'https://example.com';

/** The test copy of the store: never indexed (see next.config.ts). */
export const isNoindexSite = /reelforge-dev|\/\/dev\.renderweld\.com/.test(
  process.env.NEXT_PUBLIC_SITE_URL ?? ''
);

/**
 * The BuildBase environment key, or undefined for production. An empty string
 * (how `.env.production` leaves it) also means production.
 */
export const buildbaseEnvironment: string | undefined =
  process.env.NEXT_PUBLIC_BUILDBASE_ENVIRONMENT || undefined;
