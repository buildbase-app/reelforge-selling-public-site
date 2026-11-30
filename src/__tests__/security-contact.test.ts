import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import {
  SECURITY_TXT_EXPIRES,
  securityTxtFields,
  siteConfig,
} from '@/config/site';
import { buildLlmsFullTxt } from '@/lib/agent/content';

/** Security reports go to security@renderweld.com (studio issue #550). */

const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('security contact (studio issue #550)', () => {
  it('security.txt names security@, English and the /security policy', () => {
    expect(siteConfig.contact.security).toBe('security@renderweld.com');
    expect(securityTxtFields('https://renderweld.com/')).toEqual({
      contact: 'mailto:security@renderweld.com',
      expires: SECURITY_TXT_EXPIRES,
      preferredLanguages: 'en',
      policy: 'https://renderweld.com/security',
    });
  });

  it('gives security.txt a valid expiry date', () => {
    expect(Number.isNaN(Date.parse(SECURITY_TXT_EXPIRES))).toBe(false);
  });

  it('the agent stack serves those fields', () => {
    expect(src('src/lib/agent/index.ts')).toContain(
      'security: securityTxtFields(siteUrl)'
    );
  });

  it('llms-full.txt and the contact page name the address', () => {
    expect(buildLlmsFullTxt()).toContain(
      'Security: mailto:security@renderweld.com'
    );
    const contact = src('src/app/[locale]/(marketing)/contact/page.tsx');
    expect(contact).toContain('email: contact.security');
    expect(contact).toContain(
      'Found a security problem? Report it privately here.'
    );
  });

  it('SECURITY.md offers the address and covers checkout and licence keys', () => {
    const policy = src('SECURITY.md');
    expect(policy).toContain('security@renderweld.com');
    expect(policy).toMatch(/checkout/);
    expect(policy).toMatch(/licence keys/);
  });
});
