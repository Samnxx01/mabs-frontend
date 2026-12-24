import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearGobernanzaLoader } from './helpers/gobernanzaLoader.mjs';

const routes = JSON.parse(readFileSync('../server-mabs/src/config/swagger/route-inventory.json', 'utf8')).routes;
const cases = [
  ['fetchGobernanzaModulosCatalogo', []],
  ['fetchGobernanzaModuloOperativo', [{ section: 'tenant', menuPath: '/admin/gobernanza/tenant' }]],
  ['fetchGobernanzaParametrizacionUi', []],
  ['fetchGobernanzaModuloConfigs', ['tenant']],
  ['fetchGobernanzaModuloTiposSections', []],
  ['fetchGobernanzaModuloTipos', ['tenant']],
  ['upsertGobernanzaModuloTipo', [{ section: 'tenant', nombre: 'Tipo' }]],
  ['upsertGobernanzaModulo', [{ slug: 'tenant' }]],
  ['fetchGobernanzaModuloFiltrosOpciones', ['sa']],
  ['fetchGobernanzaModuloRutasOpciones', ['tenant']],
  ['fetchGobernanzaModuloFormularioDetalle', ['ruta']],
  ['sembrarGobernanzaModulosCatalogo', []],
  ['sincronizarGobernanzaApiConsumo', []],
  ['desactivarGobernanzaModulo', ['tenant']],
  ['fetchGobernanzaBotonesCatalogo', []],
  ['guardarGobernanzaBotonesCatalogo', [{ rutaId: 'ruta', botonesCatalogo: [] }]],
];
function fixture(response) {
  const calls = [];
  const load = crearGobernanzaLoader({
    '@/app/services/api': { apiFetch: async (path, payload) => { calls.push({ path, ...payload }); return response; } },
    '@/app/services/routesService': {},
    '@/app/services/sesion/cachesSesion': { registrarCacheSesion() {} },
    './gobernanzaModuloTipoDefaults': { canonicalGobernanzaTipoSection: (section) => section },
    './gobernanzaApiCache': {
      fetchGobernanzaCached: (_key, fetcher) => fetcher(),
      gobernanzaApiCacheKey: JSON.stringify, invalidateGobernanzaApiCache() {},
    },
  });
  return { calls, service: load('gobernanzaModuloService') };
}
for (const [name, args] of cases) {
  test(`configuración: ${name} usa una API registrada`, async () => {
    const f = fixture({ ok: true, data: {}, acciones: [], configs: [], modulos: [], sections: [], botones: [], parametrizacionUi: {} });
    await f.service[name](...args);
    assert.equal(f.calls.length, 1);
    const call = f.calls[0];
    assert.ok(routes.some((route) => route.path === call.path.split('?')[0] && route.method.toUpperCase() === call.method), `${call.method} ${call.path}`);
  });
  test(`configuración: ${name} propaga el rechazo de la API`, async () => {
    const f = fixture({ ok: false, msg: 'Operación no autorizada' });
    await assert.rejects(() => f.service[name](...args), /Operación no autorizada/);
  });
}
