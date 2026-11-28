/**
 * Escritura de las etiquetas SEO en el index.html, compartida por el build (vite-plugin-seo-html)
 * y por el servidor del frontend (azure-static-server), para que ambos apliquen las mismas reglas.
 * No contiene ningún nombre, texto ni dominio fijo: todo llega de la API.
 */

export const escaparHtml = (valor) => String(valor ?? '')
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

/** Reemplaza el content de una etiqueta <meta ATRIBUTO content="..."/> existente en el HTML. */
const fijarMeta = (html, atributo, valor) => {
  const patron = new RegExp(`(<meta\\s+${atributo}\\s+content=")[^"]*(")`);
  return patron.test(html) ? html.replace(patron, (_m, a, b) => `${a}${escaparHtml(valor)}${b}`) : html;
};

const insertarEnHead = (html, etiqueta) => html.replace('</head>', () => `  ${etiqueta}\n</head>`);

/**
 * Devuelve el HTML con título, descripción, Open Graph, Twitter, verificación e indexación.
 *
 * @param {string} html index.html original.
 * @param {object} datos
 * @param {object} [datos.seo] Respuesta `seo` de /seo/configuracion/publico.
 * @param {object} [datos.perfil] Perfil corporativo público (respaldo de título y descripción).
 * @param {string|null} [datos.ruta] Ruta pedida; con ella se calculan canonical y noindex por página.
 * @param {string} [datos.imagen] URL de la imagen para redes sociales.
 * @returns {string} HTML resultante. Un dato vacío no reemplaza lo que ya tenga el HTML.
 */
export function aplicarSeo(html, { seo, perfil, ruta = null, imagen = '' } = {}) {
  const nombre = String(perfil?.razon_social || '').trim();
  const titulo = String(seo?.title || '').trim() || nombre;
  const descripcion = String(seo?.description || '').trim() || String(perfil?.descripcion || '').trim();
  let salida = html;

  if (titulo) {
    salida = salida.replace(/<title>[^<]*<\/title>/, () => `<title>${escaparHtml(titulo)}</title>`);
    salida = fijarMeta(salida, 'property="og:title"', titulo);
    salida = fijarMeta(salida, 'name="twitter:title"', titulo);
  }
  if (descripcion) {
    salida = fijarMeta(salida, 'name="description"', descripcion);
    salida = fijarMeta(salida, 'property="og:description"', descripcion);
    salida = fijarMeta(salida, 'name="twitter:description"', descripcion);
  }
  if (nombre) {
    salida = fijarMeta(salida, 'name="application-name"', nombre);
    salida = fijarMeta(salida, 'property="og:site_name"', nombre);
  }
  if (imagen) {
    salida = fijarMeta(salida, 'property="og:image"', imagen);
    salida = fijarMeta(salida, 'name="twitter:image"', imagen);
  }
  if (!seo) return salida;

  salida = fijarMeta(salida, 'name="google-site-verification"', seo.googleVerification || '');
  salida = fijarMeta(salida, 'name="msvalidate.01"', seo.bingVerification || '');

  const privada = seo.indexable === false
    || (ruta !== null && (seo.noindexPaths || []).some((p) => ruta.startsWith(p)));
  salida = fijarMeta(salida, 'name="robots"', privada ? 'noindex, nofollow' : 'index, follow');

  const sitio = String(seo.siteUrl || '').replace(/\/+$/, '');
  if (ruta === null || !sitio) return salida;

  const canonica = `${sitio}${ruta === '/' ? '' : ruta}`;
  salida = fijarMeta(salida, 'property="og:url"', canonica);
  salida = insertarEnHead(salida, `<link rel="canonical" href="${escaparHtml(canonica)}" />`);
  if (!nombre) return salida;

  // Mismo id que usa CorporateFavicon: en el navegador lo actualiza en vez de duplicarlo.
  const datosEstructurados = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: nombre,
    url: sitio,
    ...(descripcion ? { description: descripcion } : {}),
    ...(perfil?.movil_corporativo ? { telephone: String(perfil.movil_corporativo) } : {}),
    ...(imagen ? { logo: imagen } : {}),
  }).replace(/</g, '\\u003c');
  return insertarEnHead(salida, `<script type="application/ld+json" id="corporate-structured-data">${datosEstructurados}</script>`);
}
