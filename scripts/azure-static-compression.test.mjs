import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';
import { createFrontendServer } from './azure-static-server.mjs';

function readRaw(base, resource, encoding, method = 'GET') {
  return new Promise((resolve, reject) => {
    const headers = encoding === undefined ? {} : { 'Accept-Encoding': encoding };
    const req = request(new URL(resource, base), { method, headers }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

test('servidor estatico negocia compresion sin alterar los archivos', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mabs-compression-'));
  const js = Buffer.from('const mensaje = "frontend MABS";\n'.repeat(400));
  const css = Buffer.from('.producto { color: green; display: flex; }\n'.repeat(100));
  const html = Buffer.from('<main>Pagina publica MABS</main>\n'.repeat(100));
  const png = Buffer.alloc(2048, 42);
  await Promise.all([
    writeFile(path.join(root, 'app.js'), js), writeFile(path.join(root, 'app.css'), css),
    writeFile(path.join(root, 'index.html'), html), writeFile(path.join(root, 'icon.png'), png),
    writeFile(path.join(root, 'tiny.js'), 'ok();'),
  ]);
  const server = createFrontendServer({ root, backendOrigin: '' });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith('mabs-compression-'));
    await rm(root, { recursive: true, force: true });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  await t.test('Brotli y gzip producen bytes validos y reducen la transferencia', async () => {
    for (const [encoding, decompress] of [['br', brotliDecompressSync], ['gzip', gunzipSync]]) {
      const response = await readRaw(base, '/app.js', encoding);
      assert.equal(response.status, 200);
      assert.equal(response.headers['content-encoding'], encoding);
      assert.equal(response.headers.vary, 'Accept-Encoding');
      assert.equal(response.headers['content-type'], 'text/javascript; charset=utf-8');
      assert.equal(response.headers['content-length'], undefined);
      assert.deepEqual(decompress(response.body), js);
      assert.ok(response.body.length < js.length);
    }
  });
  await t.test('calidades, exclusiones y wildcard eligen la representacion aceptada', async () => {
    for (const [accept, expected] of [
      ['gzip, br', 'br'], ['br;q=0.3, gzip;q=0.8', 'gzip'],
      ['br;q=0, gzip', 'gzip'], ['*;q=0.5, br;q=0', 'gzip'],
      ['br;q=0, gzip;q=0', undefined], ['deflate', undefined],
      ['gzip;q=0.5, identity;q=1', undefined], [undefined, undefined],
    ]) {
      const response = await readRaw(base, '/app.js', accept);
      assert.equal(response.status, 200);
      assert.equal(response.headers['content-encoding'], expected, String(accept));
      if (!expected) assert.deepEqual(response.body, js);
    }
    assert.equal((await readRaw(base, '/app.js', 'identity;q=0, *;q=0')).status, 406);
  });
  await t.test('CSS y fallback SPA se comprimen; HEAD negocia sin enviar cuerpo', async () => {
    const style = await readRaw(base, '/app.css', 'gzip');
    assert.deepEqual(gunzipSync(style.body), css);
    assert.equal(style.headers['content-type'], 'text/css; charset=utf-8');
    const page = await readRaw(base, '/public/render/home', 'br');
    assert.deepEqual(brotliDecompressSync(page.body), html);
    const head = await readRaw(base, '/app.js', 'br', 'HEAD');
    assert.equal(head.headers['content-encoding'], 'br');
    assert.equal(head.headers['content-length'], undefined);
    assert.equal(head.body.length, 0);
  });
  await t.test('imagenes y archivos pequenos mantienen identidad y longitud correcta', async () => {
    for (const [resource, content] of [['/icon.png', png], ['/tiny.js', Buffer.from('ok();')]]) {
      const response = await readRaw(base, resource, 'gzip, br');
      assert.equal(response.headers['content-encoding'], undefined);
      assert.equal(Number(response.headers['content-length']), content.length);
      assert.deepEqual(response.body, content);
    }
  });
  await t.test('la API sigue siendo manejada por el proxy', async () => {
    const response = await readRaw(base, '/api/productos', 'br');
    assert.equal(response.status, 503);
    assert.equal(response.headers['content-encoding'], undefined);
    assert.equal(response.headers['cache-control'], 'no-store');
  });
});
