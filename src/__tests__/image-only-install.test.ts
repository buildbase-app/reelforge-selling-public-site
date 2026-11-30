import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: {},
  siteUrl: 'https://renderweld.com',
  isNoindexSite: false,
  buildbaseEnvironment: undefined,
}));

import { INSTALL_COMMANDS } from '@/components/store/setup-guide';
import { RENDERWELD_IMAGE } from '@/config/image';

// Buyers install the published Docker image, never the source: no git clone,
// no build, no link to the repository in the install steps.
const BUILD_FROM_SOURCE = /git clone|--build\b|docker build|github\.com/;

describe('install steps use the Docker image only', () => {
  it('the setup guide takes the install files from the image', () => {
    const all = INSTALL_COMMANDS.join('\n');
    expect(all).toContain(
      `docker run --rm ${RENDERWELD_IMAGE.name}:${RENDERWELD_IMAGE.tag} renderweld init | tar -x`
    );
    expect(all).not.toMatch(BUILD_FROM_SOURCE);
  });

  it('pulls the latest tag, which every release moves', () => {
    expect(RENDERWELD_IMAGE.tag).toBe('latest');
    expect(INSTALL_COMMANDS.join('\n')).toContain(
      'docker run --rm renderweld/renderweld:latest renderweld init | tar -x'
    );
  });

  it('the home page steps build nothing from source', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/product/home-sections.tsx'),
      'utf8'
    );
    const steps = src.slice(
      src.indexOf('const STEPS'),
      src.indexOf('] as const;', src.indexOf('const STEPS'))
    );
    expect(steps).toContain('renderweld init | tar -x');
    expect(steps).not.toMatch(BUILD_FROM_SOURCE);
    expect(src).not.toContain('siteConfig.repo.url');
  });
});
