// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BuyerOrderView } from '@buildbase/sdk';

/**
 * The order page's invoice (studio issue #576): a unique invoice number
 * and a PDF with the seller, the buyer's company details (#568), the lines
 * and the tax breakdown, written without a PDF library.
 */

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const latin1 = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => String.fromCharCode(b)).join('');

function order(overrides: Partial<BuyerOrderView> = {}): BuyerOrderView {
  return {
    _id: '6b01b5c5a2516bdd69b225e2',
    checkout: 'complete',
    paymentStatus: 'paid',
    buyer: {
      type: 'user',
      id: 'u1',
      email: 'buyer@example.com',
      name: 'Sample Buyer',
    },
    currency: 'usd',
    subtotal: 14900,
    discount: 1490,
    coupon: { id: 'c1', code: 'LAUNCH', discount: 1490 },
    tax: 2682,
    total: 16092,
    refunded: 0,
    refunds: [],
    dispute: null,
    paidAt: '2026-11-23T06:40:00.000Z',
    createdAt: '2026-11-23T06:38:00.000Z',
    lines: [
      {
        lineKey: 'l1',
        itemTitle: 'RenderWeld Commercial',
        variantLabel: 'Studio',
        quantity: 1,
        total: 14900,
      },
    ],
    ...overrides,
  } as unknown as BuyerOrderView;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('the PDF writer', () => {
  it('writes a well-formed PDF whose cross-reference table points at each object', async () => {
    const { PdfDocument } = await import('@/lib/pdf/simple-pdf');
    const doc = new PdfDocument('Test (one)');
    doc.text('Hello (world) \\ €5 and ₹5');
    const pdf = latin1(doc.build());
    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    const startxref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const entries = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) =>
      Number(m[1])
    );
    expect(entries.length).toBeGreaterThan(5);
    entries.forEach((offset, i) => {
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
    // Parentheses and backslashes escaped, € in WinAnsi, ₹ has no code.
    expect(pdf).toContain('(Hello \\(world\\) \\\\ \x805 and ?5) Tj');
    expect(pdf).toContain('/Title (Test \\(one\\))');
  });

  it('starts a new page when the first is full', async () => {
    const { PdfDocument } = await import('@/lib/pdf/simple-pdf');
    const doc = new PdfDocument('Long');
    for (let i = 0; i < 80; i++) doc.text(`Line ${i}`);
    expect(latin1(doc.build())).toContain('/Count 2');
  });
});

describe('the invoice', () => {
  it('numbers each paid order uniquely, from its id and the year paid', async () => {
    const { invoiceNumber } = await import('@/lib/store/invoice');
    expect(invoiceNumber(order())).toBe('RW-2026-6B01B5C5A2516BDD69B225E2');
    expect(invoiceNumber(order({ _id: 'other' }))).not.toBe(
      invoiceNumber(order())
    );
    expect(invoiceNumber(order({ paidAt: null }))).toBeNull();
  });

  it('names the seller, the buyer and their company, the lines and the tax', async () => {
    const { invoicePdf } = await import('@/lib/store/invoice');
    const pdf = latin1(
      invoicePdf(order(), {
        company: 'Studio Ltd',
        address: '1 Main St\n10115 Berlin',
        vatId: 'DE123456789',
      })
    );
    for (const text of [
      '(Invoice)',
      '(RW-2026-6B01B5C5A2516BDD69B225E2)',
      '(23 November 2026)',
      '(Jagodana LLC)',
      '(1021 E Lincolnway, 7463, Cheyenne, WY 82001, United States)',
      '(Studio Ltd)',
      '(Sample Buyer)',
      '(buyer@example.com)',
      '(10115 Berlin)',
      '(VAT ID: DE123456789)',
      '(RenderWeld Commercial: Studio)',
      '($149.00)',
      '(Discount \\(LAUNCH\\))',
      '(-$14.90)',
      '(Tax)',
      '($26.82)',
      '($160.92)',
    ]) {
      expect(pdf).toContain(text);
    }
    // No seller tax number until the owner sets one.
    expect(pdf).not.toContain('Tax number');
  });

  it('prints the seller tax number once NEXT_PUBLIC_SELLER_TAX_ID is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_SELLER_TAX_ID', 'EX-0000');
    const { invoicePdf } = await import('@/lib/store/invoice');
    expect(latin1(invoicePdf(order(), null))).toContain(
      '(Tax number: EX-0000)'
    );
  });

  it('spells out a currency whose sign the PDF font lacks', async () => {
    const { pdfMoney } = await import('@/lib/store/invoice');
    expect(pdfMoney(14900, 'eur')).toBe('€149.00');
    expect(pdfMoney(14900, 'inr')).toBe('149.00 INR');
  });
});

describe('wrap', () => {
  it('breaks a word that is wider than the line', async () => {
    const { wrap, textWidth } = await import('@/lib/pdf/simple-pdf');
    const long = 'A'.repeat(200);
    const lines = wrap(`Company ${long}`, 300, 10);
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) {
      expect(textWidth(line, 10)).toBeLessThanOrEqual(300);
    }
    expect(lines.join('').replace(/\s/g, '')).toBe(`Company${long}`);
  });
});
