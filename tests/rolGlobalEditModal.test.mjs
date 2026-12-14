import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync('src/app/hooks/admin/useRolGlobalEditModal.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

function montar(overrides = {}) {
  const states = [], refs = [], deps = [], pending = [], trace = [];
  let cursor = 0, refCursor = 0, effectCursor = 0;
  const resolveEntityPublicId = (ref) => String(ref?.iud ?? ref?._id ?? ref?.id ?? '').trim();
  const normalizePublicIdForApi = (ref) => ref && typeof ref === 'object' ? resolveEntityPublicId(ref) : String(ref ?? '').trim();
  const props = { open: true, usuario: { iud: 'public-user', correo: 'u@example.com', rol: 'CLIENTE' }, scope: 'SUPER_ADMIN',
    onSave: async (id, data) => trace.push(['save', id, JSON.parse(JSON.stringify(data))]),
    onClose: () => trace.push(['close']), onDeactivate: async (id) => trace.push(['deactivate', id]), ...overrides };
  const context = vm.createContext({
    useState(initial) { const i = cursor++; if (!(i in states)) states[i] = initial;
      return [states[i], (value) => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef(initial) { return refs[refCursor++] ||= { current: initial }; },
    useEffect(fn, next) { const i = effectCursor++; if (!deps[i] || next.some((value, n) => value !== deps[i][n])) pending.push(fn); deps[i] = next; },
    useBloqueoFormulario: () => ({ soloLectura: false }),
    esAlcanceSuperAdmin: (scope) => scope === 'SUPER_ADMIN', resolveEntityPublicId, normalizePublicIdForApi,
    listarRolesAdmin: async () => [], getTenantsSuperAdmin: async () => ({ tenants: [] }),
    getJerarquiaUsuarios: async () => ({}), listarRolesGlobalesTenantGlobalActivos: async () => [],
  });
  vm.runInContext(`${js}\nglobalThis.hook = useRolGlobalEditModal;`, context);
  const render = () => { cursor = 0; refCursor = 0; effectCursor = 0; return context.hook(props); };
  return { props, trace, render, flush: async () => { while (pending.length) pending.shift()(); await new Promise(setImmediate); } };
}
const event = { preventDefault() {} };

test('sin cambios no guarda; password se recorta y conserva id publico', async () => {
  const m = montar();
  await m.render().handleSubmit(event);
  assert.deepEqual(m.trace, []);
  m.render().setForm((form) => ({ ...form, password: '  nueva-clave  ' }));
  await m.render().handleSubmit(event);
  assert.deepEqual(m.trace, [['save', 'public-user', { password: 'nueva-clave' }], ['close']]);
});

test('tenant global envia relacion aunque sea el actual y omite rol legacy', async () => {
  const m = montar();
  m.render().setForm((form) => ({ ...form, rol: 'OTRO', parametrizarTenant: true, tenantDestinoTipo: 'TG', tenantDestinoId: ' tg-1 ', rolGlobalId: ' rg-1 ' }));
  await m.render().handleSubmit(event);
  assert.deepEqual(m.trace[0], ['save', 'public-user', {
    parametrizarTenant: 'true', tenantDestinoTipo: 'TG', tenantGlobalId: 'tg-1', rolGlobalId: 'rg-1',
  }]);
});

test('principal solo se envia con permiso y cambio; destino SA conserva contrato', async () => {
  const m = montar({ permitirUsuarioPrincipal: true });
  m.render().setForm((form) => ({ ...form, usuarioPrincipal: true, parametrizarTenant: true, tenantDestinoTipo: 'SA', tenantDestinoId: 'sa-1' }));
  await m.render().handleSubmit(event);
  assert.deepEqual(m.trace[0][2], { usuarioPrincipal: 'true', parametrizarTenant: 'true', tenantDestinoTipo: 'SA', tenantSuperAdminId: 'sa-1' });
  const no = montar();
  no.render().setForm((form) => ({ ...form, usuarioPrincipal: true }));
  await no.render().handleSubmit(event);
  assert.deepEqual(no.trace, []);
});

test('refrescar misma fila no borra password ni tenant editados', async () => {
  const m = montar();
  m.render(); await m.flush();
  m.render().setForm((form) => ({ ...form, password: 'conservar', tenantDestinoId: 'destino' }));
  m.props.usuario = { ...m.props.usuario };
  m.render(); await m.flush();
  assert.equal(m.render().form.password, 'conservar');
  assert.equal(m.render().form.tenantDestinoId, 'destino');
});

test('desactivar espera servicio antes de cerrar', async () => {
  const m = montar();
  await m.render().handleDeactivate();
  assert.deepEqual(m.trace, [['deactivate', 'public-user'], ['close']]);
});
