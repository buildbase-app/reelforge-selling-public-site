/**
 * The optional company details a buyer can put on an order's invoice
 * (studio issue #568): company name, postal address and VAT ID. BuildBase's
 * checkout and order take no such fields, so the store keeps them itself,
 * per order and buyer (`OrderBilling`), and the order page, the invoice and
 * the invoice PDF read them from there.
 *
 * No server or browser imports: the checkout form, the order page and the
 * API route all check the same way.
 */

export interface BillingDetails {
  company: string;
  address: string;
  vatId: string;
}

export const EMPTY_BILLING: BillingDetails = {
  company: '',
  address: '',
  vatId: '',
};

/** Longest value each field takes, in characters. */
export const BILLING_LIMITS = {
  company: 200,
  address: 500,
  vatId: 32,
} as const;

/** An address keeps at most this many lines. */
const ADDRESS_LINES = 6;

/** A VAT or tax ID: letters, digits, spaces, dots and hyphens. */
const VAT_ID = /^[A-Z0-9][A-Z0-9 .-]*$/;

const LABEL: Record<keyof BillingDetails, string> = {
  company: 'Company name',
  address: 'Address',
  vatId: 'VAT ID',
};

export type BillingParse =
  | { ok: true; details: BillingDetails }
  | { ok: false; error: string };

/** Control characters other than a line break. */
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

function oneLine(value: string): string {
  return value.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
}

function lines(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(oneLine)
    .filter(Boolean)
    .join('\n');
}

/**
 * Checks and tidies what a buyer typed: each field a string or absent,
 * trimmed, one line (the address keeps its line breaks, up to six lines),
 * within its length, and a VAT ID made of letters, digits, spaces, dots and
 * hyphens (upper-cased). Every field may be empty.
 */
export function parseBillingDetails(input: unknown): BillingParse {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Invoice details are missing.' };
  }
  const raw = input as Record<string, unknown>;
  const details = { ...EMPTY_BILLING };
  for (const field of Object.keys(EMPTY_BILLING) as (keyof BillingDetails)[]) {
    const value = raw[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== 'string') {
      return { ok: false, error: `${LABEL[field]} must be text.` };
    }
    details[field] = field === 'address' ? lines(value) : oneLine(value);
    if (details[field].length > BILLING_LIMITS[field]) {
      return {
        ok: false,
        error: `${LABEL[field]} can be at most ${BILLING_LIMITS[field]} characters.`,
      };
    }
  }
  if (details.address.split('\n').length > ADDRESS_LINES) {
    return {
      ok: false,
      error: `Address can be at most ${ADDRESS_LINES} lines.`,
    };
  }
  details.vatId = details.vatId.toUpperCase();
  if (details.vatId && !VAT_ID.test(details.vatId)) {
    return {
      ok: false,
      error: 'VAT ID can have only letters, digits, spaces, dots and hyphens.',
    };
  }
  return { ok: true, details };
}

/** Whether any field is filled in. */
export function hasBillingDetails(details: BillingDetails | null): boolean {
  return !!details && !!(details.company || details.address || details.vatId);
}
