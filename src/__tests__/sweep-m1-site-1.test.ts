// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

const { default: securityPage } = await import('@/content/pages/security/en');

const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('help page refunds (studio #724)', () => {
  it('links /refund in one line and reads no console refund block', () => {
    const help = src('src/components/help/help-center.tsx');
    expect(help).toContain('Our refund policy is at');
    expect(help).toContain('href="/refund"');
    expect(help).not.toContain('policyHtml');
    expect(src('src/app/[locale]/(marketing)/help/page.tsx')).not.toContain(
      'getRichContent'
    );
  });
});

describe('security page (studio #893)', () => {
  it('has a scope, a good-faith promise and says the mailbox is the only route', () => {
    expect(securityPage.body).toContain('### Scope');
    expect(securityPage.body).toContain('### Good-faith research');
    expect(securityPage.body).toContain('mailto:security@renderweld.com');
    expect(securityPage.body).toContain('the mailbox is the only route');
  });
});

describe('content failures are visible (studio #887)', () => {
  it('logs an unavailable content read at warn, not debug', () => {
    const content = src('src/lib/platform/content.ts');
    expect(content).toContain('logger.warn(`Content: ${what} unavailable`');
    expect(content).not.toContain('logger.debug(`Content:');
  });
});
