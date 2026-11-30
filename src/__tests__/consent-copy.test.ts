// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_COPY,
  consentParts,
  consentText,
} from '@/components/store/consent-copy';
import {
  consentRecord,
  CONSENT_ENDPOINT,
  recordConsent,
} from '@/components/store/record-consent';
import { LEGAL_VERSIONS } from '@/content/legal-versions';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The consent sentences (studio issues #565, #768) come from one module, so
 * the reviewed wording drops in with no code change, and the versions they
 * name are the legal pages' own "Last updated" dates.
 */
describe('legal document versions', () => {
  it('are the dates the legal pages show', () => {
    for (const doc of ['terms', 'licence', 'refund'] as const) {
      const page = readFileSync(
        join(__dirname, '..', 'content', 'pages', doc, 'en.ts'),
        'utf8'
      );
      expect(page).toContain(`lastUpdated: LEGAL_VERSIONS.${doc},`);
    }
    for (const v of Object.values(LEGAL_VERSIONS)) {
      expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('consentParts', () => {
  it('turns tags into links and fills in the versions', () => {
    expect(
      consentParts(
        'Agree to <licence>the licence</licence> v{licenceVersion} and <terms>terms</terms> v{termsVersion}.',
        { licence: '2027-01-02', terms: '2027-03-04' }
      )
    ).toEqual([
      { text: 'Agree to ' },
      { text: 'the licence', link: 'licence', href: '/licence' },
      { text: ' v2027-01-02 and ' },
      { text: 'terms', link: 'terms', href: '/terms' },
      { text: ' v2027-03-04.' },
    ]);
  });

  it('leaves an unknown tag or version as written, so a typo shows', () => {
    expect(consentText('<privacy>x</privacy> {fooVersion}')).toBe(
      '<privacy>x</privacy> {fooVersion}'
    );
  });

  it('every sentence names the licence version and links what it names', () => {
    for (const template of [CONSENT_COPY.agreePaid, CONSENT_COPY.agreeFree]) {
      const parts = consentParts(template);
      expect(consentText(template)).toContain(LEGAL_VERSIONS.licence);
      expect(consentText(template)).not.toMatch(/[<>{}]/);
      expect(parts.map((p) => (p.link ? p.href : null))).toEqual(
        expect.arrayContaining(['/licence', '/terms'])
      );
    }
    expect(
      consentParts(CONSENT_COPY.agreePaid).map((p) => (p.link ? p.href : null))
    ).toContain('/refund');
  });
});

describe('consentRecord', () => {
  it('sends every version on a paid order and no promise', () => {
    expect(consentRecord('o1', 'checkout')).toEqual({
      orderId: 'o1',
      kind: 'checkout',
      versions: { ...LEGAL_VERSIONS },
      noncommercial: false,
    });
  });

  it('sends the promise and no refund version on a free claim', () => {
    expect(consentRecord('o2', 'free_claim')).toEqual({
      orderId: 'o2',
      kind: 'free_claim',
      versions: {
        terms: LEGAL_VERSIONS.terms,
        licence: LEGAL_VERSIONS.licence,
      },
      noncommercial: true,
    });
    expect(CONSENT_ENDPOINT).toBe('/api/store/consent');
  });
});

describe('recordConsent', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('posts the record, kept alive past the page', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(recordConsent('o3', 'checkout')).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('/api/store/consent');
    expect(init).toMatchObject({ method: 'POST', keepalive: true });
    expect(JSON.parse(String(init.body))).toEqual(
      consentRecord('o3', 'checkout')
    );
  });

  it('gives up waiting after the timeout, without throwing', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {}))
    );
    const answer = recordConsent('o4', 'checkout', 1000);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(answer).resolves.toBe(false);
  });

  it('answers false on a refusal or a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 404 }))
    );
    await expect(recordConsent('o5', 'free_claim')).resolves.toBe(false);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    await expect(recordConsent('o5', 'free_claim')).resolves.toBe(false);
  });
});
