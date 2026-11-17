import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearGobernanzaLoader } from './helpers/gobernanzaLoader.mjs';
import { GOBERNANZA_COMPONENT_ENDPOINT_MAP } from '../../server-mabs/src/shared/constants/gobernanzaModuloComponentEndpoints.js';

const load = crearGobernanzaLoader({
  './gobernanzaEntityId': { normalizarGobernanzaRefId: (value) => String(value || '') },
  './permisos-forms/gobernanzaPermisosFormRegistry': {
    endpointIdDesdeComponente: (name) => GOBERNANZA_COMPONENT_ENDPOINT_MAP[name] || '',
  },
});
const { ENDPOINTS } = load('parametrosGobernanzaEndpoints');
const mappers = load('gobernanzaModuloMenuMappers');
const normalizar = load('gobernanzaActionIds').normalizarGobernanzaMenuAccion;
const { resolverSeleccionAccionGobernanza } = load('gobernanzaSeleccionAccion');
const routes = JSON.parse(readFileSync('../server-mabs/src/config/swagger/route-inventory.json', 'utf8')).routes;
const pathKey = (path) => path.split('?')[0].replace(/:[\w]+|\{[^}]+\}/g, ':param').toLowerCase();

test('todas las acciones de Gobernanza tienen método y ruta registrados en backend', () => {
  assert.equal(new Set(ENDPOINTS.map((ep) => ep.id)).size, ENDPOINTS.length);
  const missing = ENDPOINTS.filter((ep) => !routes.some((route) =>
    route.method.toUpperCase() === ep.method && pathKey(route.path) === pathKey(ep.path)));
  assert.equal(missing.length, 0, Array.from(missing, (ep) => `${ep.id}: ${ep.method} ${ep.path}`).join('\n'));
});

for (const section of ['tenant', 'permisos', 'reglas', 'corporativo']) {
  test(`${section}: cada acción resuelve su formulario, campos, método y API`, () => {
    const endpoints = ENDPOINTS.filter((ep) => ep.section === section);
    // Las reglas están agrupadas históricamente en la sección tenant.
    const selected = section === 'reglas' ? ENDPOINTS.filter((ep) => ep.id.includes('reglas')) : endpoints;
    assert.ok(selected.length > 0);
    for (const ep of selected) {
      const accion = normalizar({ id: `config:${ep.id}`, endpointId: ep.id, configSlug: 'config',
        tipo: 'endpoint', method: ep.method, path: ep.path, menuPath: `/admin/gobernanza/${section}` });
      const form = mappers.endpointSpecParaFormulario(accion, ep.section);
      assert.equal(form.id, ep.id, ep.id);
      assert.equal(form.method, ep.method, ep.id);
      assert.equal(form.path, ep.path, ep.id);
      assert.equal(form.fields.length, ep.fields.length, ep.id);
      for (const param of ep.path.matchAll(/:([\w]+)/g)) {
        const aliasHerencia = param[1] === 'id' && ep.id.startsWith('perm-admin-tenant-global-actualizar-');
        assert.ok(ep.fields.some((field) => field.name === (aliasHerencia ? 'herenciaAsociada' : param[1]) && field.pathParam && field.required), ep.id);
      }
    }
  });
}

test('el menú fallback conserva todas las acciones de una misma configuración', () => {
  const endpoints = ENDPOINTS.filter((ep) => ep.section === 'corporativo').slice(0, 3);
  const acciones = mappers.buildAccionesFromConfigsClient([{
    slug: 'corporativo', section: 'corporativo', menuPath: '/admin/gobernanza/corporativo',
    filtrosVista: { usuarioIds: ['usuario'] }, accionesCatalog: endpoints,
  }]);
  assert.equal(acciones.length, endpoints.length);
  assert.equal(new Set(acciones.map((a) => a.id)).size, endpoints.length);
});

test('los componentes específicos comparten el mismo endpoint en ambos repositorios', () => {
  const { ENDPOINT_ID_BY_TENANT_COMPONENT } = load('tenant-forms/gobernanzaTenantFormRegistry');
  const { ENDPOINT_ID_BY_REGLAS_COMPONENT } = load('reglas-forms/gobernanzaReglasFormRegistry');
  const failures = [];
  for (const [component, id] of Object.entries({ ...ENDPOINT_ID_BY_TENANT_COMPONENT, ...ENDPOINT_ID_BY_REGLAS_COMPONENT })) {
    if (component === 'GobernanzaFormularioPorRuta' || component === 'TenantGlobal') continue;
    if (GOBERNANZA_COMPONENT_ENDPOINT_MAP[component] !== id) failures.push(component);
  }
  assert.deepEqual(failures, []);
});

test('cada botón selecciona su propia acción aunque comparta pantalla con otros botones', () => {
  const acciones = ['crear', 'editar', 'eliminar'].map((id) => ({
    id: `tenant:${id}`, endpointId: id, menuPath: '/admin/gobernanza/tenant',
  }));
  const context = { acciones, endpointIds: acciones.map((a) => a.id), menuPath: '/admin/gobernanza/tenant' };
  for (const accion of acciones) {
    assert.equal(resolverSeleccionAccionGobernanza({ ...context, queryActionId: accion.id }), accion.id);
    assert.equal(resolverSeleccionAccionGobernanza({ ...context, preferredActionId: accion.endpointId }), accion.id);
  }
  assert.equal(resolverSeleccionAccionGobernanza({ ...context, defaultActionIds: ['editar'] }), 'tenant:editar');
  assert.equal(resolverSeleccionAccionGobernanza({ ...context, queryActionId: 'no-publicada' }), 'tenant:crear');
});
