# Evidence for a disputed order

For the owner, when a chargeback or another dispute arrives about an order
(studio issue #588). Everything below is found by the BuildBase **order id**,
which the dispute's Stripe payment, the BuildBase sale and the buyer's order
page (`/dashboard/orders/<order id>`) all carry.

## 1. What the buyer agreed to, and when

When an order is made, the pricing page records what the buyer ticked
(studio issues #565, #768) in the site's own D1 database, table
`OrderConsent`, one row per order:

| Column           | What it holds                                                 |
| ---------------- | ------------------------------------------------------------- |
| `orderId`        | The BuildBase order id                                        |
| `kind`           | `checkout` (a paid order) or `free_claim` (free Personal key) |
| `termsVersion`   | Version (`YYYY-MM-DD`) of the terms of service ticked         |
| `licenceVersion` | Version of the licence ticked (see below)                     |
| `refundVersion`  | Version of the refund policy ticked; empty on a free claim    |
| `noncommercial`  | `1` when the buyer ticked the noncommercial promise (free)    |
| `acceptedAt`     | When the site recorded it (UTC), as the order started         |

The terms and refund versions are the "Last updated" dates of `/terms` and
`/refund`. The licence version is the licence the box named: `1.0` for the
RenderWeld Commercial License on a paid order, `1.0.0` for the Personal
licence (PolyForm Noncommercial) on a free claim; records made before the box
named the licences themselves hold the `/licence` summary's date instead. All
are set in `src/content/legal-versions.ts`; the wording the buyer saw
is in `src/components/store/consent-copy.ts`. Git history of those files and
of `src/content/pages/` shows the exact text of each version.

Read it with Wrangler (production database `reelforge-store`; the test site
uses `reelforge-store-dev` with `--env dev`):

```sh
npx wrangler d1 execute reelforge-store --remote --command \
  "SELECT * FROM OrderConsent WHERE orderId = '<order id>'"
```

Each record also wrote an `AuditLog` row with the signed-in user id, the
request's IP address and browser, and the time:

```sh
npx wrangler d1 execute reelforge-store --remote --command \
  "SELECT a.* FROM AuditLog a JOIN OrderConsent c ON a.recordId = c.id
   WHERE a.model = 'OrderConsent' AND c.orderId = '<order id>'"
```

No row means the record did not arrive (the buyer's browser was offline or
closed the page, or the order predates this change). Checkout never waits
more than a few seconds for it, so a sale is not lost over it.

## 2. Withdrawal consent

The checkout does not record a separate consent to give up the right of
withdrawal today: the site asks for nothing beyond the box above. When that
consent is added (Pricing C2), keep it in the same row so this page stays the
one place to look.

## 3. Activation history

Licence keys and their activations are held by BuildBase, not by this site.
In the BuildBase console, open the sale for the order: its licence key lists
each activation (the instance and when it was activated). Save a copy when a
dispute arrives, since a deactivated instance may no longer be listed later;
ask BuildBase whether it keeps a history of removed activations.

## 4. The order and the payment

- **BuildBase console**: the sale for the order id shows the buyer, the item
  and tier, the amount and when it was paid or claimed.
- **Stripe dashboard**: the payment, the dispute and the form to answer it.
  Attach the rows from sections 1 and 3, and the policy text of the versions
  the buyer ticked.
