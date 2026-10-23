import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveSeoBuildApi } from './seo-build-config.mjs';

test('SEO resolves production dotenv files and explicit deployment overrides', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mabs-seo-'));
  try {
    await writeFile(join(root, '.env'), 'VITE_API_URL=https://example.test/base\n');
    await writeFile(join(root, '.env.production'), 'VITE_API_URL=https://example.test/production/\n');
    assert.equal(resolveSeoBuildApi('production', root, {}), 'https://example.test/production');
    assert.equal(resolveSeoBuildApi('production', root, { SEO_API_URL: 'https://example.test/deploy/' }), 'https://example.test/deploy');
    assert.equal(resolveSeoBuildApi('production', root, { VITE_API_URL: 'https://example.test/client' }), 'https://example.test/client');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
