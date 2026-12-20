import test from 'node:test';
import assert from 'node:assert/strict';
import { crearGobernanzaLoader } from './helpers/gobernanzaLoader.mjs';

const catalog = crearGobernanzaLoader()('parametrosGobernanzaEndpoints').ENDPOINTS;
const ID = '0123456789abcdef01234567';
const UPDATE_IDS = new Set(['perm-admin-tenant-global-actualizar-sa', 'perm-admin-tenant-global-actualizar-tg']);

function fixture(endpoint, overrides = {}, api = async () => ({ ok: true })) {
  const calls = [], errors = [], states = { running: {}, result: {}, resultData: {} };
  const fieldValues = Object.fromEntries(endpoint.fields.map((field) => [field.name,
    field.required ? field.type === 'json' ? '{}' : ID : '',
  ]));
  Object.assign(fieldValues, { herenciaAsociada: ID, tenantGlobal: ID, tenantGlobalScope: ID,
    'x-regla-id': ID, tenantSuperAdmin: ID });
  Object.assign(fieldValues, overrides);
  const noop = () => {};
  const entity = (value) => String(value || '');
  const loader = crearGobernanzaLoader({
    react: {},
    'react-toastify': { toast: { success: noop, warning: noop } },
    '@/app/services/api': { apiFetch: async (path, payload) => { calls.push({ path, payload }); return api(); } },
    '@/app/services/tenantUsuariosService': { getJerarquiaUsuarios: async () => ({}) },
    '@/app/services/sesionService': { getAuthToken: () => '' },
    './gobernanzaEntityId': { gobernanzaEntityId: entity, gobernanzaEntityIdForPath: encodeURIComponent },
    './diosReglaAlcanceHelpers': { buildDiosReglaAlcancesPayload: (ids) => ids.map((tenantSuperAdmin) => ({ tenantSuperAdmin })) },
    './diosReglaAyudaHelpers': { resolverSecurityPlatformDesdeTenantSa: () => 'DIOS' },
    './parametrosGobernanzaPureHelpers': {
      collectFormularioLikeNodes: () => [], getModuloNodes: () => [],
      esNvl12ParametrosResueltosDesdeJwt: () => false,
      idsPermisoRefsCoinciden: (a, b) => a === b,
      isTenantSuperAdminScopeOption: () => false,
      normalizeGobernanzaRequestPayloadIds: (value) => value,
      normalizePermisoRefId: entity, parseGobernanzaBooleanField: (value) => value === 'true',
      parseMaybeJson: (value) => /^[\[{]/.test(value.trim()) ? JSON.parse(value) : value.trim(), toMongoIdQueryParam: entity,
      resolverNvlGeneracionMeta: () => ({ esLibre: true, esTenantGlobal: false, esTenantCorporativo: false }),
    },
    './gobernanzaTransaccionToast': { toastErrorConTransaccion: (error) => errors.push(error.message), toastTransaccionDesdePayload: noop },
  });
  const set = (name) => (update) => { states[name] = update(states[name]); };
  const deps = {
    diosReglaAccionesSeleccion: { [endpoint.id]: [ID] }, diosReglaRecursosSeleccion: { [endpoint.id]: [ID] },
    dominioPorSaMap: {}, reglas: [], ruleCatalog: {}, running: {}, suiteSelByEndpoint: {},
    tenantGlobalActor: { tenantSuperAdminId: ID }, tenantGlobalSelects: { nvlGeneracionTenant: [] },
    tenantSuperAdminsJerarquiaCounters: [], usuariosDestinoSel: {}, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: UPDATE_IDS,
    herenciaAsociadaOptionsByEndpoint: {}, rutasJerarquia: [], saJerarquiaConCorporativo: false, vistasDesactivarSeleccion: {},
    setResult: set('result'), setResultData: set('resultData'), setRunning: set('running'),
    setFieldValue: noop, setReglasPoliticasRuntimeSel: noop, setVistasDesactivarSeleccion: noop,
    actorEsTenantGlobalScope: () => false, actorEsTenantSuperAdmin: () => true,
    actualizarReglasGlobalesSoloLectura: () => false, appendPoliticasRuntimeIdsToBody: noop,
    aplicarSecurityPlatformDesdeSaDiosRegla: noop, buildDiosReglaSaMetasMap: () => ({}),
    findReglaTechoJerarquiaSa: () => null, getBulkAllMode: () => false,
    getCatalogSelection: () => ({ vistas: [ID], acciones: [ID] }), getDiosReglaTenantsSel: () => [ID],
    getDiosReglaUsuariosPorTenantSel: () => ({}), getFieldValue: (_id, field) => fieldValues[field] || '',
    getPermisos: () => [{ vistaId: ID, accionId: [ID] }],
    getPermisosCatalog: () => ({ vistasCatalogo: [{ id: ID }], accionesCatalogo: [{ id: ID }] }),
    hydrateData: async () => {}, recortarSeleccionAlTechoRegla: (_id, vistas, acciones) => ({ vistas, acciones }),
    reglaSinTenantGlobalMaterializado: () => false, resolveReglaTechoPermUsuario: () => null,
    resolveSaParaReglasGlobalesEndpoint: () => ID, resolveDominioTenatPorSa: () => ID,
    resolveTenantGlobalIdFromRule: () => ID, resolveTenantGlobalParaReglasEndpoint: () => ID,
    validarAlcanceDiosRegla: noop,
  };
  return { calls, errors, states, deps, run: (opts) => loader('runEndpointLogic').runEndpointLogic(endpoint, deps, opts) };
}

for (const endpoint of catalog) {
  test(`${endpoint.section}: ${endpoint.id} envía su método y API con parámetros resueltos`, async () => {
    const f = fixture(endpoint);
    await f.run();
    assert.deepEqual(f.errors, []);
    assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0].payload.method, endpoint.method);
    const path = endpoint.path.replace(/:([\w]+)/g, ID);
    assert.equal(f.calls[0].path.split('?')[0], path.split('?')[0]);
    assert.equal(f.states.running[endpoint.id], false);
    assert.equal(f.states.resultData[endpoint.id].ok, true);
    if (['POST', 'PUT', 'PATCH'].includes(endpoint.method)) assert.ok(f.calls[0].payload.body);
    else assert.equal(f.calls[0].payload.body, undefined);
  });
}

test('validación: no envía una escritura con campos obligatorios incompletos', async () => {
  const ep = catalog.find((ep) => ep.id === 'corp-crear-tenant');
  assert.ok(ep);
  const required = ep.fields.find((field) => field.required);
  const f = fixture(ep, { [required.name]: '' });
  await f.run();
  assert.equal(f.calls.length, 0);
  assert.equal(f.errors.length, 1);
  assert.equal(f.states.running[ep.id], false);
});

test('error de API: libera el botón y limpia el resultado anterior', async () => {
  const ep = catalog.find((ep) => ep.section === 'corporativo' && ep.method === 'GET');
  const f = fixture(ep, {}, async () => { throw new Error('Sin permiso'); });
  await f.run();
  assert.deepEqual(f.errors, ['Sin permiso']);
  assert.equal(f.states.running[ep.id], false);
  assert.equal(f.states.resultData[ep.id], null);
});

test('no ejecuta rutas de pantalla ni parámetros sin resolver', async () => {
  for (const path of ['/admin/gobernanza', '/api/tenant/:pendiente']) {
    const ep = { id: 'incompleto', path, method: 'POST', fields: [] };
    const f = fixture(ep);
    await f.run();
    assert.equal(f.calls.length, 0);
    assert.equal(f.errors.length, 1);
  }
});

test('permisos: desactivar o eliminar vistas seleccionadas usa PATCH y conserva las vistas elegidas', async () => {
  for (const id of ['perm-admin-tenant-global-desactivar', 'perm-admin-tenant-global-eliminar']) {
    const ep = catalog.find((ep) => ep.id === id);
    const f = fixture(ep);
    f.deps.vistasDesactivarSeleccion = { [id]: [ID, 'abcdef0123456789abcdef01'] };
    await f.run();
    assert.deepEqual(f.errors, []);
    assert.equal(f.calls[0].payload.method, 'PATCH');
    assert.equal(f.calls[0].path, `/api/config/permisos/creacion/admin/tenant/global/${ID}/vista`);
    assert.equal(f.calls[0].payload.body.vistaIds.length, 2);
  }
});

test('permisos: listar mantiene la query configurada y agrega el filtro del formulario', async () => {
  const ep = catalog.find((ep) => ep.id === 'perm-admin-tenant-global-listar');
  const f = fixture(ep);
  await f.run();
  const url = new URL(f.calls[0].path, 'https://test.local');
  assert.equal(url.searchParams.get('incluirSuperAdmin'), 'false');
  assert.equal(url.searchParams.get('tenantGlobal'), ID);
  assert.equal(f.calls[0].payload.body, undefined);
});

test('reglas: una regla de usuario nueva usa el POST de creación con su alcance', async () => {
  const ep = catalog.find((ep) => ep.id === 'tenant-actualizar-global-reglas');
  const f = fixture(ep);
  f.deps.getDiosReglaUsuariosPorTenantSel = () => ({ [ID]: [ID] });
  await f.run();
  assert.deepEqual(f.errors, []);
  assert.equal(f.calls[0].path, '/api/config/tenant/tipo/crear/dios/reglas/jerarquia/roles');
  assert.equal(f.calls[0].payload.method, 'POST');
  assert.equal(f.calls[0].payload.headers['x-regla-id'], undefined);
  assert.equal(f.calls[0].payload.body.alcances[0].usuariosIds[0], ID);
});

test('reglas: el modo de solo lectura bloquea escrituras', async () => {
  const ep = catalog.find((ep) => ep.id === 'tenant-actualizar-global-reglas');
  const f = fixture(ep);
  f.deps.actualizarReglasGlobalesSoloLectura = () => true;
  await f.run();
  assert.equal(f.calls.length, 0);
  assert.equal(f.errors.length, 1);
});

test('dominios de la regla: la selección múltiple viaja como lista en apisDominiosIds', async () => {
  const ep = catalog.find((item) => item.id === 'tenant-crear-global-reglas');
  const f = fixture(ep, { apisDominiosIds: 'pid2_a, pid2_b,pid2_a' });
  await f.run();
  assert.deepEqual(Array.from(f.calls[0].payload.body.apisDominiosIds), ['pid2_a', 'pid2_b']);
});

test('dominios de la regla: sin selección no se envía el campo y el backend conserva los actuales', async () => {
  const ep = catalog.find((item) => item.id === 'tenant-actualizar-global-reglas');
  const f = fixture(ep, { apisDominiosIds: '' });
  await f.run();
  assert.equal('apisDominiosIds' in f.calls[0].payload.body, false);
});
