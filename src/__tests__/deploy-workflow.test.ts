// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The deploy workflow names the same Cloudflare account as wrangler.jsonc,
 * checks the real production site and fails on an unhealthy answer (studio
 * issue #541), and gives the API token only to the steps that call
 * Cloudflare (studio issue #540).
 */
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const workflow = read('.github/workflows/deploy.yml');
const wrangler = read('wrangler.jsonc');

describe('deploy workflow', () => {
  it('names the account that wrangler.jsonc names', () => {
    const configured = /"account_id":\s*"([0-9a-f]{32})"/.exec(wrangler)?.[1];
    expect(configured).toBeTruthy();
    const named = [
      ...workflow.matchAll(/CLOUDFLARE_ACCOUNT_ID:\s*([0-9a-f]{32})/g),
    ].map((m) => m[1]);
    expect(named.length).toBeGreaterThanOrEqual(2);
    for (const id of named) expect(id).toBe(configured);
  });

  it('checks renderweld.com and fails the job when it is unhealthy', () => {
    expect(workflow).toContain('https://renderweld.com/api/health?deep=true');
    expect(workflow).toMatch(
      /did not return 200 within a minute\."\n\s+exit 1/
    );
    expect(workflow).not.toContain('reelforge.buildbase.app/api/health');
    expect(workflow).not.toContain('reelforge-dev.buildbase.app/api/health');
  });

  it('gives the API token to steps, never to a whole job', () => {
    const jobLevel = /^ {4}env:\n(?: {6}.*\n)*? {6}CLOUDFLARE_API_TOKEN:/m;
    expect(workflow).not.toMatch(jobLevel);
    expect(
      workflow.match(
        / {10}CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/g
      )
    ).toHaveLength(6);
  });
});

describe('dependency installs (studio issue #540)', () => {
  const workflows = readdirSync(join(process.cwd(), '.github/workflows'))
    .filter((f) => /\.ya?ml$/.test(f))
    .map((f) => ({ f, text: read(`.github/workflows/${f}`) }));

  it('installs with npm ci --ignore-scripts everywhere, so no package runs install scripts next to the deploy token', () => {
    const installs = workflows.flatMap(({ f, text }) =>
      [...text.matchAll(/\bnpm (?:ci|install|i)\b[^\n]*/g)].map((m) => ({
        f,
        line: m[0],
      }))
    );
    expect(installs.length).toBeGreaterThan(0);
    for (const { f, line } of installs)
      expect(`${f}: ${line}`).toBe(`${f}: npm ci --ignore-scripts`);
  });
});
