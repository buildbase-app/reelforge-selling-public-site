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

import security from '@/content/pages/security/en';
import { DEFAULT_FAQS } from '@/lib/platform/faqs';
import en from '@/i18n/messages/en';
import tools from '@/data/mcp-tools.json';
import {
  PAGES,
  PRODUCT_FACTS,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildSkillMarkdown,
} from '@/lib/agent/content';

/** Copy fixes from the content review (studio issues #618 to #700). */

const src = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('demo reel end card (studio issue #616)', () => {
  it('says who drives RenderWeld, not the protocol', () => {
    const script = src('scripts/reels/render-demo-reels.mjs');
    expect(script).toContain(
      "subline: 'Self-hosted. Driven by your AI agent.'"
    );
    expect(script).not.toContain('Driven over MCP');
  });
});

describe('security page (studio issue #622)', () => {
  it('names security@renderweld.com and no old repository', () => {
    expect(security.body).toContain('security@renderweld.com');
    expect(security.body).not.toContain('reelforge-selling-public-site');
    expect(security.body).not.toMatch(/the studio/i);
  });
});

describe('demo length (studio issue #632)', () => {
  it('quotes no second run length beside the hero replay', () => {
    for (const f of Object.values(DEFAULT_FAQS).flat())
      expect(f.answer).not.toMatch(/\d+-second/);
    expect(PRODUCT_FACTS).not.toMatch(/\d+-second/);
    const home = src('src/components/product/home-sections.tsx');
    expect(home).not.toMatch(/18-second/);
    expect(home).toContain('<code className="rf-chip">{DEMO.prompt}</code>');
  });
});

describe('help page (studio issue #636)', () => {
  it('has the new description and no empty-state line', () => {
    expect(en.help.description).toBe(
      "Answers to common questions about RenderWeld, licences and orders. Setup steps are in the docs. Can't find what you need? Contact us."
    );
    expect(JSON.stringify(en.help)).not.toMatch(/will (appear|be published)/);
  });
});

describe('contact page (studio issue #643)', () => {
  it('asks for the order number only', () => {
    const contact = src('src/app/[locale]/(marketing)/contact/page.tsx');
    expect(contact).toContain(
      'If you have an order number, please include it.'
    );
    expect(contact).not.toContain('Write in English');
  });
});

describe('engine name (studio issue #618)', () => {
  it('names the HTML engine renderweld-html', () => {
    const reels = src('src/data/reels.json');
    expect(reels).not.toContain('reelforge-html');
    expect(reels).toContain('renderweld-html/0.1.0');
  });
});

describe('tool list summaries (studio issue #639)', () => {
  const summaries = tools.groups.flatMap((g) => g.tools.map((t) => t.summary));
  it('are whole sentences with no ticket numbers', () => {
    expect(summaries).toHaveLength(tools.count);
    for (const s of summaries) {
      expect(s).not.toMatch(/\(#\d+\)/);
      expect(s).not.toMatch(/\.\.\.$|\bincl\.$/);
      expect(s).toMatch(/[.)]$/);
    }
  });
});

describe('files AI assistants read (studio issue #699)', () => {
  it('drop the old disclaimers and BuildBase wording', () => {
    for (const text of [buildLlmsTxt(), buildLlmsFullTxt()]) {
      expect(text).not.toContain('should be read as a promise');
      expect(text).not.toContain('BuildBase account');
      expect(text).not.toContain('BuildBase Docs');
      expect(text).not.toMatch(/the studio's/);
    }
    expect(buildSkillMarkdown()).toContain('orders and profile');
    expect(buildSkillMarkdown()).not.toMatch(/workspaces|invoices/);
  });

  it('describe the account as orders, not team or workspace settings', () => {
    const account = PAGES.find((p) => p.path === '/dashboard');
    expect(account?.summary).not.toMatch(/team|notification/);
  });

  it('offer no workspace, seat or plan prompt', () => {
    const code = src('src/lib/agent/tools.ts');
    expect(code).not.toMatch(/defineMcpPrompt|name: 'summarize_workspace'/);
    expect(code).toContain('Read your RenderWeld orders and profile');
  });
});

describe('docs landing (studio issue #698)', () => {
  it('has the new lede, the AI-assistant label and no GitHub link', () => {
    const docs = src('src/app/[locale]/(marketing)/docs/page.tsx');
    expect(docs).toContain(
      'Set up RenderWeld, connect your AI agent and make your first video.'
    );
    expect(docs).toContain('For AI assistants:');
    expect(docs).not.toContain('github.com');
  });
});
