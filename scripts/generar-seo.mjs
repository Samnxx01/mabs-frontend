import { sanearDiagnosticoBuild } from './vite-logger-privado.mjs';
/**
 * Genera public/robots.txt y public/sitemap.xml antes del build, con la configuración SEO que el admin
 * guarda en el backend (Dashboard Admin → SEO y buscadores).
 *
 * El hosting (IIS en Azure) sirve estos archivos estáticos desde la raíz del dominio, que es lo que
 * Google exige. Si el backend no responde, el build NO falla: se conservan los archivos que ya existan.
 * Para aplicar cambios del formulario SEO a estos dos archivos hay que volver a desplegar el frontend.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSeoBuildApi } from './seo-build-config.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const api = resolveSeoBuildApi(process.env.SEO_MODE || 'production', raiz);

const ARCHIVOS = [
  { ruta: '/seo/archivo/robots', destino: 'public/robots.txt', valida: (t) => /^User-agent:/m.test(t) },
  { ruta: '/seo/archivo/sitemap', destino: 'public/sitemap.xml', valida: (t) => t.includes('<urlset') },
];

if (!api) {
  console.warn('[generar-seo] VITE_API_URL no definida: se omite la generación de robots.txt y sitemap.xml.');
  process.exit(0);
}

for (const { ruta, destino, valida } of ARCHIVOS) {
  try {
    const res = await fetch(`${api}${ruta}`, { signal: AbortSignal.timeout(20_000) });
    const texto = await res.text();
    if (!res.ok || !valida(texto)) throw new Error(`respuesta no válida (HTTP ${res.status})`);
    const archivo = resolve(raiz, destino);
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(archivo, texto, 'utf8');
    console.log(sanearDiagnosticoBuild(`[generar-seo] ${destino} generado desde ${api}${ruta}`));
  } catch (e) {
    console.warn(sanearDiagnosticoBuild(`[generar-seo] No se pudo generar ${destino}: ${e.message}. Se conserva el existente.`));
  }
}
