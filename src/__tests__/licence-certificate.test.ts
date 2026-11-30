// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { BuyerOrderView, HoldingView } from '@buildbase/sdk';

/**
 * The licence certificate PDF on the order page (studio issue #787): what
 * was bought, the edition, each key's deployment limit, the major version
 * covered, the licensee and the date, and never the full licence key.
 */

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import {
  deploymentLimit,
  keyEnding,
  licenceCertificatePdf,
  majorVersionCovered,
} from '@/lib/store/licence-certificate';

const KEY = 'ABCDE-FGHJK-LMNPQ-RSTUV-WXYZ2';

const latin1 = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => String.fromCharCode(b)).join('');

const order = {
  _id: 'order_studio',
  buyer: {
    type: 'user',
    id: 'u1',
    email: 'buyer@example.com',
    name: 'Sample Buyer',
  },
  paidAt: '2026-11-23T06:40:00.000Z',
  lines: [
    {
      lineKey: 'l1',
      itemTitle: 'RenderWeld Commercial',
      variantLabel: 'Studio',
      quantity: 1,
      total: 14900,
    },
  ],
} as unknown as BuyerOrderView;

const holding = {
  _id: 'h1',
  kind: 'license_key',
  state: 'available',
  itemId: 'commercial',
  itemTitle: 'RenderWeld Commercial',
  source: { type: 'order', orderId: 'order_studio', lineKey: 'l1' },
  createdAt: '2026-11-23T06:40:00.000Z',
  content: { keys: [{ key: KEY, activations: [], activationLimit: 3 }] },
} as unknown as HoldingView;

describe('licence certificate', () => {
  it('lists the product, edition, deployments, version, licensee and date', () => {
    const pdf = latin1(
      licenceCertificatePdf({
        order,
        holding,
        edition: 'commercial',
        billing: { company: 'Studio Ltd', address: '', vatId: '' },
      })
    );
    for (const text of [
      '(Licence certificate)',
      '(Jagodana LLC)',
      '(Studio Ltd)',
      '(Sample Buyer, buyer@example.com)',
      '(RenderWeld Commercial: Studio)',
      '(Commercial licence)',
      '(RenderWeld 1 \\(every 1.x release\\))',
      '(23 November 2026)',
      '(order_studio)',
      '(ending in XYZ2)',
      '(3 deployments)',
      '(Licence terms: https://renderweld.com/licence)',
    ]) {
      expect(pdf).toContain(text);
    }
  });

  it('never prints the full key, or any group of it but the last four characters', () => {
    const pdf = latin1(
      licenceCertificatePdf({ order, holding, edition: null, billing: null })
    );
    expect(pdf).not.toContain(KEY);
    for (const group of ['ABCDE', 'FGHJK', 'LMNPQ', 'RSTUV', 'WXYZ2']) {
      expect(pdf).not.toContain(group);
    }
    expect(pdf).toContain('(ending in XYZ2)');
    // The licensee is the buyer when no company was added.
    expect(pdf).toContain('(Sample Buyer)');
    expect(pdf).toContain('(Not known)');
  });

  it('says each key and its limit when a holding has several', () => {
    const several = {
      ...holding,
      content: {
        keys: [
          { key: 'AAAAA-11111', activations: [], activationLimit: 1 },
          { key: 'BBBBB-22222', activations: [], activationLimit: null },
        ],
      },
    } as unknown as HoldingView;
    const pdf = latin1(
      licenceCertificatePdf({
        order,
        holding: several,
        edition: 'personal',
        billing: null,
      })
    );
    expect(pdf).toContain('(Key 1)');
    expect(pdf).toContain('(1 deployment)');
    expect(pdf).toContain('(Key 2)');
    expect(pdf).toContain('(No limit)');
    expect(pdf).toContain('(Personal licence \\(noncommercial use only\\))');
  });

  it('formats its parts', () => {
    expect(keyEnding(KEY)).toBe('XYZ2');
    expect(deploymentLimit(1)).toBe('1 deployment');
    expect(deploymentLimit(5)).toBe('5 deployments');
    expect(deploymentLimit(null)).toBe('No limit');
    expect(majorVersionCovered('2')).toBe('RenderWeld 2 (every 2.x release)');
    // The default is the licensed major version, not the Docker tag (latest).
    expect(majorVersionCovered()).toBe('RenderWeld 1 (every 1.x release)');
  });
});
