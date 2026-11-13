import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageFrontendServer } from './package-frontend-server.mjs';

test('el servidor empaquetado arranca fuera del repo sin imports locales ausentes', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mabs-server-package-'));
  let server;
  t.after(async () => {
    if (server) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith('mabs-server-package-'));
    await rm(root, { recursive: true, force: true });
  });
  const output = path.join(root, 'azure-static-server.mjs');
  await packageFrontendServer(output);
  await writeFile(path.join(root, 'index.html'), '<main>MABS desplegado</main>'.repeat(100));
  const { createFrontendServer } = await import(pathToFileURL(output).href);
  server = createFrontendServer({ root, backendOrigin: '' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/public/render/home`, {
    headers: { 'Accept-Encoding': 'gzip' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-encoding'), 'gzip');
  assert.equal(await response.text(), '<main>MABS desplegado</main>'.repeat(100));
});
