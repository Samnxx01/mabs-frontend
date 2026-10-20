import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFrontendServer } from './azure-static-server.mjs';

test('proxy de activacion y rutas del frontend', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'mabs-proxy-'));
  await writeFile(path.join(root, 'index.html'), '<main>SPA</main>');
  const calls = [];
  const upstream = createServer((req, res) => {
    calls.push({ url: req.url, accept: req.headers.accept, cookie: req.headers.cookie });
    if (req.url.endsWith('/invalid')) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end('{"error":"Token invalido"}');
    }
    if (req.url.endsWith('/slow')) return;
    res.writeHead(302, { Location: 'https://mabsygabs.com/activar-cuenta?nombre=Cliente' });
    res.end();
  });
  const listen = async server => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${server.address().port}`;
  };
  const backendOrigin = await listen(upstream);
  const proxy = createFrontendServer({ root, backendOrigin, timeoutMs: 100 });
  const base = await listen(proxy);
  const missing = createFrontendServer({ root, backendOrigin: '' });
  const missingBase = await listen(missing);
  try {
    const ok = await fetch(`${base}/api/verificar/example`, {
      redirect: 'manual', headers: { Accept: 'text/html', Cookie: 'private=value' },
    });
    assert.equal(ok.status, 302);
    assert.equal(ok.headers.get('location'), 'https://mabsygabs.com/activar-cuenta?nombre=Cliente');
    assert.equal(ok.headers.get('cache-control'), 'no-store');
    assert.deepEqual(calls[0], { url: '/api/verificar/example', accept: 'text/html', cookie: undefined });
    const invalid = await fetch(`${base}/api/verificar/invalid`, { headers: { Accept: 'application/json' } });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'Token invalido' });
    const before = calls.length;
    assert.equal((await fetch(`${base}/api/verificar/example`, { method: 'HEAD' })).status, 405);
    assert.equal((await fetch(`${base}/api/verificar/example`, { method: 'POST' })).status, 405);
    assert.equal(calls.length, before);
    // Resto de /api: proxy transparente (conserva método, cookies y cuerpo hacia el backend).
    const otra = await fetch(`${base}/api/other?x=1`, { redirect: 'manual', headers: { Cookie: 'sid=1' } });
    assert.equal(otra.status, 302);
    assert.equal(calls.at(-1).url, '/api/other?x=1');
    assert.equal(calls.at(-1).cookie, 'sid=1');
    assert.equal((await fetch(`${missingBase}/api/other`)).status, 503);
    assert.equal(await (await fetch(`${base}/activar-cuenta`)).text(), '<main>SPA</main>');
    assert.equal((await fetch(`${missingBase}/api/verificar/example`)).status, 503);
    assert.equal((await fetch(`${base}/api/verificar/slow`)).status, 502);
  } finally {
    for (const server of [proxy, missing, upstream]) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    await rm(root, { recursive: true, force: true });
  }
});
