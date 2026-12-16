# RenderWeld store

The public site for **RenderWeld**, a source-available,
agent-driven short-form video studio that people self-host and drive from an
AI agent over REST and MCP (engines: Remotion, Motion Canvas, HTML and HyperFrames). The
product's source is public at
<https://github.com/buildbase-app/reelforge-studio> (see its `LICENSING.md`).
Never call it open source; say "source-available".

Licensing (founder decision 2026-11-21): a free **Personal** licence key for
noncommercial use (PolyForm Noncommercial 1.0.0), claimed with a BuildBase
account; a paid one-time **Commercial** licence (Solo, Studio, Agency) for any
commercial use. Every released Docker image needs a licence key from
BuildBase. This is where people learn about RenderWeld, sign in, claim or buy a
key, and manage their licences.

Built with Next.js 16 on [BuildBase](https://buildbase.app) (sign-in,
workspaces, billing, notifications) and deployed to Cloudflare Workers with
OpenNext. See `DEPLOY_CLOUDFLARE.md`.

> **Status:** started from the BuildBase Next.js starter; the BuildBase demo
> pages and the org-token demo routes have been removed. RenderWeld is not on
> sale yet.
>
> **Language:** English only for now. `locales` in `src/i18n/config.ts` is
> `['en']`, and `src/i18n/messages/en.ts` is the only message file. To add a
> language, translate `en.ts` into `<code>.ts`, then add the code to
> `locales` and to `src/i18n/messages/index.ts`.

## Developer setup

```bash
npm run setup     # prerequisites, npm ci, local config for the BuildBase development environment, local D1
npm run dev:all   # the site on http://localhost:3000
```

Marketing pages work with no credentials; sign-in and checkout need your own
development client secret. [DEVELOPMENT.md](DEVELOPMENT.md) covers every
case: operating systems, credentials, local and remote D1, `next dev` vs the
Workers preview, tests, deploying, proxies, common errors, and working on the
studio and the site together.

## What is in here

| Area                                                                                        | Where                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Marketing: home, pricing, blog, changelog, help, legal                                      | `src/app/[locale]/...`; blog and changelog from BuildBase Blogs (`src/lib/blog/`)                                        |
| Sign-in and session (BuildBase hosted pages, httpOnly cookie)                               | `src/components/saas-provider.tsx`, `src/app/api/auth/*`, `src/lib/server-auth.ts`                                       |
| Customer dashboard: licences, orders and setup; the rest in BuildBase's account window      | `src/app/[locale]/(app)/dashboard/*`                                                                                     |
| Buying: pricing from published items, BuyButton, `/dashboard/orders`, `/dashboard/licences` | `src/components/store/*`, `src/app/[locale]/(app)/(store)/pricing`, `src/app/[locale]/(app)/dashboard/{orders,licences}` |
| Legal drafts (licence, refund, privacy, terms) and contact                                  | `src/content/pages/*/en.ts` (Markdown), `src/app/[locale]/(marketing)/contact`                                           |
| Mirroring BuildBase into the database (SDK events, signed webhooks)                         | `src/app/api/events`, `src/app/api/webhooks/buildbase`                                                                   |
| Agents: MCP server at `/api/mcp`, OAuth discovery, `llms.txt`, `openapi.json`               | `src/lib/agent/`                                                                                                         |
| Database (Prisma)                                                                           | `prisma/schema.prisma`, `src/lib/db.ts`                                                                                  |

## Built with BuildBase

[BuildBase](https://buildbase.app) is a backend for SaaS apps: sign-in,
workspaces, billing and selling, content, notifications and agent access,
through one SDK (`@buildbase/sdk`) and API. This site uses these modules:

| Module                                                               | What it does for RenderWeld                                            | Where                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [Authentication](https://docs.buildbase.app/authentication/overview) | Hosted sign-in, the session cookie, sessions and devices               | `src/components/saas-provider.tsx`, `src/app/api/auth/*`, account window                        |
| [Workspaces](https://docs.buildbase.app/workspaces/overview)         | Workspace switcher, members, invitations, seats and permissions        | `src/components/app-sidebar.tsx`, account window                                                |
| [Selling](https://docs.buildbase.app/billing/orders)                 | Published items and prices, BuyButton, orders, licence keys and files  | `src/components/store/*`, `src/lib/store/items.ts`, `dashboard/licences`                        |
| [Billing](https://docs.buildbase.app/billing/payments-end-to-end)    | Plan invoices and the billing portal, in the account window            | `src/components/app-sidebar.tsx`                                                                |
| [Notifications](https://docs.buildbase.app/notifications/inbox)      | Bell, inbox, browser push and preferences                              | `src/components/dashboard-layout-client.tsx`, account window                                    |
| [Content](https://docs.buildbase.app/content/overview)               | Blog, changelog, docs, FAQs, content blocks and testimonials           | `src/lib/platform/content.ts`, `src/lib/blog/`, `src/lib/docs/`, `src/app/api/webhooks/content` |
| [Collections](https://docs.buildbase.app/collections/overview)       | The `/gallery` reels, published by the studio's `pnpm gallery publish` | `src/lib/gallery/`                                                                              |
| [Webhooks](https://docs.buildbase.app/webhooks/overview)             | Signed events mirrored into the database                               | `src/app/api/webhooks/buildbase`                                                                |
| [Workflows](https://docs.buildbase.app/workflows/webhook-actions)    | A workflow's HTTP webhook action calls the provision route             | `src/app/api/buildbase/provision`                                                               |
| [MCP and agents](https://docs.buildbase.app/reference/mcp-agents)    | The MCP server, agent OAuth tokens, WebMCP tools and connected agents  | `src/lib/agent/`, `src/app/api/auth/oauth2-*`, `src/components/agents/`                         |
| [Tracking and consent](https://docs.buildbase.app/tracking/consent)  | Analytics and the cookie banner                                        | `src/components/tracking/`, `src/components/cookie-consent.tsx`                                 |

The studio uses BuildBase too, for licence keys, docs publishing and the
gallery records: see
[its README](https://github.com/buildbase-app/reelforge-studio#built-with-buildbase).

## Selling

The pricing page, the hero buttons, `/dashboard/orders` and `/dashboard/licences` read
everything from BuildBase: the app owner's own store, each variant's current
price, its benefits and the buyer's holdings. `/` and `/pricing` read the
published items on the server (`src/lib/store/items.ts`, revalidated by the
`item.*` webhook) so prices and the `SoftwareApplication`/`Offer` JSON-LD are
in the HTML; without a server token they fall back to the browser read
(`usePublishedItems({ seller: { type: 'org' } })`). No price is written in this repo. Until an item is
published, pricing says "Prices are not showing right now" with a contact
link, and the buttons point to the prices. There is no waitlist: `/waitlist`
redirects to `/pricing`. Buying needs an account (there is no guest checkout),
and checkout returns to `/dashboard/orders?ref=`.

Private pages (orders, receipts, licence keys, account) live under
`/dashboard` and open only after sign-in: the proxy sends a visitor without
a session to `/signin?next=` before the page renders
(`src/lib/security/private-routes.ts`), and each order is read with the
buyer's own session (`me/orders/:id`), so an order id alone shows nothing.
They are `noindex`, `no-store`, `Referrer-Policy: no-referrer` and load no
third-party scripts. Old `/order?id=` links redirect to
`/dashboard/orders/<id>`, dropping any guest token.
Selling itself (Stripe Connect, the own store, item types, items, files and
licence keys) is set up in the BuildBase console, not here.

The free **RenderWeld Personal** item comes first on the pricing page, with a
"Get it free" claim (no payment page), then **RenderWeld Commercial**'s tiers.
Which item is which is decided in `src/lib/store/edition.ts`: `edition`
(`personal` or `commercial`) in the item's metadata (copied, alone, by the
server read), else a known item id or slug, else "every price free" means
Personal. Never by title. When production's items are created, add their ids
there or set `metadata.edition` on them. The order page and Dashboard,
Licences label each key Personal or Commercial the same way.

## Content from the console

FAQs and content blocks are read from BuildBase with local fallbacks, so the
site is complete with an empty organization. Bodies are Markdown, rendered on
the server and sanitised with `rehype-sanitize` (`src/lib/platform/markdown.ts`).

| Console object           | Slug                                | Shown on                       | Fallback                   |
| ------------------------ | ----------------------------------- | ------------------------------ | -------------------------- |
| FAQ collection           | `store-faq`, `agents-faq`           | `/help` (+ FAQPage JSON-LD)    | `src/lib/platform/faqs.ts` |
| FAQ collection           | `home-faq`                          | `/` (+ FAQPage JSON-LD)        | same                       |
| FAQ collection           | `pricing-faq`                       | `/pricing` (+ FAQPage JSON-LD) | same                       |
| Content block            | `remotion-notice`                   | `/`, `/pricing`                | the current notice text    |
| Content block            | `announcement-bar`                  | `/`, above the hero            | none (hidden)              |
| Content block, docs, ... | `refund-policy`, docs, testimonials | `/help`                        | none                       |

## Environment

| Variable                             | Where it comes from                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_BUILDBASE_SERVER_URL`   | `https://api.console.buildbase.app`                                                              |
| `NEXT_PUBLIC_BUILDBASE_ORG_ID`       | The RenderWeld organization's id in the BuildBase console                                        |
| `NEXT_PUBLIC_BUILDBASE_CLIENT_ID`    | Console, Auth: an OAuth client whose redirect URLs include the site URL                          |
| `BUILDBASE_CLIENT_SECRET`            | The same client's secret. Server only                                                            |
| `NEXT_PUBLIC_BUILDBASE_REDIRECT_URL` | Where the hosted sign-in returns to; one of the client's redirect URLs                           |
| `SYSTEM_SECRET`                      | At least 32 characters (`openssl rand -base64 32`). Signs tokens this app mints                  |
| `BUILDBASE_WEBHOOK_SECRET`           | Console, Settings, Webhooks: endpoint `<site>/api/webhooks/buildbase`. Optional until set up     |
| `BUILDBASE_API_TOKEN`                | Console, Settings, API keys. Optional: FAQs, content blocks and server-rendered prices           |
| `BUILDBASE_PROVISION_SECRET`         | Own secret for `/api/buildbase/provision` (workflow header `x-provision-secret`). Optional       |
| `NEXT_PUBLIC_SUPPORT_EMAIL`          | Public support address. Optional; unset, pages point to `/contact` and `/help` instead           |
| `NEXT_PUBLIC_SELLER_TAX_ID`          | The seller's tax number on invoices (e.g. VAT registration). Optional; unset, invoices show none |
| `SITE_URL`, `NEXT_PUBLIC_SITE_URL`   | The public URL                                                                                   |

`src/env.ts` validates these at boot.

## Scripts

| Command                                         | What it does                                                                       |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`                                   | Local development server                                                           |
| `npm run typecheck`, `npm run lint`, `npm test` | Checks                                                                             |
| `npm run build`                                 | Next.js production build                                                           |
| `npm run preview`, `npm run deploy`             | Build for Cloudflare Workers and run locally / deploy (see `DEPLOY_CLOUDFLARE.md`) |

## Product pages, demo reels and the tool list

`/` and `/agents` are built from two generated files, so no number on them is
typed by hand:

- `src/data/reels.json` and `public/reels/*`: demo reels rendered by a real
  RenderWeld Studio. Start a studio locally (in `reelforge-studio`:
  `RENDERWELD_LICENCE_MODE=off RENDERWELD_BOOTSTRAP_KEY=rf_... pnpm start`), then
  `node scripts/reels/render-demo-reels.mjs <dir>` (drives it over MCP),
  `scripts/reels/transcode.sh <dir>/<slug>/final.mp4 <slug>` (720p H.264 + AV1,
  AVIF/WebP/JPEG posters at 720 px plus 360 and 540 px AVIF/WebP for
  `srcset`, content-hashed names) and
  `node scripts/reels/build-index.mjs <dir>`. Small files live in `public/`;
  larger media belongs on R2 (`media.renderweld.com`, allowed by the CSP).
- `src/data/mcp-tools.json`: the studio's MCP tools, grouped by job, read from
  the studio's generated reference (`docs/public/mcp/tools.md`):
  `node scripts/agents/refresh-mcp-tools.mjs` (`--live` with `REELFORGE_KEY`
  reads a running studio's `tools/list` instead). Pages take the tool count
  from this file only; `npm run check:mcp-tools` fails when it no longer
  matches the studio.
- `public/walkthroughs/*`: the walkthrough videos the studio docs link to
  (`<slug>.<hash>.mp4|webm|jpg`), made and copied here by the studio's
  `pnpm capture --only flows,videos --store-dir <this repo>` (its
  `docs/CAPTURE.md`). They move to R2 once it is enabled.

`node scripts/perf/first-load-js.mjs <url> / /agents` reports a page's
first-load JavaScript (gzip) against a running build.

## License

Source-available, not open source. Copyright (c) 2026 Jagodana LLC. This repository is under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

- **Free:** reading and learning from the code, and running or changing it for personal use, hobby projects, study, research or testing. Charities, schools, public research bodies and government institutions can use it free too.
- **Needs a commercial license:** any use by or for a business, including use inside a company, client work, and anything that earns money, such as selling it or running it as a paid service.
- **Not licensed:** the RenderWeld name and logo, which are trademarks of Jagodana LLC. See [TRADEMARK.md](TRADEMARK.md).

Copies and forks must keep [LICENSE.md](LICENSE.md) and the `Required Notice:` lines in [NOTICE](NOTICE). For a commercial license, contact Jagodana LLC through [jagodana.com](https://jagodana.com).
