import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const notes = readFileSync(join(root, 'DEPLOY_CLOUDFLARE.md'), 'utf8');
const prodEnv = readFileSync(join(root, '.env.production'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

/** The expected settings of both sign-in clients (studio issue #606). */
describe('sign-in client notes', () => {
  it('lists the expected settings of both clients', () => {
    expect(notes).toContain('### The two sign-in clients must match');
    for (const setting of [
      'Redirect URL',
      'Allowed origin',
      'Sign-in methods',
      'Webhook endpoint',
    ])
      expect(notes).toContain(setting);
  });

  it('matches the redirect URL each build uses', () => {
    expect(prodEnv).toMatch(
      /^NEXT_PUBLIC_BUILDBASE_REDIRECT_URL=https:\/\/renderweld\.com$/m
    );
    expect(pkg.scripts['deploy:dev']).toContain(
      'NEXT_PUBLIC_BUILDBASE_REDIRECT_URL=https://dev.renderweld.com'
    );
    expect(notes).toContain('`https://renderweld.com` (no other)');
    expect(notes).toContain('`https://dev.renderweld.com` (no other)');
  });
});
