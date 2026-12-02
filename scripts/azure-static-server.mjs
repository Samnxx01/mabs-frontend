import '../src/app/observability/instalarConsolaPrivada.js';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { pipeline, Readable } from 'node:stream';
import { createBrotliCompress, createGzip, constants as zlibConstants } from 'node:zlib';
import { readFile, stat } from 'node:fs/promises';
import http, { createServer } from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeoRuntime } from './seo-runtime.mjs';

const directory = path.dirname(fileURLToPath(import.meta.url));
const compressibleExtensions = new Set(['.js', '.css', '.html', '.json', '.svg', '.xml', '.txt', '.webmanifest']);

function staticCacheHeaders(root, asset, info) {
  const relative = path.relative(root, asset).split(path.sep).join('/');
  if (relative === 'version.json') return { 'Cache-Control': 'no-store' };
  const hashedAsset = /^assets\/.+-[\w-]{8,}\.[a-z0-9]+$/i.test(relative)
    && path.extname(asset).toLowerCase() !== '.html';
  return {
    'Cache-Control': hashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    // Validador debil compartido por gzip, Brotli e identidad: mismo contenido.
    ETag: `W/"${info.size.toString(16)}-${info.mtimeMs.toString(16)}"`,
    'Last-Modified': info.mtime.toUTCString(),
  };
}

function isNotModified(req, headers) {
  if (!headers.ETag) return false;
  const etags = req.headers['if-none-match'];
  if (etags !== undefined) {
    const normalize = value => value.trim().replace(/^W\//, '');
    return etags.split(',').some(value => value.trim() === '*'
      || normalize(value) === normalize(headers.ETag));
  }
  const since = Date.parse(req.headers['if-modified-since']);
  return Number.isFinite(since) && Date.parse(headers['Last-Modified']) <= since;
}

// Respeta q=0 y preferencias explicitas; br gana los empates frente a gzip.
function selectEncoding(header, compressible) {
  const qualities = new Map();
  for (const token of String(header || '').split(',')) {
    const [name, ...parameters] = token.trim().toLowerCase().split(';');
    if (!name) continue;
    const weight = parameters.map(value => value.trim()).find(value => value.startsWith('q='));
    const quality = weight ? Number(weight.slice(2)) : 1;
    qualities.set(name, Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0);
  }
  const quality = encoding => qualities.get(encoding) ?? qualities.get('*') ?? 0;
  const identity = qualities.get('identity') ?? (qualities.get('*') === 0 ? 0 : 1);
  let selected = 'identity';
  let best = qualities.has('identity') ? identity : 0;
  if (compressible) {
    for (const encoding of ['br', 'gzip']) {
      if (quality(encoding) > best) {
        selected = encoding;
        best = quality(encoding);
      }
    }
  }
  return selected === 'identity' && identity === 0 ? null : selected;
}
const contentTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.map': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

export function createFrontendServer({
  root = process.env.STATIC_ROOT || path.resolve(directory, '..', 'dist'),
  backendOrigin = process.env.BACKEND_ORIGIN,
  timeoutMs = 65000,
  seoTtlMs,
} = {}) {
  root = path.resolve(root);
  let backend;
  if (backendOrigin) {
    backend = new URL(backendOrigin);
    if (!['https:', 'http:'].includes(backend.protocol) || backend.username || backend.password
        || backend.pathname !== '/' || backend.search || backend.hash) {
      throw new Error('BACKEND_ORIGIN debe ser un origen HTTP(S), sin ruta ni credenciales.');
    }
  }

  const seo = backend ? createSeoRuntime({ backend, ttlMs: seoTtlMs }) : null;

  // Contenido generado en memoria (SEO): misma negociacion de compresion y revalidacion que los archivos.
  const enviar = (req, res, { status = 200, tipo, cuerpo }) => {
    const compressible = cuerpo.length >= 1024 && !/^image\/(?!svg)/.test(tipo);
    const encoding = selectEncoding(req.headers['accept-encoding'], compressible);
    if (compressible) res.setHeader('Vary', 'Accept-Encoding');
    if (!encoding) return reply(res, 406, 'Codificacion de respuesta no aceptable.');
    const cacheHeaders = {
      'Cache-Control': 'no-cache',
      ETag: `W/"${createHash('sha1').update(cuerpo).digest('base64url')}"`,
    };
    if (status === 200 && isNotModified(req, cacheHeaders)) {
      res.writeHead(304, cacheHeaders);
      return res.end();
    }
    const headers = { ...cacheHeaders, 'Content-Type': tipo };
    if (encoding === 'identity') headers['Content-Length'] = cuerpo.length;
    else headers['Content-Encoding'] = encoding;
    res.writeHead(status, headers);
    if (req.method === 'HEAD') return res.end();
    if (encoding === 'identity') return res.end(cuerpo);
    const compresor = encoding === 'br'
      ? createBrotliCompress({ params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } })
      : createGzip();
    pipeline(Readable.from([cuerpo]), compresor, res, (error) => { if (error) res.destroy(); });
  };

  const reply = (res, status, message) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ msg: message }));
  };

  const upstreamOptions = (req) => {
    const target = new URL(req.url || '/', 'http://localhost'); // solo path + query; el destino siempre es backend
    // Se conserva X-Forwarded-For tal como lo entrega Azure: su primer elemento es la IP real del cliente.
    const headers = { ...req.headers, host: backend.host };
    if (!headers['x-forwarded-for']) headers['x-forwarded-for'] = req.socket.remoteAddress || '';
    return {
      protocol: backend.protocol, hostname: backend.hostname, port: backend.port || undefined,
      method: req.method, path: `${target.pathname}${target.search}`, headers,
    };
  };
  const transport = () => (backend.protocol === 'https:' ? https : http);

  // Las cookies del backend se emiten para el dominio del frontend: sin Domain propio del backend.
  const reescribirCabeceras = (headers) => {
    const salida = { ...headers };
    if (salida['set-cookie']) {
      salida['set-cookie'] = salida['set-cookie'].map((cookie) => cookie.replace(/;\s*Domain=[^;]*/i, ''));
    }
    if (salida.location) {
      const destino = new URL(salida.location, backend);
      if (destino.origin === backend.origin) salida.location = `${destino.pathname}${destino.search}${destino.hash}`;
    }
    return salida;
  };

  const forward = (req, res) => {
    const upstream = transport().request({ ...upstreamOptions(req), timeout: timeoutMs }, (response) => {
      res.writeHead(response.statusCode || 502, reescribirCabeceras(response.headers));
      response.pipe(res);
    });
    upstream.on('timeout', () => upstream.destroy(new Error('timeout')));
    upstream.on('error', () => {
      // Nunca registrar la URL: puede contener tokens.
      console.error('[ApiProxy] No se pudo contactar al backend.');
      if (!res.headersSent) reply(res, 502, 'No se pudo contactar al servidor. Intenta nuevamente en unos minutos.');
      else res.destroy();
    });
    req.pipe(upstream);
  };

  // WebSocket / long-polling de Socket.IO.
  const forwardUpgrade = (req, socket, head) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (!backend || !pathname.startsWith('/socket.io/')) return socket.destroy();
    const upstream = transport().request(upstreamOptions(req));
    upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
      const lineas = [`HTTP/1.1 ${response.statusCode} ${response.statusMessage}`];
      for (const [nombre, valor] of Object.entries(response.headers)) {
        for (const v of [].concat(valor)) lineas.push(`${nombre}: ${v}`);
      }
      socket.write(`${lineas.join('\r\n')}\r\n\r\n`);
      if (upstreamHead?.length) socket.write(upstreamHead);
      upstreamSocket.pipe(socket).pipe(upstreamSocket);
      upstreamSocket.on('error', () => socket.destroy());
      socket.on('error', () => upstreamSocket.destroy());
    });
    // El backend respondió sin hacer upgrade (p. ej. 400/401): se devuelve tal cual y se cierra.
    upstream.on('response', (response) => {
      socket.end(`HTTP/1.1 ${response.statusCode} ${response.statusMessage}\r\nConnection: close\r\n\r\n`);
      response.resume();
    });
    upstream.on('error', () => socket.destroy());
    upstream.end(head);
  };

  const server = createServer(async (req, res) => {
    try {
      // No se aceptan URLs absolutas del cliente como destino del proxy.
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      // Socket.IO también habla HTTP (handshake y long-polling), no solo WebSocket.
      if (pathname.startsWith('/socket.io/')) {
        if (!backend) return reply(res, 503, 'API no configurada.');
        return forward(req, res);
      }
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        if (!/^\/api\/verificar\/[^/]+$/.test(pathname)) {
          // Resto de la API: proxy inverso transparente; el navegador solo conoce el dominio del frontend.
          if (!backend) return reply(res, 503, 'API no configurada.');
          return forward(req, res);
        }
        // HEAD no debe consumir un token mediante la conversión implícita a GET de Express.
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET');
          return reply(res, 405, 'Metodo no permitido.');
        }
        if (!backend) return reply(res, 503, 'Servicio de activacion no configurado.');
        try {
          const target = new URL(pathname, backend);
          const upstream = await fetch(target, {
            method: 'GET',
            headers: { Accept: req.headers.accept || 'text/html' },
            redirect: 'manual',
            signal: AbortSignal.timeout(timeoutMs),
          });
          const body = Buffer.from(await upstream.arrayBuffer());
          const headers = {
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            'Content-Type': upstream.headers.get('content-type') || 'text/plain; charset=utf-8',
          };
          const location = upstream.headers.get('location');
          if (location) {
            const redirect = new URL(location, backend);
            headers.Location = redirect.origin === backend.origin
              ? `${redirect.pathname}${redirect.search}${redirect.hash}` : redirect.href;
          }
          res.writeHead(upstream.status, headers);
          res.end(body);
        } catch {
          // Nunca registrar la URL: contiene el token de activación.
          console.error('[ActivationProxy] No se pudo contactar al servicio de activacion.');
          reply(res, 502, 'No se pudo validar la cuenta. Intenta nuevamente en unos minutos.');
        }
        return;
      }

      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return reply(res, 405, 'Metodo no permitido.');
      }
      const decoded = decodeURIComponent(pathname).replace(/^\/+/, '');
      // robots.txt, sitemap.xml y favicon salen de lo parametrizado; si no hay dato, del archivo publicado.
      const dinamico = seo ? await seo.archivo(decoded) : null;
      if (dinamico) return enviar(req, res, dinamico);
      let asset = path.resolve(root, decoded || 'index.html');
      if (asset !== root && !asset.startsWith(`${root}${path.sep}`)) return reply(res, 403, 'Forbidden');
      try {
        if (!(await stat(asset)).isFile()) {
          if (decoded.startsWith('assets/')) return reply(res, 404, 'Archivo no encontrado.');
          asset = path.join(root, 'index.html');
        }
      } catch {
        if (decoded.startsWith('assets/')) return reply(res, 404, 'Archivo no encontrado.');
        asset = path.join(root, 'index.html');
      }
      if (seo && asset === path.join(root, 'index.html')) {
        const html = await seo.html(await readFile(asset, 'utf8'), pathname);
        return enviar(req, res, { tipo: contentTypes['.html'], cuerpo: Buffer.from(html) });
      }
      const info = await stat(asset);
      const compressible = info.size >= 1024 && compressibleExtensions.has(path.extname(asset).toLowerCase());
      const encoding = selectEncoding(req.headers['accept-encoding'], compressible);
      if (compressible) res.setHeader('Vary', 'Accept-Encoding');
      if (!encoding) return reply(res, 406, 'Codificacion de respuesta no aceptable.');
      const cacheHeaders = staticCacheHeaders(root, asset, info);
      if (isNotModified(req, cacheHeaders)) {
        res.writeHead(304, cacheHeaders);
        return res.end();
      }
      const headers = {
        ...cacheHeaders,
        'Content-Type': contentTypes[path.extname(asset).toLowerCase()] || 'application/octet-stream',
      };
      if (encoding === 'identity') headers['Content-Length'] = info.size;
      else headers['Content-Encoding'] = encoding;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      const stream = createReadStream(asset);
      const streams = [stream];
      if (encoding === 'br') streams.push(createBrotliCompress({
        params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
      }));
      else if (encoding === 'gzip') streams.push(createGzip());
      pipeline(...streams, res, (error) => { if (error) res.destroy(); });
    } catch {
      if (!res.headersSent) reply(res, 500, 'Error interno del servidor.');
      else res.destroy();
    }
  });
  server.on('upgrade', forwardUpgrade);
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  createFrontendServer().listen(port, '0.0.0.0', () => {
    console.log(`Frontend disponible en el puerto ${port}`);
  });
}
