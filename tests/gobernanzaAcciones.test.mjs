import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { normalizarGobernanzaMenuAccion as normalizarBackend } from '../../server-mabs/src/shared/constants/gobernanzaModuloActionIds.js';

const endpoint = { id: 'tenant-actualizar-global', method: 'PUT', path: '/api/tenant/:id' };
function cargarFrontend(file, dependencies) {
  const source = readFileSync(`src/app/services/gobernanza/support/${file}.ts`, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = vm.createContext({ exports: {}, require: (name) => {
    assert.ok(name in dependencies, `Dependencia inesperada: ${name}`);
    return dependencies[name];
  } });
  vm.runInContext(compiled, context);
  return context.exports;
}
const frontend = cargarFrontend('gobernanzaActionIds', {
  '@/app/services/gobernanza/support/gobernanzaEntityId': { normalizarGobernanzaRefId: (value) => value },
  '@/app/services/gobernanza/support/gobernanzaEndpointCatalog': { ENDPOINTS_BY_ID: { [endpoint.id]: endpoint } },
  '@/app/config/gobernanza/support/permisos-forms/gobernanzaPermisosFormRegistry': { endpointIdDesdeComponente: () => '' },
  '@/app/config/gobernanza/support/reglas-forms/gobernanzaReglasFormRegistry': { endpointIdDesdeComponenteReglas: () => '' },
  '@/app/config/gobernanza/support/tenant-forms/gobernanzaTenantFormRegistry': { endpointIdDesdeComponenteTenant: () => '' },
  '@/app/config/gobernanza/support/gobernanzaTipoSectionConstants': {},
});

for (const [name, normalizar] of [['backend', normalizarBackend], ['frontend', frontend.normalizarGobernanzaMenuAccion]]) {
  test(`${name}: mantiene la API de cada botón separado de la ruta de pantalla`, () => {
    for (const [id, method] of [['crear', 'POST'], ['editar', 'PUT'], ['eliminar', 'DELETE']]) {
      const accion = normalizar({ id: `tenant:${id}`, configSlug: 'tenant', endpointId: endpoint.id,
        method, path: `/api/tenant/${id}`, menuPath: '/admin/gobernanza/tenant' });
      assert.equal(accion.path, `/api/tenant/${id}`);
      assert.equal(accion.menuPath, '/admin/gobernanza/tenant');
      assert.equal(accion.method, method);
      assert.equal(accion.id, `tenant:${id}`);
    }
  });
}

test('el catálogo resuelve el endpoint de una acción con ID de pestaña propio', () => {
  const catalogo = cargarFrontend('gobernanzaEndpointCatalog', {
    '@/app/services/gobernanza/support/parametrosGobernanzaEndpoints': { ENDPOINTS: [endpoint] },
    '@/app/services/gobernanza/support/gobernanzaActionIds': { GOBERNANZA_GENERIC_ACTION_IDS: new Set() },
  });
  const spec = catalogo.accionApiToEndpointSpec({ id: 'tenant:editar', endpointId: endpoint.id }, 'tenant');
  assert.equal(spec.id, 'tenant:editar');
  assert.equal(spec.method, 'PUT');
  assert.equal(spec.path, '/api/tenant/:id');
});
