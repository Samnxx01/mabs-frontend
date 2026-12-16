import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar(diferido = false) {
  const calls = [], pendientes = [], errors = [];
  const noop = () => {};
  const state = { hydrateSessionRef: { current: { promise: null, finishedAt: 0 } }, HYDRATE_DEDUPE_MS: 0,
    hydrateBundlesLoadedRef: { current: new Set() }, hydrateDeferredRef: { current: null },
    jerarquiaUsuariosRef: { current: null }, inlineModuloMenu: { activeEndpoint: null }, endpointModal: null,
    preferredActionId: 'tenant-actualizar-global', initialEndpointId: '', mode: 'superAdmin', activeSection: 'tenant',
    isRulesMode: false, effectiveOperacionesHub: true,
  };
  const ctx = vm.createContext({
    toast: { error: message => errors.push(message) },
    fetchHydrateBundles: bundles => {
      calls.push([...bundles]);
      if (diferido) return new Promise(resolve => pendientes.push(resolve));
      return Promise.resolve(Object.fromEntries([...bundles].map(key => [key, key === 'acciones' && calls.length === 1
        ? { status: 'rejected', reason: Error('temporal') } : { status: 'fulfilled', value: { data: [] } }])));
    },
    ALL_HYDRATE_BUNDLES: new Set(['selectsLite', 'acciones']),
    resolveHydrateBundles: () => new Set(['selectsLite', 'acciones']),
    buildTenantGlobalSelectsFromApi: () => ({}), buildTenantGlobalSelectsEnriched: () => ({}),
    tenantGlobalOptionsFromJerarquiaUsuarios: () => [],
    pickArray: (value, keys) => keys.map(key => value?.[key]).find(Array.isArray) || [],
    gobernanzaEntityId: value => String(value || ''), safeAccionEtiqueta: String,
    getParametrizacionWidgetBrandingAccionesPublico: async () => ({ data: [] }),
    getSeguridadRutasListarRutasAdmin: async () => ({ data: [] }),
    window: { setTimeout: () => 1, clearTimeout() {} },
  });
  const code = ts.transpileModule(fs.readFileSync('src/app/hooks/gobernanza/crearCargaGobernanza.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(code + '\nglobalThis.crear = crearCargaGobernanza;', ctx);
  const api = ctx.crear(() => new Proxy(state, { get: (target, key) => key in target ? target[key] : noop }));
  return { ...api, state, calls, pendientes, errors };
}

test('los catalogos fallidos se reintentan y los completados no se vuelven a solicitar', async () => {
  const m = montar();
  const bundles = new Set(['selectsLite', 'acciones']);
  await m.hydrateData({ bundles });
  assert.equal(m.state.hydrateBundlesLoadedRef.current.has('selectsLite'), true);
  assert.equal(m.state.hydrateBundlesLoadedRef.current.has('acciones'), false);
  await m.hydrateData({ bundles });
  assert.deepEqual(m.calls, [['selectsLite', 'acciones'], ['acciones']]);
  assert.equal(m.state.hydrateBundlesLoadedRef.current.has('acciones'), true);
  assert.equal(m.state.hydrateSessionRef.current.resultados.selectsLite.status, 'fulfilled');
});

test('terminar una hidratacion anterior no elimina la promesa que sigue en curso', async () => {
  const m = montar(true), bundles = new Set(['acciones']);
  const primera = m.hydrateData({ bundles });
  const segunda = m.hydrateData({ force: true, bundles });
  const enCurso = m.state.hydrateSessionRef.current.promise;
  m.pendientes[0]({ acciones: { status: 'fulfilled', value: { data: [] } } });
  await primera;
  assert.equal(m.state.hydrateSessionRef.current.promise, enCurso);
  m.pendientes[1]({ acciones: { status: 'fulfilled', value: { data: [] } } });
  await segunda;
  assert.equal(m.state.hydrateSessionRef.current.promise, null);
});

test('una recarga parcial conserva los selects y una respuesta anterior no reemplaza la mas nueva', async () => {
  const m = montar(true);
  const initial = m.hydrateData({ bundles: new Set(['selectsLite']) });
  m.pendientes[0]({ selectsLite: { status: 'fulfilled', value: { data: { actor: { rol: 'SA' } } } } });
  await initial;
  const first = m.hydrateData({ force: true, bundles: new Set(['acciones']) });
  const last = m.hydrateData({ force: true, bundles: new Set(['acciones']) });
  m.pendientes[2]({ acciones: { status: 'fulfilled', value: { data: ['nueva'] } } }); await last;
  m.pendientes[1]({ acciones: { status: 'fulfilled', value: { data: ['anterior'] } } }); await first;
  assert.deepEqual(m.state.hydrateSessionRef.current.resultados.acciones.value.data, ['nueva']);
  assert.equal(m.state.hydrateSessionRef.current.resultados.selectsLite.value.data.actor.rol, 'SA');
  assert.equal(m.state.hydrateBundlesLoadedRef.current.has('selectsLite'), true);
});
