import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

/**
 * The post-deploy sign-in smoke test and the nightly alert (studio issue
 * #605). The browser part runs in CI; these check what counts as reaching
 * the hosted page and that a failure is reported.
 */

const require = createRequire(import.meta.url);
const { SIGN_IN_DEADLINE_MS, reachedHostedSignIn, sendAlert, describePage } =
  require('../../scripts/lib/smoke.cjs') as {
    describePage: (seen?: {
      url?: string;
      status?: number | null;
      mitigated?: string | null;
      title?: string;
      text?: string;
    }) => string;
    SIGN_IN_DEADLINE_MS: number;
    reachedHostedSignIn: (
      site: string,
      url: string,
      hostedHost?: string
    ) => boolean;
    sendAlert: (
      text: string,
      env: Record<string, string | undefined>,
      fetchImpl: typeof fetch
    ) => Promise<boolean>;
  };

const SITE = 'https://renderweld.com';

describe('reachedHostedSignIn', () => {
  it('gives Sign In 10 seconds', () => {
    expect(SIGN_IN_DEADLINE_MS).toBe(10_000);
  });

  it('passes once the browser is on another https host', () => {
    expect(
      reachedHostedSignIn(SITE, 'https://auth.example.test/sign-in?x=1')
    ).toBe(true);
  });

  it('fails while the browser is still on the store', () => {
    expect(reachedHostedSignIn(SITE, 'https://renderweld.com/')).toBe(false);
    expect(reachedHostedSignIn(SITE, 'https://renderweld.com/signin')).toBe(
      false
    );
  });

  it('fails on a plain http page or an address it cannot read', () => {
    expect(reachedHostedSignIn(SITE, 'http://auth.example.test/')).toBe(false);
    expect(reachedHostedSignIn(SITE, 'about:blank')).toBe(false);
  });

  it('holds to HOSTED_HOST when it is set', () => {
    expect(
      reachedHostedSignIn(
        SITE,
        'https://id.auth.example.test/',
        'auth.example.test'
      )
    ).toBe(true);
    expect(
      reachedHostedSignIn(
        SITE,
        'https://evil.example.test/',
        'auth.example.test'
      )
    ).toBe(false);
  });
});

describe('sendAlert', () => {
  it('posts the text to ALERT_WEBHOOK_URL', async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 200 }));
    const sent = await sendAlert(
      'smoke failed',
      { ALERT_WEBHOOK_URL: 'https://hooks.example.test/x' },
      fetchImpl as unknown as typeof fetch
    );
    expect(sent).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith('https://hooks.example.test/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'smoke failed' }),
    });
  });

  it('only logs when no webhook is set, and never throws', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchImpl = vi.fn(async () => {
      throw new Error('down');
    });
    await expect(
      sendAlert('x', {}, fetchImpl as unknown as typeof fetch)
    ).resolves.toBe(false);
    await expect(
      sendAlert(
        'x',
        { ALERT_WEBHOOK_URL: 'https://hooks.example.test/x' },
        fetchImpl as unknown as typeof fetch
      )
    ).resolves.toBe(false);
    error.mockRestore();
  });
});

describe('npm scripts', () => {
  it('offers the smoke test and the alerting nightly run', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['smoke:sign-in']).toBe('node scripts/smoke-sign-in.cjs');
    expect(pkg.scripts['e2e:personal:nightly']).toBe(
      'node scripts/alert-on-failure.cjs e2e:personal'
    );
  });
});

describe('workflows', () => {
  /** One job's block in a workflow: from `  <name>:` to the next job. */
  const job = (workflow: string, name: string) => {
    const start = workflow.indexOf(`\n  ${name}:\n`);
    expect(start, name).toBeGreaterThan(-1);
    const rest = workflow.slice(start + 1);
    const next = rest.slice(1).search(/\n {2}[a-z][\w-]*:\n/);
    return next === -1 ? rest : rest.slice(0, next + 1);
  };

  it('runs the sign-in smoke test after each deploy', () => {
    const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
    for (const [name, needs, site] of [
      ['smoke-sign-in-test', 'deploy-test', 'https://dev.renderweld.com'],
      ['smoke-sign-in', 'deploy', 'https://renderweld.com'],
    ]) {
      const block = job(deploy, name);
      expect(block).toContain(`needs: ${needs}\n`);
      expect(block).toContain(`SITE: ${site}\n`);
      expect(block).toContain('npx playwright install --with-deps chromium');
      expect(block).toContain('run: npm run smoke:sign-in');
      expect(block).toContain(
        'ALERT_WEBHOOK_URL: ${{ secrets.ALERT_WEBHOOK_URL }}'
      );
    }
  });

  it('runs the alerting e2e:personal every night against the test site', () => {
    const nightly = readFileSync(
      '.github/workflows/nightly-sign-in.yml',
      'utf8'
    );
    expect(nightly).toMatch(/\n {2}schedule:\n {4}- cron: '[^']+'\n/);
    expect(nightly).toContain('\n  workflow_dispatch:\n');
    expect(nightly).toContain('\npermissions:\n  contents: read\n');
    expect(nightly).toContain('SITE: https://dev.renderweld.com\n');
    expect(nightly).not.toMatch(/SITE: https:\/\/renderweld\.com/);
    expect(nightly).toContain(
      'ALERT_WEBHOOK_URL: ${{ secrets.ALERT_WEBHOOK_URL }}'
    );
    expect(nightly).toContain('run: npm run e2e:personal:nightly');
    // Actions pinned to a full commit, as in every workflow (#114).
    for (const [, ref] of nightly.matchAll(/uses: [^@\s]+@(\S+)/g))
      expect(ref).toMatch(/^[0-9a-f]{40}$/);
  });
});

describe('describePage', () => {
  it('says when no page opened', () => {
    expect(describePage()).toBe('no page opened');
  });

  it('names the address, response, title and text on one line', () => {
    expect(
      describePage({
        url: 'https://renderweld.com/',
        status: 403,
        mitigated: 'challenge',
        title: 'Just a moment...',
        text: 'Verify you are\n\n  human',
      })
    ).toBe(
      'at https://renderweld.com/ | first response 403 (cf-mitigated: challenge) | title "Just a moment..." | text "Verify you are human"'
    );
  });

  it('cuts the page text to 200 characters', () => {
    const line = describePage({
      url: 'https://renderweld.com/',
      text: 'x'.repeat(500),
    });
    expect(line).toContain(`text "${'x'.repeat(200)}"`);
    expect(line).toContain('first response ?');
  });
});
