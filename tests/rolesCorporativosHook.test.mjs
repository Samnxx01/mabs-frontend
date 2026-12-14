import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/hooks/admin/useRolesCorporativosModal.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

function montar(service = {}) {
  const slots = [], calls = [], notices = [];
  let index = 0;
  const api = {
    listarRolesCorporativos: async () => [],
    crearRolCorporativo: async (body) => calls.push(['crear', body]),
    renombrarRolCorporativo: async (...args) => calls.push(['renombrar', ...args]),
    actualizarRelacionRolCorporativo: async (...args) => calls.push(['relacion', ...args]),
    ...service,
  };
  const react = {
    useState: (initial) => {
      const i = index++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], (value) => { slots[i] = value; }];
    },
    useEffect: () => {},
  };
  const context = { exports: {}, require: (name) => {
    if (name === 'react') return react;
    if (name.endsWith('rolesTenantService')) return api;
    if (name === 'react-toastify') return { toast: { error: (msg) => notices.push(['error', msg]), success: (msg) => notices.push(['success', msg]) } };
    if (name.endsWith('entityPublicId')) return { resolveEntityPublicId: (row) => row.iud || row._id || '' };
    throw new Error(name);
  } };
  vm.runInNewContext(code, context);
  return { calls, notices, render: () => { index = 0; return context.exports.useRolesCorporativosModal(false); } };
}

test('crear rol exige nombre y corporativo antes de escribir', async () => {
  const m = montar();
  await m.render().handleCrear();
  m.render().setNuevoRol(' supervisor ');
  await m.render().handleCrear();
  assert.equal(m.calls.length, 0);
  assert.deepEqual(m.notices.map((n) => n[1]), ['El nombre del rol es obligatorio', 'Selecciona el corporativo del rol']);
});

test('crear normaliza el nombre y conserva el corporativo seleccionado', async () => {
  const m = montar();
  m.render().setNuevoRol(' supervisor ');
  m.render().setCorporativoId('corp-publico');
  await m.render().handleCrear();
  assert.equal(JSON.stringify(m.calls), JSON.stringify([['crear', { rol: 'SUPERVISOR', tenantCorporativoId: 'corp-publico' }]]));
  assert.equal(m.render().nuevoRol, '');
  assert.equal(m.render().creando, false);
});

test('edición conserva la selección entre renombrar y actualizar relación', async () => {
  const m = montar();
  m.render().setNombreEditado(' gerente ');
  await m.render().handleGuardarEdicion({ iud: 'rol-publico', rol: 'ANTERIOR' });
  m.render().setCorporativoEditado('corp-nuevo');
  await m.render().handleGuardarEdicion({ iud: 'rol-publico', rol: 'ANTERIOR' });
  assert.deepEqual(m.calls, [['renombrar', 'rol-publico', 'GERENTE'], ['relacion', 'rol-publico', 'GERENTE', 'corp-nuevo']]);
});

test('fallo de creación conserva el borrador y libera el formulario', async () => {
  const m = montar({ crearRolCorporativo: async () => { throw new Error('Conflicto existente'); } });
  m.render().setNuevoRol('Supervisor');
  m.render().setCorporativoId('corp');
  await m.render().handleCrear();
  assert.equal(m.render().nuevoRol, 'Supervisor');
  assert.equal(m.render().creando, false);
  assert.deepEqual(m.notices, [['error', 'Conflicto existente']]);
});
