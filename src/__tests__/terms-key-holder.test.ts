// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guest checkout creates no account, so the terms must not say keys go to
 * an account (studio issue #567).
 */
const TERMS = readFileSync(
  join(__dirname, '..', 'content', 'pages', 'terms', 'en.ts'),
  'utf8'
);

describe('terms: who licence keys are issued to', () => {
  it('issues keys to the buyer named on the order, account or not', () => {
    expect(TERMS).toContain(
      'Licence keys are issued to the buyer named on the order, whether or not they have an account.'
    );
  });

  it('no longer says keys go to the account that bought them', () => {
    expect(TERMS).not.toMatch(/issued to the account that/i);
  });
});

describe('terms: account deletion and guest buyers (studio issue #715)', () => {
  it('says what deleting an account does to paid keys', () => {
    expect(TERMS).toContain('${ACCOUNT_DELETION}');
  });

  it('covers buyers who have no account', () => {
    expect(TERMS).toContain(
      'If you no longer have an account (for example because you deleted it), your licence and key stay valid'
    );
  });
});

describe('terms: testing permission (studio issue #717)', () => {
  it('points to /security, not security.txt', () => {
    expect(TERMS).toContain('except as our [security page](/security) allows');
    expect(TERMS).not.toContain('security.txt');
  });
});
