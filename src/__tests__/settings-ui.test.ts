import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SETTINGS_UI } from '@/lib/settings-ui';

/**
 * The settings dialog from the sidebar's profile button hides the screens a
 * one-time licence store has no use for, and keeps the rest visible.
 */
describe('settings dialog sections', () => {
  const sections = SETTINGS_UI.settings?.sections ?? {};

  it.each(['connected-agents', 'usage', 'credits', 'features'] as const)(
    'hides %s',
    (section) => {
      expect(sections[section]).toBe(false);
    }
  );

  it('hides nothing else', () => {
    expect(Object.keys(sections).sort()).toEqual([
      'connected-agents',
      'credits',
      'features',
      'usage',
    ]);
  });

  it('is passed to the provider', () => {
    const provider = readFileSync(
      join(__dirname, '..', 'components', 'saas-provider.tsx'),
      'utf8'
    );
    expect(provider).toContain('ui={SETTINGS_UI}');
  });
});
