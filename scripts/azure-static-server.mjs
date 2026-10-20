import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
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

  const reply = (res, status, message) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ msg: message }));
  };

  return createServer(async (req, res) => {
    try {
      // No se aceptan URLs absolutas del cliente como destino del proxy.
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        if (!/^\/api\/verificar\/[^/]+$/.test(pathname)) {
          return reply(res, 404, 'Ruta API no disponible en este servidor.');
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
      let asset = path.resolve(root, decoded || 'index.html');
      if (asset !== root && !asset.startsWith(`${root}${path.sep}`)) return reply(res, 403, 'Forbidden');
      try {
        if (!(await stat(asset)).isFile()) asset = path.join(root, 'index.html');
      } catch {
        asset = path.join(root, 'index.html');
      }
      const info = await stat(asset);
      res.writeHead(200, {
        'Content-Length': info.size,
        'Content-Type': contentTypes[path.extname(asset).toLowerCase()] || 'application/octet-stream',
      });
      if (req.method === 'HEAD') return res.end();
      const stream = createReadStream(asset);
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch {
      if (!res.headersSent) reply(res, 500, 'Error interno del servidor.');
      else res.destroy();
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  createFrontendServer().listen(port, '0.0.0.0', () => {
    console.log(`Frontend disponible en el puerto ${port}`);
  });
}
