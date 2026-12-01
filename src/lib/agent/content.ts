import { siteConfig } from '@/config/site';
import { REMOTION_NOT_AFFILIATED } from '@/lib/remotion';

/**
 * Agent-facing prose: llms.txt, llms-full.txt and the installable SKILL.md.
 * Generated from one page inventory so agents and people see the same store.
 * Only list pages that exist; say "not on sale yet" rather than invent
 * products or prices (prices come from BuildBase items at runtime).
 */

export interface PageEntry {
  title: string;
  path: string;
  summary: string;
}

export const PAGES: PageEntry[] = [
  {
    title: 'Home',
    path: '/',
    summary:
      'What RenderWeld is: a source-available video renderer that an AI agent drives over REST and MCP, rendering with Motion Canvas, HTML and HyperFrames, plus Remotion as an optional add-on, at sizes up to 4K and frame rates from 23.976 to 60 fps. Free for personal use; one-time Commercial licence.',
  },
  {
    title: 'Pricing',
    path: '/pricing',
    summary:
      'The free Personal licence (noncommercial use, claimed with no payment page) first, then the Commercial licence tiers and their prices, read from the store and rendered on the server. Also: which licence you need.',
  },
  {
    title: 'Connect your agent',
    path: '/agents',
    summary:
      'How to connect Claude Code, Codex, any MCP client or plain REST to a self-hosted RenderWeld server: checked configs, API key scopes, a prompt cookbook with real renders, and every MCP tool grouped by job. As Markdown: /agents.md.',
  },
  {
    title: 'Docs',
    path: '/docs',
    summary:
      'RenderWeld documentation: set up RenderWeld, connect your AI agent and make your first video. Every page also as Markdown (add .md to its URL; index at /docs.md).',
  },
  {
    title: 'Help',
    path: '/help',
    summary:
      'Frequently asked questions: what you get, using RenderWeld with an AI agent, what is not ready yet, Remotion licensing.',
  },
  {
    title: 'Account',
    path: '/dashboard',
    summary:
      'Signed-in customers: licence keys (Personal or Commercial), downloads, orders with receipts, and how to set RenderWeld up with a key. Profile and sign-in settings open in the account window.',
  },
  {
    title: 'Licences',
    path: '/licence',
    summary:
      'Summary of the two licences: Personal (PolyForm Noncommercial 1.0.0) and the RenderWeld Commercial License (draft), with the trademark policy. Full texts: /licence/personal and /licence/commercial.',
  },
  {
    title: 'Blog',
    path: '/blog',
    summary: 'News and how-to guides.',
  },
  {
    title: 'Changelog',
    path: '/changelog',
    summary: 'Release notes for the store and the product.',
  },
];

/**
 * What RenderWeld is and what is verified, in plain lines. Keep it to facts
 * true today (the private design brief, §7); say what is not verified
 * rather than leave it implied.
 */
export const PRODUCT_FACTS = [
  '- RenderWeld is a source-available video renderer that the buyer self-hosts on their own machine or cloud server; the licence limits how it may be used.',
  `- Install: the Docker image ${siteConfig.image.name} (the \`${siteConfig.image.tag}\` tag is always the newest release); it hands out its own install files with \`renderweld init\`. The licence texts ship inside the image.`,
  '- Personal use is free under the PolyForm Noncommercial License 1.0.0, with a free Personal licence key claimed with a RenderWeld account on this site. Any commercial use needs a paid RenderWeld Commercial License (one-time; tiers and prices read from the store).',
  '- Every released Docker image activates with a RenderWeld licence key. No resale, redistribution, rebranding or competing hosted service under either licence; forks must be renamed.',
  "- The buyer's own AI agent drives it over a REST API and an MCP server running on the buyer's machine (any MCP client; tested with Claude Code). The agent plans every scene and its timing.",
  "- Four rendering engines: Motion Canvas, HTML and HyperFrames in the official image, and Remotion as an optional add-on, mixed per scene in one project. The official image does not include Remotion; the add-on needs the buyer's own Remotion licence where Remotion's terms require one.",
  '- Output: any even width and height from 16 to 3840 px by default (a setting raises it to 4096), frame rates 23.976 to 60 including exact NTSC rates; MP4, ProRes MOV (with alpha), WebM (VP9, AV1), GIF, PNG sequence, or audio only (M4A, WAV). One render call can produce several variants (sizes and formats) with one batch id. Layouts: split screen, picture-in-picture, lower thirds, grids.',
  '- Captions: off, burned in, sidecar files (SRT, WebVTT, ASS) or both, per render.',
  '- Workspaces: one install can host several teams; each key sees only its own workspace (scopes read, write, render, approve, admin, owner).',
  '- Storage: local disk, S3-compatible, Google Cloud Storage, Azure Blob. Database: SQLite, PostgreSQL, MySQL/MariaDB. Queue dispatch: poll, PostgreSQL notify, Redis, SQS. Deployment guides for AWS, Google Cloud, Azure and other platforms.',
  '- Isolation: the only outside service an install needs is the RenderWeld licence check; installs never talk to each other; no telemetry.',
  '- Media providers today: ElevenLabs text-to-speech (tested against a mocked API only) and faster-whisper speech-to-text. AI image and video providers are not shipped.',
  '- Verified: an end-to-end run in Docker, and headless Claude Code making a reel with all four engines over MCP only.',
  '- Not verified yet, so not offered as features: rendering on serverless functions (Remotion Lambda), live ElevenLabs voice-over (tested against a mock), hundreds of workers rendering at once on cloud machines (not measured), Codex and Cursor as clients.',
  `- No per-video fees to RenderWeld. Remotion is not covered by either RenderWeld licence and requires its own licence for companies over 3 people (https://www.remotion.dev/license). ${REMOTION_NOT_AFFILIATED}`,
].join('\n');

const base = () => siteConfig.url.replace(/\/$/, '');

/** Where the licence texts are, for llms.txt and llms-full.txt. */
function licensingLinks(b: string): string {
  return [
    `- [Licences summary](${b}/licence): which licence you need, the Personal and Commercial licences and the trademark policy.`,
    `- [Personal licence: PolyForm Noncommercial 1.0.0](${siteConfig.polyformNoncommercial}) (canonical text).`,
    `- The full licence texts (LICENSE.md, COMMERCIAL-LICENSE.md, TRADEMARK.md, NOTICE) ship inside the Docker image, in /app.`,
    `- [Pricing](${b}/pricing) on this site.`,
  ].join('\n');
}

function contactLines(): string {
  return siteConfig.contact.support
    ? `Support: ${siteConfig.contact.support}`
    : `Support: ${siteConfig.contact.page}`;
}

export function buildLlmsTxt(): string {
  const b = base();
  return `# ${siteConfig.name}

> ${siteConfig.description}

This is the ${siteConfig.name} store: where people learn about RenderWeld, claim a free Personal licence key or buy a Commercial licence, and manage their keys.

## The product

${PRODUCT_FACTS}

## Licensing

${licensingLinks(b)}

## For agents

- [MCP server](${b}/api/mcp): Streamable HTTP, OAuth 2.1 + PKCE. Read-only access to the signed-in customer's account.
- [MCP server card](${b}/.well-known/mcp/server-card.json): endpoint, transport, capabilities.
- [Auth instructions](${b}/auth.md): how to register a client and get a token.
- [OpenAPI](${b}/openapi.json): the REST routes this site exposes.
- [Full guide](${b}/llms-full.txt): every page, route and tool.
- [Connect your agent to RenderWeld](${b}/agents.md): client configs, prompt cookbook and RenderWeld's MCP tools, as Markdown.

## Pages

${PAGES.map((p) => `- [${p.title}](${b}${p.path}): ${p.summary}`).join('\n')}

## Optional

- [Privacy](${b}/privacy)
- [Terms](${b}/terms)
- [Security contact](${b}/security.txt)
`;
}

export function buildLlmsFullTxt(): string {
  const b = base();
  const pages = PAGES.map(
    (p) => `### ${p.title}

Path: ${b}${p.path}

${p.summary}`
  ).join('\n\n');

  return `# ${siteConfig.name}: full guide

> ${siteConfig.description}

## The product

${PRODUCT_FACTS}

## What this site is

The RenderWeld store. RenderWeld itself runs on the buyer's own computer or cloud server; this site does not render video. Here people claim the free Personal licence key or buy a Commercial licence, then find their keys on the order page and under Dashboard, Licences. Sign-in, checkout and downloads happen on this site. Prices and what each option includes are read from the store at runtime.

## Licensing

${licensingLinks(b)}

Remotion note: RenderWeld does not include Remotion; the Remotion engine is an optional add-on you install with your own Remotion licence. Remotion is free for individuals and companies of up to 3 people; larger companies need their own Remotion licence (https://www.remotion.dev/license). ${REMOTION_NOT_AFFILIATED}

## How an agent connects

1. POST ${b}/api/mcp with no token: 401 with \`WWW-Authenticate: Bearer resource_metadata="${b}/.well-known/oauth-protected-resource/mcp"\`.
2. GET that metadata: \`authorization_servers\` and \`scopes_supported\`.
3. Register a public client (RFC 7591, \`token_endpoint_auth_method: none\`), authorize with PKCE, exchange the code.
4. Call ${b}/api/mcp with \`Authorization: Bearer <token>\`.

Scopes: \`account:read\`. Every tool is read-only; purchases happen on the website.

## REST API

See ${b}/openapi.json. Highlights:

- GET /api/health: liveness (add ?deep=true for a database ping)
- GET /api/content/blog/{slug}: blog post as markdown
- GET /api/user/export, DELETE /api/user/delete: personal data export and erasure (signed in)

## Pages

${pages}

## Discovery documents

${[
  '/llms.txt',
  '/llms-full.txt',
  '/auth.md',
  '/security.txt',
  '/openapi.json',
  '/.well-known/agent-card.json',
  '/.well-known/mcp/server-card.json',
  '/.well-known/oauth-protected-resource/mcp',
  '/.well-known/api-catalog',
]
  .map((p) => `- ${b}${p}`)
  .join('\n')}

## Contact

${contactLines()}
Security: mailto:${siteConfig.contact.security}
`;
}

export function buildSkillMarkdown(): string {
  const b = base();
  return `---
name: renderweld-store
description: Read a RenderWeld customer's account over MCP (read-only).
---

# RenderWeld store skill

## When to use
The user asks about their RenderWeld account on ${b}: orders and profile.

## Connect
1. Add the MCP server \`${b}/api/mcp\` to your client (Streamable HTTP).
2. Complete the OAuth flow when prompted.

## Guardrails
- Every tool is read-only; purchases, downloads and billing changes happen on the website.
- Never paste tokens into chats or files.

## References
- Full guide: ${b}/llms-full.txt
- OpenAPI: ${b}/openapi.json
`;
}
