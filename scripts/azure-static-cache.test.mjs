import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFrontendServer } from './azure-static-server.mjs';

test('cache de assets y actualizaciones de despliegue', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mabs-cache-'));
  const htmlPath = path.join(root, 'index.html');
  const server = createFrontendServer({ root, backendOrigin: '' });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith('mabs-cache-'));
    await rm(root, { recursive: true, force: true });
  });
  await mkdir(path.join(root, 'assets'));
  await Promise.all([
    writeFile(htmlPath, '<main>version uno</main>'),
    writeFile(path.join(root, 'version.json'), '{"buildId":"uno"}'),
    writeFile(path.join(root, 'assets/app-D_pEiEIm.js'), 'const version = 1;\n'.repeat(200)),
    writeFile(path.join(root, 'assets/app-fBUwMV1A.css'), '.app{color:green}'),
    writeFile(path.join(root, 'assets/favicon.png'), 'icono'),
  ]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (resource, headers = {}, method = 'GET') => fetch(base + resource, { headers, method });

  await t.test('assets con hash tienen un ano; archivos sin version deben revalidarse', async () => {
    for (const resource of ['/assets/app-D_pEiEIm.js', '/assets/app-fBUwMV1A.css']) {
      const response = await get(resource);
      assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
      assert.ok(response.headers.get('etag'));
      assert.ok(response.headers.get('last-modified'));
      await response.arrayBuffer();
    }
    for (const resource of ['/', '/index.html', '/public/render/home', '/assets/favicon.png']) {
      const response = await get(resource);
      assert.equal(response.headers.get('cache-control'), 'no-cache');
      assert.ok(response.headers.get('etag'));
      await response.arrayBuffer();
    }
  });
  await t.test('ETag devuelve 304 sin cuerpo y conserva Vary al usar Brotli', async () => {
    const response = await get('/assets/app-D_pEiEIm.js', { 'Accept-Encoding': 'br' });
    const etag = response.headers.get('etag');
    await response.arrayBuffer();
    for (const method of ['GET', 'HEAD']) {
      const cached = await get('/assets/app-D_pEiEIm.js', {
        'Accept-Encoding': 'br', 'If-None-Match': `"otro", ${etag}`,
      }, method);
      assert.equal(cached.status, 304);
      assert.equal(cached.headers.get('etag'), etag);
      assert.equal(cached.headers.get('vary'), 'Accept-Encoding');
      assert.equal(cached.headers.get('content-length'), null);
      assert.equal((await cached.arrayBuffer()).byteLength, 0);
    }
  });
  await t.test('Last-Modified revalida; If-None-Match tiene prioridad sobre la fecha', async () => {
    const response = await get('/assets/favicon.png');
    const since = response.headers.get('last-modified');
    await response.arrayBuffer();
    const cached = await get('/assets/favicon.png', { 'If-Modified-Since': since });
    assert.equal(cached.status, 304);
    const changed = await get('/assets/favicon.png', {
      'If-Modified-Since': since, 'If-None-Match': '"otra-version"',
    });
    assert.equal(changed.status, 200);
    await changed.arrayBuffer();
  });
  await t.test('el HTML actualizado invalida el ETag y version.json nunca devuelve 304', async () => {
    const previous = await get('/public/render/home');
    const etag = previous.headers.get('etag');
    await previous.text();
    await writeFile(htmlPath, '<main>version nueva del despliegue</main>');
    const future = new Date(Date.now() + 5000);
    await utimes(htmlPath, future, future);
    const updated = await get('/public/render/home', { 'If-None-Match': etag });
    assert.equal(updated.status, 200);
    assert.notEqual(updated.headers.get('etag'), etag);
    assert.match(await updated.text(), /version nueva/);
    const version = await get('/version.json', { 'If-None-Match': '*', 'If-Modified-Since': future.toUTCString() });
    assert.equal(version.status, 200);
    assert.equal(version.headers.get('cache-control'), 'no-store');
    assert.equal(version.headers.get('etag'), null);
    assert.deepEqual(await version.json(), { buildId: 'uno' });
  });
  await t.test('un chunk inexistente no recibe HTML ni cache inmutable', async () => {
    for (const resource of ['/assets/old-ABCDEFGH.js', '/assets/']) {
      const response = await get(resource);
      assert.equal(response.status, 404);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.doesNotMatch(await response.text(), /<main>/);
    }
  });
});
