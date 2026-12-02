import { siteUrl } from '@/env';
import { RENDERWELD_IMAGE } from './image';

/**
 * Store identity: the one place that says what this site is. Everything
 * agent-facing (llms.txt, agent cards, OpenAPI, security.txt) reads from here.
 */

/**
 * The support address, from NEXT_PUBLIC_SUPPORT_EMAIL (inlined at build
 * time). Unset until the founder chooses one: pages then point to /contact
 * and /help instead of showing an address. Never hard-code a guess here.
 */
const supportEmail: string | null =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;

/**
 * The seller's tax number printed on invoices (NEXT_PUBLIC_SELLER_TAX_ID,
 * inlined at build time), for example a VAT registration number. Unset until
 * the owner sets it: invoices then show no seller tax number. Never hard-code
 * a guess here.
 */
const sellerTaxId: string | null =
  process.env.NEXT_PUBLIC_SELLER_TAX_ID?.trim() || null;

/**
 * The company that develops, maintains and sells RenderWeld (founder decision
 * 2026-11-27). The legal pages, the contact page and the Organization JSON-LD
 * read it from here.
 */
const company = {
  legalName: 'Jagodana LLC',
  /** Who builds and maintains RenderWeld at the company. */
  maintainer: 'Dharmendra Jagodana',
  address: {
    street: '1021 E Lincolnway, 7463',
    locality: 'Cheyenne',
    region: 'WY',
    postalCode: '82001',
    country: 'US',
    countryName: 'United States',
  },
  /** Tax number for invoices, or null when NEXT_PUBLIC_SELLER_TAX_ID is unset. */
  taxId: sellerTaxId,
} as const;

/**
 * The public source repository (studio issue #615). Every GitHub link on the
 * site reads it from here, so moving the repository is a one-line change.
 */
const REPO = 'https://github.com/buildbase-app/reelforge-studio';

const repository = {
  url: REPO,
  /** A file on the main branch, for example `file('LICENSING.md')`. */
  file: (path: string) => `${REPO}/blob/main/${path.replace(/^\/+/, '')}`,
} as const;

/** The postal address on one line, for pages and machine-readable files. */
export const companyAddressLine = `${company.address.street}, ${company.address.locality}, ${company.address.region} ${company.address.postalCode}, ${company.address.countryName}`;

export const siteConfig = {
  name: 'RenderWeld',
  shortName: 'RenderWeld',
  description:
    'RenderWeld: a source-available video renderer that your AI agent drives over REST and MCP (any MCP client; tested with Claude Code). Self-host it on your own machine or a cloud server you run. The agent writes the manifest; RenderWeld renders it with Motion Canvas, HTML and HyperFrames (Remotion is an optional add-on) at sizes up to 4K and frame rates from 23.976 to 60 fps, to MP4, ProRes MOV, WebM, GIF, PNG sequences or audio. Free for personal use; one-time Commercial licence.',
  url: siteUrl,
  /** The published Docker image buyers install (src/config/image.ts). */
  image: RENDERWELD_IMAGE,

  /** The canonical text of the licence Personal use is under. */
  polyformNoncommercial:
    'https://polyformproject.org/licenses/noncommercial/1.0.0/',
  /** The platform the store runs on (sign-in, checkout, downloads). */
  buildbase: {
    url: 'https://buildbase.app',
    docs: 'https://buildbase.app/docs',
    sdkDocs: 'https://www.npmjs.com/package/@buildbase/sdk',
    agentGuide:
      'https://github.com/buildbase-app/sdk/blob/main/docs/MCP-AND-AGENT-READINESS.md',
  },
  company,
  repository,
  contact: {
    /** Support email, or null when NEXT_PUBLIC_SUPPORT_EMAIL is not set. */
    support: supportEmail,
    /** Personal data requests and privacy questions. */
    privacy: 'privacy@renderweld.com',
    /** Questions about the terms and the licences. */
    legal: 'terms@renderweld.com',
    /** Private vulnerability reports (security.txt, /security, /contact). */
    security: 'security@renderweld.com',
    /** Everything else: partnerships, press, general questions. */
    general: 'contact@renderweld.com',
    /** Public contact page; works whether or not an email is configured. */
    page: `${siteUrl.replace(/\/$/, '')}/contact`,
  },
} as const;

/**
 * Shown in place of the support address in development builds only, so a
 * missing NEXT_PUBLIC_SUPPORT_EMAIL is obvious before deploying. Production
 * never shows it.
 */
export const SUPPORT_EMAIL_TODO =
  'TODO: set NEXT_PUBLIC_SUPPORT_EMAIL (no support address configured)';

/**
 * When security.txt stops being valid (RFC 9116 asks for less than a year
 * ahead). Move it forward before it passes.
 */
export const SECURITY_TXT_EXPIRES = '2027-09-01T00:00:00.000Z';

/**
 * The security.txt fields (RFC 9116): report to security@, in English, under
 * the policy on /security.
 */
export function securityTxtFields(baseUrl: string) {
  return {
    contact: `mailto:${siteConfig.contact.security}`,
    expires: SECURITY_TXT_EXPIRES,
    preferredLanguages: 'en',
    policy: `${baseUrl.replace(/\/$/, '')}/security`,
  };
}
