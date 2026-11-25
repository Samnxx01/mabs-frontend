// Hook de paginación de ajustes (React simulado, sin red): conserva la página al refrescar, vuelve a la 1 al cambiar el filtro
// y retrocede si la página quedó vacía.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function cargarHook() {
  const dobles = {
    name: 'dobles',
    setup(b) {
      b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'd' }));
      b.onResolve({ filter: /services\/inventarioService$/ }, () => ({ path: 'svc', namespace: 'd' }));
      b.onLoad({ filter: /.*/, namespace: 'd' }, (a) => ({
        loader: 'js',
        contents: a.path === 'react'
          ? 'export const useState = (v) => [v, () => {}]; export const useRef = (v) => ({ current: v }); export const useCallback = (f) => f;'
          : 'export default { listarAjustesPaginado: (p) => globalThis.__ajustes(p) };',
      }));
    },
  };
  const salida = await build({
    entryPoints: [path.join(process.cwd(), 'src/app/hooks/inventario/useAjustesPaginados.ts')],
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: [dobles],
  });
  const archivo = path.join(mkdtempSync(path.join(tmpdir(), 'mabs-pag-')), 'h.mjs');
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  return (await import(pathToFileURL(archivo).href)).useAjustesPaginados;
}

test('conserva la pagina al refrescar, reinicia al cambiar filtro y retrocede si quedo vacia', async () => {
  const useAjustesPaginados = await cargarHook();
  const pedidas = [];
  let total = 60;
  globalThis.__ajustes = async ({ estado, page, limit }) => {
    pedidas.push([estado, page, limit]);
    const filas = Math.max(0, Math.min(limit, total - (page - 1) * limit));
    return { data: Array.from({ length: filas }, (_, i) => i), total, pendientes: 1 };
  };
  const hook = useAjustesPaginados();
  await hook.cargar('');
  await hook.cargar('', 3);
  await hook.cargar(''); // refresco por socket: misma pagina
  assert.deepEqual(pedidas.at(-1), ['', 3, 25]);
  await hook.cargar('APROBADO'); // cambio de filtro: pagina 1
  assert.deepEqual(pedidas.at(-1), ['APROBADO', 1, 25]);
  await hook.cargar('APROBADO', 3);
  total = 30;
  const filas = await hook.cargar('APROBADO'); // la pagina 3 ya no existe
  assert.deepEqual(pedidas.at(-1), ['APROBADO', 2, 25]);
  assert.equal(filas.length, 5);
});
