import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
function montar(leer) {
  return montarHookPuro(new URL('../src/app/hooks/gobernanza/useGobernanzaModulosCatalogo.ts', import.meta.url), 'useGobernanzaModulosCatalogo', {}, {
    'lucide-react': { Building2: () => null },
    '@/app/services/gobernanza/support/gobernanzaModuloService': { fetchGobernanzaModulosCatalogo: leer },
    '@/app/config/gobernanza/support/gobernanzaModulosCatalog': { getGobernanzaModuloCatalogoLocal: () => null, gobernanzaModulosParaGridConfig: () => [{ slug: 'local' }] },
  });
}
test('actualizar catalogo descarta la respuesta anterior y su finally no termina otra carga', async () => {
  const a = diferida(), b = diferida(); let calls = 0;
  const h = montar(() => ++calls === 1 ? a.promise : b.promise);
  h.render(); const refresh = h.render().refresh();
  a.resolve({ modulos: [{ slug: 'viejo' }] }); await h.asentar();
  assert.equal(h.render().loading, true); assert.equal(h.render().grid[0].slug, 'local');
  b.resolve({ modulos: [{ slug: 'nuevo', id: 'id', orden: 1 }] }); await refresh; await h.asentar();
  assert.equal(h.render().grid[0].slug, 'nuevo'); assert.equal(h.render().modulosDesdeApi, true); assert.equal(h.render().loading, false);
});
test('fallos viejos o tras desmontar no sustituyen un catalogo reciente ni disparan nuevas consultas', async () => {
  const a = diferida(); let calls = 0;
  const h = montar(() => ++calls === 1 ? a.promise : Promise.resolve({ modulos: [{ slug: 'actual' }] }));
  h.render(); await h.render().refresh(); await h.asentar(); a.reject(new Error('viejo')); await h.asentar();
  assert.equal(h.render().grid[0].slug, 'actual'); assert.equal(h.render().error, null);
  const refresh = h.render().refresh; h.desmontar(); await refresh(); assert.equal(calls, 2);
});
