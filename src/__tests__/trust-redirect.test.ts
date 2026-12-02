import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// next.config.ts pulls in Sentry and OpenNext, so the test reads its text
// instead of importing it.
const config = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8');

describe('/trust', () => {
  it('sends /trust to the image check in the Docker install guide', () => {
    expect(config).toMatch(
      /source:\s*'\/trust',\s*destination:\s*'\/docs\/install\/docker#verify-the-image',\s*permanent:\s*false/
    );
  });
});
