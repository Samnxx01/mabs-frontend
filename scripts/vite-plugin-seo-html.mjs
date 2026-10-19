/**
 * Plugin de Vite (solo build): escribe en el index.html final las etiquetas SEO que el admin guarda en
 * Dashboard Admin → SEO y buscadores (título, descripción, verificación de Google/Bing, indexación),
 * para que buscadores y redes sociales las vean sin ejecutar JavaScript.
 *
 * Si el backend no responde, el HTML queda como está (CorporateFavicon las completa en el navegador).
 * Para aplicar cambios del formulario al HTML estático hay que volver a desplegar el frontend.
 */

const escapar = (valor) => String(valor ?? '')
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const pedirJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

/** Reemplaza el content de una etiqueta <meta ATRIBUTO ... content="..."/> existente en el HTML. */
const fijarMeta = (html, atributo, valor) => {
  const patron = new RegExp(`(<meta\\s+${atributo}\\s+content=")[^"]*(")`);
  return patron.test(html) ? html.replace(patron, (_m, a, b) => `${a}${escapar(valor)}${b}`) : html;
};

export default function seoHtmlPlugin(apiUrl) {
  const api = String(apiUrl || '').replace(/\/+$/, '');

  return {
    name: 'mabs-seo-html',
    apply: 'build',
    async buildStart() {
      if (!api) return;
      try {
        // Se publica como archivo: los buscadores necesitan una URL estable, sin sesion ni data URI.
        const respuesta = await pedirJson(
          `${api}/config/parametrizacion/listar/logos/coporativo`,
        );
        const logo = respuesta?.logo;
        const base64 = logo?.base64
          || logo?.dataUrl?.match(/^data:image\/png;base64,(.+)$/s)?.[1];
        if (respuesta?.ok !== true || logo?.mimetype !== 'image/png' || !base64) {
          throw new Error('El logo publico no contiene un PNG');
        }
        const imagen = Buffer.from(base64, 'base64');
        if (imagen.length < 24 || imagen.length > 10 * 1024 * 1024
          || imagen.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
          || imagen.readUInt32BE(16) !== imagen.readUInt32BE(20)
          || imagen.readUInt32BE(16) < 48) {
          throw new Error('El favicon debe ser un PNG cuadrado de al menos 48 px');
        }
        this.emitFile({ type: 'asset', fileName: 'assets/favicon.png', source: imagen });
      } catch (error) {
        console.warn(`[seo-html] Se conserva el favicon incluido en public: ${error.message}`);
      }
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        if (!api) {
          console.warn('[seo-html] VITE_API_URL no definida: el HTML se deja sin etiquetas SEO estáticas.');
          return html;
        }
        try {
          const [seoRes, perfilRes] = await Promise.all([
            pedirJson(`${api}/seo/configuracion/publico`),
            pedirJson(`${api}/configuracion/listar/coporativo/perfil/publico`).catch(() => null),
          ]);
          const seo = seoRes?.seo || {};
          const perfil = perfilRes?.perfil || {};
          const nombre = String(perfil.razon_social || '').trim();
          const titulo = String(seo.title || '').trim() || nombre;
          const descripcion = String(seo.description || '').trim() || String(perfil.descripcion || '').trim();

          let salida = html;
          if (titulo) salida = salida.replace(/<title>[^<]*<\/title>/, `<title>${escapar(titulo)}</title>`);
          if (descripcion) {
            salida = fijarMeta(salida, 'name="description"', descripcion);
            salida = fijarMeta(salida, 'property="og:description"', descripcion);
            salida = fijarMeta(salida, 'name="twitter:description"', descripcion);
          }
          if (titulo) {
            salida = fijarMeta(salida, 'property="og:title"', titulo);
            salida = fijarMeta(salida, 'name="twitter:title"', titulo);
          }
          if (nombre) {
            salida = fijarMeta(salida, 'name="application-name"', nombre);
            salida = fijarMeta(salida, 'property="og:site_name"', nombre);
          }
          if (seo.googleVerification) salida = fijarMeta(salida, 'name="google-site-verification"', seo.googleVerification);
          if (seo.bingVerification) salida = fijarMeta(salida, 'name="msvalidate.01"', seo.bingVerification);
          if (seo.indexable === false) salida = fijarMeta(salida, 'name="robots"', 'noindex, nofollow');

          console.log(`[seo-html] Etiquetas SEO escritas en index.html (título: "${titulo}")`);
          return salida;
        } catch (e) {
          console.warn(`[seo-html] No se pudo leer la configuración SEO (${e.message}). El HTML queda sin cambios.`);
          return html;
        }
      },
    },
  };
}
