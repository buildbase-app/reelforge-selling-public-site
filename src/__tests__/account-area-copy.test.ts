import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import en from '@/i18n/messages/en';

const ROOT = join(__dirname, '..', '..');

/**
 * The account area sells one-time licences to one buyer: no trials,
 * subscriptions, seats, credits, workspaces or developer demo text, and no
 * unused starter copy shipped in every page's messages (studio issues
 * #755-#763, #648).
 */
describe('account area copy', () => {
  const messages = JSON.stringify(en);

  it.each([
    ['trial', /\btrial\b/i],
    [
      'subscription',
      /active subscription|subscription gate|manage subscription/i,
    ],
    ['seats', /\bseats?\b/i],
    ['credits', /\bcredits?\b/i],
    ['feature flags and user attributes', /feature flags|user attributes/i],
    ['placeholder pages', /content goes here/i],
    ['demo notifications', /demo event|merge tag/i],
    ['developer instructions', /npm run|seed:org|BuildBase console/i],
    ['BuildBase account wording', /BuildBase account/i],
    [
      'workspace settings',
      /manage workspace|delete workspace|transfer ownership/i,
    ],
  ])('has no %s wording in the messages', (_name, pattern) => {
    expect(messages).not.toMatch(pattern);
  });

  it('ships only the served English messages', () => {
    for (const code of ['hi', 'es', 'fr', 'de', 'ja', 'zh', 'ar']) {
      expect(
        existsSync(join(ROOT, 'src', 'i18n', 'messages', `${code}.ts`))
      ).toBe(false);
    }
  });

  it('shows no workspace settings in the sidebar, and the switcher only with more than one workspace', () => {
    const sidebar = readFileSync(
      join(ROOT, 'src', 'components', 'app-sidebar.tsx'),
      'utf8'
    );
    expect(sidebar).not.toMatch(
      /openWorkspaceSettings\('(general|users|subscription)'\)/
    );
    expect(sidebar).toContain('workspaces.length > 1');
  });
});
