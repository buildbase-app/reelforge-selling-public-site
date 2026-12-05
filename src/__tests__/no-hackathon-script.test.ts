// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The Ship or Die hackathon's verification script ran on public pages until
 * 31 December 2026 at the latest (studio #892). It is removed: the root
 * layout no longer loads it, so it cannot come back unnoticed.
 */
describe('Ship or Die script', () => {
  it('is not loaded by the root layout', () => {
    const layout = readFileSync(
      join(__dirname, '..', 'app', 'layout.tsx'),
      'utf8'
    );
    expect(layout).not.toMatch(/ship-or-die/i);
  });
});
