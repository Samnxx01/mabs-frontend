import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/presentation/utils/jerarquiaUsuariosFlatten.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
}).outputText;
const { buildUsuariosSaTgTcDesdeJerarquia } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('recorre ramas SA y TG sin confundir el nodo con el mapa de usuarios TG', () => {
  const usuario = (iud, rol) => ({ iud, correo: `${iud}@example.com`, rol, estado: true, verificado: true });
  const jerarquia = {
    superAdmins: [], tenantsGlobales: [],
    superAdminTree: [{
      superAdmin: { iud: 'sa', nombre: 'Super Admin' }, usuarios: [usuario('usu-sa', 'SUPER_ADMIN')],
      subSuperAdmins: [], tenantsGlobales: [{
        tenantGlobal: { iud: 'tg', titulo: 'Global' }, usuarios: [usuario('usu-tg', 'GLOBAL')],
        usuariosTenantSuperAdmin: [], subTenantGlobales: [], corporativos: [{
          tenantCorporativo: { iud: 'tc', titulo: 'Empresa' }, usuarios: [usuario('usu-tc', 'CORPORATIVO')], clientes: [], hijos: [],
        }],
      }],
    }],
  };
  const result = buildUsuariosSaTgTcDesdeJerarquia(jerarquia);
  assert.deepEqual(result.sa.map((row) => row.iud), ['usu-sa']);
  assert.deepEqual(result.tg.map((row) => row.iud), ['usu-tg']);
  assert.deepEqual(result.tc.map((row) => row.iud), ['usu-tc']);
});

test('una jerarquía ausente conserva listas vacías', () => {
  const result = buildUsuariosSaTgTcDesdeJerarquia(null);
  assert.deepEqual([result.sa, result.tg, result.tc], [[], [], []]);
});
