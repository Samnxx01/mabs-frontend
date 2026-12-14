import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const cargar = async (file) => {
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { ENDPOINTS } = await cargar('src/app/config/tenantCorporativoEndpoints.ts');
const { buildTenantCorporativoRequest, mapSelectOptions } = await cargar('src/app/utils/tenantCorporativoFormulario.ts');
const buscar = (id) => ENDPOINTS.find((e) => e.id === id);

test('corporativo conserva requeridos, omision de opcionales y codificacion de parametro', () => {
  const endpoint = buscar('perm-actualizar-corporativo');
  assert.throws(() => buildTenantCorporativoRequest(endpoint, {}), /Completa: ID registro/);
  assert.deepEqual(buildTenantCorporativoRequest(endpoint, { id: ' a/b ', ownerType: ' propietario ', rolesMabs: ' ' }), {
    path: '/api/config/permisos/corporativo/actualizar/tenant/a%2Fb', body: { ownerType: 'propietario' }, headers: {},
  });
});

test('corporativo conserva forma escalar o array para accionesUsu y parseo JSON', () => {
  const actualizar = buscar('perm-actualizar-corporativo');
  assert.equal(buildTenantCorporativoRequest(actualizar, { id: 'x', accionesUsu: ' crear, ' }).body.accionesUsu, 'crear');
  assert.deepEqual(buildTenantCorporativoRequest(actualizar, { id: 'x', accionesUsu: ' crear, editar ' }).body.accionesUsu, ['crear', 'editar']);
  const nivel = buscar('perm-corporativo-crear-nivel');
  assert.deepEqual(buildTenantCorporativoRequest(nivel, { nombre: ' Nivel ', accionesPermitidas: '["ver"]', heredarPermisos: 'false' }).body,
    { nombre: 'Nivel', accionesPermitidas: ['ver'], heredarPermisos: false });
  assert.throws(() => buildTenantCorporativoRequest(nivel, { nombre: 'Nivel', accionesPermitidas: '[invalido]' }), SyntaxError);
});

test('corporativo conserva campos en headers y compatibilidad de JSON escalar textual', () => {
  const endpoint = { id: 'prueba', path: '/ejemplo', fields: [{ name: 'token', header: true }, { name: 'numero', type: 'json' }] };
  assert.deepEqual(buildTenantCorporativoRequest(endpoint, { token: ' x ', numero: '123' }), { path: '/ejemplo', headers: { token: 'x' }, body: { numero: '123' } });
});

test('corporativo conserva prioridades de ID y etiquetas en opciones de catalogos', () => {
  assert.deepEqual(mapSelectOptions([{ id: ' x ', iud: 'y', nombre: '', label: ' Nombre ', rol: ' ADMIN ' }, { _id: 'z' }, {}], ['nombre', 'label']),
    [{ id: 'x', label: 'Nombre', rol: 'ADMIN' }, { id: 'z', label: 'z', rol: undefined }]);
  assert.deepEqual(mapSelectOptions(undefined, ['label']), []);
});
