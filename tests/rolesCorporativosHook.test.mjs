import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// El hook y normalizadores reales se ejecutan sin DOM y con services simulados.
const compilar = ruta => ts.transpileModule(readFileSync(new URL(ruta, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const ids = {};
vm.runInNewContext(compilar('../src/app/utils/entityPublicId.ts'), { exports: ids });
const cuenta = {};
vm.runInNewContext(compilar('../src/app/services/acceso/cuentaPropia.ts'), { exports: cuenta });

function montar(servicios, globales = false, propsEdicion = {}) {
  const slots = [];
  let indice = 0;
  let pendientes = [];
  const avisos = [];
  const react = {
    useState(inicial) {
      const i = indice++;
      if (!(i in slots)) slots[i] = inicial;
      return [slots[i], valor => { slots[i] = typeof valor === 'function' ? valor(slots[i]) : valor; }];
    },
    useEffect(efecto, deps) {
      const i = indice++;
      if (!slots[i] || deps.some((valor, n) => valor !== slots[i].deps[n])) {
        pendientes.push(() => { slots[i]?.limpiar?.(); slots[i] = { deps, limpiar: efecto() }; });
      }
    },
    useRef(inicial) {
      const i = indice++;
      if (!(i in slots)) slots[i] = { current: inicial };
      return slots[i];
    },
    useMemo(crear, deps) {
      const i = indice++;
      if (!slots[i] || deps.some((valor, n) => valor !== slots[i].deps[n])) slots[i] = { valor: crear(), deps };
      return slots[i].valor;
    },
  };
  const exports = {};
  const archivo = globales === 'editar' ? 'useRolGlobalEditModal' : globales ? 'useRolesGlobalesModal' : 'useRolesCorporativosModal';
  vm.runInNewContext(compilar(`../src/app/hooks/${archivo}.ts`), { exports, require(nombre) {
    if (nombre === 'react') return react;
    if (nombre.endsWith('/rolesTenantService')) return servicios;
    if (nombre.endsWith('/tenantUsuariosService')) return servicios;
    if (nombre.endsWith('/acceso/alcanceUsuarios')) return { esAlcanceSuperAdmin: scope => scope === 'SUPER_ADMIN' };
    if (nombre.endsWith('/useBloqueoFormulario')) return { useBloqueoFormulario: () => ({ soloLectura: false }) };
    if (nombre.endsWith('/entityPublicId')) return ids;
    if (nombre.endsWith('/AuthProvider')) return { useAuth: () => ({ user: { _id: 'sesion', correo: 'yo@example.test' } }) };
    if (nombre.endsWith('/acceso/cuentaPropia')) return cuenta;
    if (nombre.endsWith('/esDios')) return { esRolDiosExacto: valor => valor === 'DIOS' };
    if (nombre === 'react-toastify') return { toast: {
      error: msg => avisos.push(['error', msg]), success: msg => avisos.push(['success', msg]),
      info: msg => avisos.push(['info', msg]), dismiss: id => avisos.push(['dismiss', id]),
    } };
    throw new Error(nombre);
  } });
  return { avisos, desmontar() { for (const slot of slots) slot?.limpiar?.(); }, render(open = true, cambios = {}) {
    indice = 0;
    propsEdicion = { ...propsEdicion, ...cambios };
    const resultado = globales === 'editar' ? exports.useRolGlobalEditModal({ ...propsEdicion, open })
      : globales ? exports.useRolesGlobalesModal(open) : exports.useRolesCorporativosModal(open);
    const efectos = pendientes; pendientes = [];
    for (const efecto of efectos) efecto();
    return resultado;
  } };
}

test('roles carga al abrir, conserva primer corporativo por id y reutiliza índice entre renders', async () => {
  let llamadas = 0;
  const primero = { iud: 'publico', coporativo: { razon_social: 'Primero' } };
  const hook = montar({ listarRolesCorporativos: async () => { llamadas++; return [{ iud: 'rol', rol: 'CAJERO' }]; }, listarCorporativosParaRol: async () => [primero, { iud: 'publico' }] });
  hook.render(false);
  assert.equal(llamadas, 0);
  hook.render(true);
  await new Promise(resolve => setImmediate(resolve));
  const estado = hook.render(true);
  assert.equal(estado.loading, false);
  assert.equal(estado.roles[0].rol, 'CAJERO');
  assert.equal(estado.corporativosPorId.get('publico'), primero);
  assert.equal(hook.render(true).corporativosPorId, estado.corporativosPorId);
  assert.equal(llamadas, 1);
});

test('roles globales reintenta al reabrir tras fallo y conserva cache solo después del éxito', async () => {
  let llamadas = 0;
  const hook = montar({ listarRolesAdminConTimeout: async () => {
    if (++llamadas === 1) throw new Error('fallo');
    return [{ iud: 'r1', nombreRol: 'AUDITOR', estado: true }];
  } }, true);
  hook.render();
  await asentar();
  assert.equal(hook.render().loading, false);
  hook.render(false); hook.render(true);
  await asentar();
  assert.equal(llamadas, 2);
  assert.equal(hook.render().roles[0].nombreRol, 'AUDITOR');
  hook.render(false); hook.render(true);
  await asentar();
  assert.equal(llamadas, 2);
});

test('roles globales descarta cargas previas y no muestra errores después de cerrar', async () => {
  const pendientes = [diferida(), diferida(), diferida()];
  let n = 0;
  const hook = montar({ listarRolesAdminConTimeout: () => pendientes[n++].promise }, true);
  hook.render(); hook.render(false); hook.render(true);
  pendientes[1].resolve([{ iud: 'actual', nombreRol: 'ACTUAL' }]);
  await asentar();
  pendientes[0].resolve([{ iud: 'viejo', nombreRol: 'VIEJO' }]);
  await asentar();
  assert.equal(hook.render().roles[0].nombreRol, 'ACTUAL');
  const recarga = hook.render().cargarRoles();
  hook.render(false);
  pendientes[2].reject(new Error('respuesta obsoleta'));
  await recarga;
  await hook.render(false).cargarRoles();
  assert.deepEqual(hook.avisos, []);
  assert.equal(n, 3);
});

test('hook global conserva creación bootstrap, edición y acciones por service', async () => {
  const llamadas = [];
  const rol = { iud: 'r1', nombreRol: 'AUDITOR', estado: true };
  const hook = montar({
    listarRolesAdminConTimeout: async () => [rol],
    crearRolAdmin: async nombre => llamadas.push(['crear', nombre]),
    renombrarRolAdmin: async (id, nombre) => llamadas.push(['renombrar', id, nombre]),
    reactivarRolAdmin: async id => llamadas.push(['reactivar', id]),
    desactivarRolAdmin: async objeto => llamadas.push(['desactivar', objeto.iud]),
    eliminarRolAdminDefinitivo: async objeto => llamadas.push(['eliminar', objeto.iud]),
  }, true);
  hook.render(); await asentar();
  hook.render().setNuevoRol('dios');
  await hook.render().handleCrear();
  hook.render().setNombreEditado(' editor ');
  await hook.render().handleGuardarEdicion(rol);
  await hook.render().handleReactivar(rol);
  hook.render().setRolParaEliminar(rol);
  await hook.render().handleDesactivar();
  hook.render().setRolParaEliminar(rol);
  await hook.render().handleEliminarDefinitivo();
  assert.deepEqual(llamadas, [['crear', 'DIOS'], ['renombrar', 'r1', 'EDITOR'], ['reactivar', 'r1'], ['desactivar', 'r1'], ['eliminar', 'r1']]);
  assert.ok(hook.avisos.some(([tipo]) => tipo === 'info'));
  assert.ok(hook.avisos.some(([tipo]) => tipo === 'dismiss'));
  assert.equal(hook.render().procesando, false);
});

const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
const asentar = () => new Promise(resolve => setImmediate(resolve));

test('editor de usuario descarta catálogos previos al cambiar de usuario y preserva el borrador al refrescar la misma identidad', async () => {
  const roles = [diferida(), diferida()];
  const tenants = [diferida(), diferida()];
  let r = 0, t = 0;
  const usuario = id => ({ iud: id, correo: `${id}@example.test`, nivel: 'SA', tenantSuperAdminId: 'sa', rol: 'AUDITOR' });
  const hook = montar({
    listarRolesAdmin: () => roles[r++].promise,
    getTenantsSuperAdmin: () => tenants[t++].promise,
    getJerarquiaUsuarios: async () => ({ usuariosPorNivel: {} }),
    listarRolesGlobalesTenantGlobalActivos: async () => [],
  }, 'editar', { usuario: usuario('u1'), scope: 'SUPER_ADMIN' });
  hook.render(); hook.render(true, { usuario: usuario('u2') });
  roles[1].resolve([{ nombreRol: 'ACTUAL' }]); tenants[1].resolve({ tenants: [{ iud: 'actual' }] });
  await asentar();
  roles[0].resolve([{ nombreRol: 'VIEJO' }]); tenants[0].resolve({ tenants: [{ iud: 'viejo' }] });
  await asentar();
  const estado = hook.render();
  assert.equal(estado.roles[0].nombreRol, 'ACTUAL');
  assert.equal(estado.tenantsSuperAdmin[0].iud, 'actual');
  estado.setForm(form => ({ ...form, password: 'borrador' }));
  assert.equal(hook.render(true, { usuario: usuario('u2') }).form.password, 'borrador');
  assert.equal(r, 2);
});

test('editor conserva envío de rol, contraseña y tenant y cierra solo tras guardar', async () => {
  const guardados = [];
  let cierres = 0;
  const hook = montar({
    listarRolesAdmin: async () => [], getTenantsSuperAdmin: async () => ({ tenants: [] }),
    getJerarquiaUsuarios: async () => ({ usuariosPorNivel: {} }),
  }, 'editar', { usuario: { iud: 'u1', correo: 'a@example.test', nivel: 'SA', rol: 'AUDITOR', tenantSuperAdminId: 'sa' },
    scope: 'SUPER_ADMIN', onSave: async (id, body) => guardados.push([id, JSON.parse(JSON.stringify(body))]), onClose: () => cierres++,
  });
  hook.render(); await asentar();
  hook.render().setForm(form => ({ ...form, rol: 'EDITOR', password: ' clave ' }));
  await hook.render().handleSubmit({ preventDefault() {} });
  assert.deepEqual(guardados, [['u1', { rol: 'EDITOR', password: 'clave', parametrizarTenant: 'true', tenantDestinoTipo: 'SA', tenantSuperAdminId: 'sa' }]]);
  assert.equal(cierres, 1);
});

for (const globales of [false, true]) {
  test(`crear rol ${globales ? 'global' : 'corporativo'} bloquea doble envío y libera el bloqueo al fallar`, async () => {
    let llamadas = 0;
    const pendiente = diferida();
    const crear = async () => { llamadas++; return pendiente.promise; };
    const hook = montar({
      listarRolesCorporativos: async () => [], listarCorporativosParaRol: async () => [{ iud: 'corp' }],
      listarRolesAdminConTimeout: async () => [], crearRolCorporativo: crear, crearRolAdmin: crear,
    }, globales);
    hook.render(); await asentar();
    hook.render().setNuevoRol('CAJERO');
    const estado = hook.render();
    const primero = estado.handleCrear();
    await estado.handleCrear();
    assert.equal(llamadas, 1);
    pendiente.reject(new Error('fallo simulado'));
    await primero;
    assert.equal(hook.render().creando, false);
    await hook.render().handleCrear();
    assert.equal(llamadas, 2);
    assert.equal(hook.render().nuevoRol, 'CAJERO');
  });
}

test('reabrir descarta roles y corporativos de la apertura anterior aunque lleguen más tarde', async () => {
  const roles = [diferida(), diferida()];
  const corporativos = [diferida(), diferida()];
  let nRoles = 0, nCorporativos = 0;
  const hook = montar({ listarRolesCorporativos: () => roles[nRoles++].promise, listarCorporativosParaRol: () => corporativos[nCorporativos++].promise });
  hook.render(); hook.render(false); hook.render(true);
  roles[1].resolve([{ iud: 'nuevo', rol: 'NUEVO' }]);
  corporativos[1].resolve([{ iud: 'corp-nuevo' }]);
  await asentar();
  roles[0].resolve([{ iud: 'viejo', rol: 'VIEJO' }]);
  corporativos[0].resolve([{ iud: 'corp-viejo' }]);
  await asentar();
  assert.equal(hook.render().roles[0].rol, 'NUEVO');
  assert.equal(hook.render().corporativoId, 'corp-nuevo');
  assert.equal(hook.render().loading, false);
});

test('una carga anterior no termina el loading de la nueva ni muestra errores tras desmontar', async () => {
  const peticiones = [diferida(), diferida()];
  let n = 0;
  const hook = montar({ listarRolesCorporativos: () => peticiones[n++].promise, listarCorporativosParaRol: async () => [] });
  hook.render();
  const recarga = hook.render().cargarRoles();
  peticiones[0].resolve([]);
  await asentar();
  assert.equal(hook.render().loading, true);
  hook.desmontar();
  peticiones[1].reject(new Error('obsoleto'));
  await recarga;
  assert.deepEqual(hook.avisos, []);
});

test('crear valida campos, normaliza rol, envía corporativo y recarga mediante services', async () => {
  const llamadas = [];
  const hook = montar({ listarRolesCorporativos: async () => [], listarCorporativosParaRol: async () => [{ iud: 'corp' }], crearRolCorporativo: async body => llamadas.push(JSON.parse(JSON.stringify(body))) });
  hook.render();
  await new Promise(resolve => setImmediate(resolve));
  await hook.render().handleCrear();
  assert.equal(llamadas.length, 0);
  hook.render().setNuevoRol('  cajero  ');
  await hook.render().handleCrear();
  assert.deepEqual(llamadas, [{ rol: 'CAJERO', tenantCorporativoId: 'corp' }]);
  assert.equal(hook.render().nuevoRol, '');
  assert.equal(hook.render().creando, false);
});

test('error al crear conserva borrador y no informa éxito; cerrar restablece edición', async () => {
  const hook = montar({ listarRolesCorporativos: async () => [], listarCorporativosParaRol: async () => [{ iud: 'corp' }], crearRolCorporativo: async () => { throw new Error('fallo'); } });
  hook.render();
  await new Promise(resolve => setImmediate(resolve));
  hook.render().setNuevoRol('CAJERO');
  hook.render().setEditandoId('rol');
  await hook.render().handleCrear();
  assert.equal(hook.render().nuevoRol, 'CAJERO');
  assert.equal(hook.render().creando, false);
  assert.deepEqual(hook.avisos, [['error', 'fallo']]);
  hook.render(false);
  assert.equal(hook.render(false).editandoId, null);
});
