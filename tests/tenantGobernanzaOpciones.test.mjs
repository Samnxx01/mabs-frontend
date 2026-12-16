import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function entorno() {
  const states = [], effects = [], pendientes = [], errores = [];
  let stateIndex = 0, effectIndex = 0;
  const pendiente = (tipo, id) => new Promise((resolve, reject) => pendientes.push({ tipo, id, resolve, reject }));
  const ctx = vm.createContext({
    Error,
    useState(initial) {
      const i = stateIndex++;
      if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = value; }];
    },
    useEffect(fn, deps) {
      const i = effectIndex++;
      const old = effects[i];
      if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return;
      old?.cleanup?.();
      effects[i] = { deps, cleanup: fn() };
    },
    toast: { error: message => errores.push(message) },
    obtenerOpcionesRolesBotones: () => pendiente('roles'),
    fetchGobernanzaModuloFiltrosOpciones: id => pendiente('tenant', id),
  });
  const source = ts.transpileModule(fs.readFileSync('src/app/hooks/gobernanza/useTenantGobernanzaOpciones.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(source + '\nglobalThis.hook = useTenantGobernanzaOpciones;', ctx);
  return {
    pendientes, errores,
    render(activo, ids = []) { stateIndex = 0; effectIndex = 0; return ctx.hook(activo, ids); },
  };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test('cerrar durante la carga permite reabrir e ignora las respuestas de la apertura anterior', async () => {
  const e = entorno();
  e.render(true); e.render(false); e.render(true);
  assert.equal(e.pendientes.length, 4);
  e.pendientes[2].resolve({ roles: [{ id: 'nuevo' }], rolesGlobales: [] });
  e.pendientes[3].resolve({ tenantSuperAdmins: [{ iud: 'nuevo' }] });
  await flush();
  e.pendientes[0].resolve({ roles: [{ id: 'viejo' }], rolesGlobales: [] });
  e.pendientes[1].reject(new Error('respuesta obsoleta'));
  await flush();
  const result = e.render(true);
  assert.equal(result.roleOptions.roles[0].id, 'nuevo');
  assert.equal(result.tenantSuperAdmins[0].iud, 'nuevo');
  assert.equal(result.scopeLoading, false);
  assert.equal(e.errores.length, 0);
});

test('el indicador espera ambas cargas y una rama anterior no reemplaza la actual', async () => {
  const e = entorno();
  e.render(true, ['a']);
  e.pendientes[2].resolve({ tenantGlobales: [{ iud: 'a' }], usuarios: [] });
  await flush();
  assert.equal(e.render(true, ['a']).scopeLoading, true);
  e.pendientes[0].resolve({ roles: [], rolesGlobales: [] });
  e.pendientes[1].resolve({ tenantSuperAdmins: [] });
  await flush();
  assert.equal(e.render(true, ['a']).scopeLoading, false);
  e.render(true, ['b']); e.render(true, ['c']);
  e.pendientes[4].resolve({ tenantGlobales: [{ iud: 'c' }, { iud: 'c' }], usuarios: [] });
  await flush();
  e.pendientes[3].resolve({ tenantGlobales: [{ iud: 'b' }], usuarios: [] });
  await flush();
  assert.deepEqual([...e.render(true, ['c']).tenantGlobales].map(row => row.iud), ['c']);
  e.render(true, []);
  assert.equal(e.render(true, []).scopeLoading, false);
  assert.equal(e.render(true, []).tenantGlobales.length, 0);
});

test('un error de opciones no impide reintentar en la siguiente apertura', async () => {
  const e = entorno();
  e.render(true);
  e.pendientes[0].reject(new Error('roles no disponibles'));
  e.pendientes[1].resolve({ tenantSuperAdmins: [{ iud: 'sa' }] });
  await flush();
  assert.equal(e.render(true).tenantSuperAdmins.length, 1);
  assert.deepEqual(e.errores, ['roles no disponibles']);
  e.render(false); e.render(true);
  assert.equal(e.pendientes.length, 4);
});
