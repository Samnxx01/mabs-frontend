/**
 * SEO en tiempo de ejecución para el servidor del frontend: lee del backend la configuración SEO,
 * el perfil corporativo y el logo público, y con ellos responde index.html, robots.txt, sitemap.xml
 * y el favicon. Lo que el administrador guarde se refleja sin volver a compilar ni desplegar.
 */
import { aplicarSeo } from './seo-html.mjs';

const FAVICON = 'assets/favicon.png';
const TIPOS_IMAGEN = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/x-icon', 'image/svg+xml']);

/**
 * @param {object} opciones
 * @param {URL} opciones.backend Origen del backend (BACKEND_ORIGIN).
 * @param {number} [opciones.ttlMs] Tiempo que se reutiliza una respuesta correcta.
 * @param {number} [opciones.timeoutMs] Espera máxima: la página no se demora por el SEO.
 */
export function createSeoRuntime({ backend, ttlMs = 60_000, timeoutMs = 3000 }) {
  const cache = new Map();

  // Caché con una sola petición en vuelo; si el backend falla se conserva el último valor bueno.
  const leer = (ruta, interpretar) => {
    const actual = cache.get(ruta) || {};
    if (actual.promesa) return actual.promesa;
    if (actual.vence > Date.now()) return Promise.resolve(actual.valor);
    const promesa = (async () => {
      try {
        const res = await fetch(new URL(ruta, backend), {
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
        });
        const valor = await interpretar(res);
        cache.set(ruta, { valor, vence: Date.now() + ttlMs });
        return valor;
      } catch {
        // Reintento pronto, sin castigar cada visita con la espera completa.
        cache.set(ruta, { valor: actual.valor, vence: Date.now() + Math.min(ttlMs, 10_000) });
        return actual.valor;
      }
    })();
    cache.set(ruta, { ...actual, promesa });
    return promesa;
  };

  const json = async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  const leerSeo = () => leer('/api/seo/configuracion/publico', async (res) => (await json(res)).seo || null);
  const leerPerfil = () => leer('/api/configuracion/listar/coporativo/perfil/publico',
    async (res) => (await json(res)).perfil || null);
  const leerLogo = () => leer('/api/config/parametrizacion/listar/logos/coporativo', async (res) => {
    const logo = (await json(res)).logo;
    const dataUrl = logo?.dataUrl?.match(/^data:([^;,]+);base64,(.+)$/s);
    const tipo = dataUrl?.[1] || logo?.mimetype;
    const base64 = dataUrl?.[2] || logo?.base64;
    return base64 && TIPOS_IMAGEN.has(tipo) ? { tipo, cuerpo: Buffer.from(base64, 'base64') } : null;
  });

  // 404 es una respuesta válida (sitio no indexable); no se debe tapar con el archivo del build.
  const leerArchivo = (nombre, tipo, valida) => leer(`/api/seo/archivo/${nombre}`, async (res) => {
    if (res.status === 404) return { status: 404, tipo: 'text/plain; charset=utf-8', cuerpo: Buffer.from('No disponible') };
    const texto = await res.text();
    if (!res.ok || !valida(texto)) throw new Error(`HTTP ${res.status}`);
    return { status: 200, tipo, cuerpo: Buffer.from(texto) };
  });

  return {
    /** index.html con el SEO vigente para la ruta pedida. */
    async html(plantilla, ruta) {
      if (!plantilla.includes('</head>')) return plantilla;
      const [seo, perfil, logo] = await Promise.all([leerSeo(), leerPerfil(), leerLogo()]);
      const sitio = String(seo?.siteUrl || '').replace(/\/+$/, '');
      return aplicarSeo(plantilla, { seo, perfil, ruta, imagen: logo && sitio ? `${sitio}/${FAVICON}` : '' });
    },

    /**
     * Respuesta dinámica para robots.txt, sitemap.xml y el favicon.
     * @returns {Promise<{status:number,tipo:string,cuerpo:Buffer}|null>} null = servir el archivo estático.
     */
    async archivo(nombre) {
      if (nombre === 'robots.txt') {
        return await leerArchivo('robots', 'text/plain; charset=utf-8', (t) => /^User-agent:/m.test(t)) || null;
      }
      if (nombre === 'sitemap.xml') {
        return await leerArchivo('sitemap', 'application/xml; charset=utf-8', (t) => t.includes('<urlset')) || null;
      }
      if (nombre === FAVICON) {
        const logo = await leerLogo();
        return logo ? { status: 200, ...logo } : null;
      }
      return null;
    },
  };
}
