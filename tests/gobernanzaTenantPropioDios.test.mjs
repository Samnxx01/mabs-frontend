import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const exportado = {};
vm.runInNewContext(
  ts.transpileModule(readFileSync('src/app/services/gobernanza/formulario/opcionesTenantSa.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  {
    exports: exportado,
    require: () => ({ esRolDiosRecortado: (rol) => String(rol || '').trim().toUpperCase() === 'DIOS' }),
  },
);
const { opcionesTenantSaActualizables, opcionesTenantSaParaEndpoint } = exportado;

const metas = [{ id: 'propio', label: 'SA-0001' }, { id: 'hijo', label: 'SA-0002' }];
const ids = (opciones) => Array.from(opciones, (opcion) => opcion.id);

test('con rol DIOS el tenant propio aparece para actualizar', () => {
  const opciones = opcionesTenantSaActualizables(metas, { tenantSuperAdminId: 'propio', rol: 'DIOS' });
  assert.deepEqual(ids(opcionesTenantSaParaEndpoint(opciones, 'tenant-actualizar-global')), ['propio', 'hijo']);
});

test('desactivar y eliminar nunca ofrecen el tenant propio', () => {
  const opciones = opcionesTenantSaActualizables(metas, { tenantSuperAdminId: 'propio', rol: 'DIOS' });
  assert.deepEqual(ids(opcionesTenantSaParaEndpoint(opciones, 'tenant-superadmin-desactivar')), ['hijo']);
  assert.deepEqual(ids(opcionesTenantSaParaEndpoint(opciones, 'tenant-superadmin-eliminar')), ['hijo']);
});

test('sin rol DIOS el tenant propio no se lista, y sin tenant SA no hay opciones', () => {
  assert.deepEqual(ids(opcionesTenantSaActualizables(metas, { tenantSuperAdminId: 'propio', rol: 'SUPER ADMIN' })), ['hijo']);
  assert.deepEqual(ids(opcionesTenantSaActualizables(metas, { rol: 'DIOS' })), []);
});
