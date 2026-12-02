import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFrontendServer } from './azure-static-server.mjs';

const PLANTILLA = `<html><head><title></title>
<meta name="description" content="" />
<meta name="robots" content="index, follow" />
<meta property="og:site_name" content="" />
</head><body></body></html>`;

test('index, favicon y robots salen de la API; si falla se sirve lo publicado', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'mabs-seo-'));
  await mkdir(path.join(root, 'assets'));
  await writeFile(path.join(root, 'index.html'), PLANTILLA);
  await writeFile(path.join(root, 'assets/favicon.png'), 'estatico');
  await writeFile(path.join(root, 'robots.txt'), 'estatico');
  let titulo = 'Empresa <A> & "B"';
  let caido = false;
  const api = createServer((req, res) => {
    if (caido) { res.writeHead(500); return res.end(); }
    if (req.url === '/api/seo/archivo/robots') return res.end('User-agent: *\nAllow: /\n');
    if (req.url === '/api/seo/archivo/sitemap') { res.writeHead(404); return res.end('no'); }
    const cuerpo = req.url.startsWith('/api/seo/')
      ? { seo: { siteUrl: 'https://entorno.example', title: titulo, noindexPaths: ['/admin'], indexable: true } }
      : req.url.includes('perfil')
        ? { perfil: { razon_social: 'Razón parametrizada', descripcion: 'Descripción' } }
        : { logo: { mimetype: 'image/jpeg', base64: Buffer.from('logo').toString('base64') } };
    res.end(JSON.stringify(cuerpo));
  });
  const listen = async (server) => {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${server.address().port}`;
  };
  const server = createFrontendServer({ root, backendOrigin: await listen(api), seoTtlMs: 1 });
  const base = await listen(server);
  const pedir = (ruta, opciones) => fetch(`${base}${ruta}`, opciones);
  try {
    const home = await pedir('/');
    const html = await home.text();
    assert.match(html, /<title>Empresa &lt;A&gt; &amp; &quot;B&quot;<\/title>/);
    assert.match(html, /og:site_name" content="Razón parametrizada"/);
    assert.match(html, /content="index, follow"/);
    assert.match(html, /rel="canonical" href="https:\/\/entorno\.example"/);
    assert.equal((await pedir('/', { headers: { 'If-None-Match': home.headers.get('etag') } })).status, 304);
    assert.match(await (await pedir('/admin/x')).text(), /noindex, nofollow/);

    const favicon = await pedir('/assets/favicon.png');
    assert.equal(favicon.headers.get('content-type'), 'image/jpeg');
    assert.equal(await favicon.text(), 'logo');
    assert.match(await (await pedir('/robots.txt')).text(), /^User-agent/);
    assert.equal((await pedir('/sitemap.xml')).status, 404);

    titulo = 'Título nuevo';
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.match(await (await pedir('/')).text(), /<title>Título nuevo<\/title>/);

    caido = true;
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.match(await (await pedir('/')).text(), /<title>Título nuevo<\/title>/);
    const sinApi = createFrontendServer({ root, backendOrigin: `http://127.0.0.1:${api.address().port}` });
    const otra = await listen(sinApi);
    assert.equal(await (await fetch(`${otra}/robots.txt`)).text(), 'estatico');
    assert.equal(await (await fetch(`${otra}/assets/favicon.png`)).text(), 'estatico');
    assert.match(await (await fetch(`${otra}/`)).text(), /<title><\/title>/);
    sinApi.closeAllConnections();
    sinApi.close();
  } finally {
    for (const s of [server, api]) { s.closeAllConnections(); s.close(); }
    await rm(root, { recursive: true, force: true });
  }
});
