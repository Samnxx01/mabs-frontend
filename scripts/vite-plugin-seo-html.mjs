/**
 * Plugin de Vite (solo build): escribe en el index.html final las etiquetas SEO que el admin guarda en
 * Dashboard Admin → SEO y buscadores (título, descripción, verificación de Google/Bing, indexación),
 * para que buscadores y redes sociales las vean sin ejecutar JavaScript.
 *
 * Si el backend no responde, el HTML queda como está. En el despliegue, azure-static-server vuelve a
 * escribirlas en cada petición con el valor vigente, así que no hace falta volver a desplegar.
 */
import { aplicarSeo } from './seo-html.mjs';

const pedirJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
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
          const salida = aplicarSeo(html, { seo: seoRes?.seo, perfil: perfilRes?.perfil });
          console.log('[seo-html] Etiquetas SEO escritas en index.html');
          return salida;
        } catch (e) {
          console.warn(`[seo-html] No se pudo leer la configuración SEO (${e.message}). El HTML queda sin cambios.`);
          return html;
        }
      },
    },
  };
}
