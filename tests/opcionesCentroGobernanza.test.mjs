import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';

const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
function montar(roles, filtros) {
  const errores = [];
  const h = montarHookPuro(new URL('../src/app/hooks/gobernanza/useOpcionesCentroGobernanza.ts', import.meta.url), 'useOpcionesCentroGobernanza', { habilitado: false }, {
    '@/app/services/gobernanzaBotonesService': { obtenerOpcionesRolesBotones: roles },
    '@/app/services/gobernanza/support/gobernanzaModuloService': { fetchGobernanzaModuloFiltrosOpciones: filtros },
    'react-toastify': { toast: { error: msg => errores.push(msg) } },
  });
  return { ...h, errores };
}

test('opciones completadas se reutilizan al cambiar de pestaña sin nuevas peticiones', async () => {
  let r = 0, f = 0;
  const h = montar(async () => { r++; return { roles: [{ id: 'rol' }], rolesGlobales: [] }; }, async () => { f++; return { tenantSuperAdmins: [{ iud: 'sa' }] }; });
  h.render(); await h.asentar(); assert.equal(r, 0);
  h.render({ habilitado: true }); let estado = await h.asentar();
  assert.equal(estado.roleOptions.roles[0].id, 'rol');
  h.render({ habilitado: false }); h.render({ habilitado: true }); estado = await h.asentar();
  assert.equal(estado.tenantSuperAdmins[0].iud, 'sa');
  assert.equal(estado.loading, false); assert.equal(r, 1); assert.equal(f, 1);
});

test('cerrar durante una carga no congela cache ni loading; reabrir carga nuevamente', async () => {
  const pendientesRoles = [diferida(), diferida()], pendientesFiltros = [diferida(), diferida()];
  let r = 0, f = 0;
  const h = montar(() => pendientesRoles[r++].promise, () => pendientesFiltros[f++].promise);
  h.render({ habilitado: true }); h.render({ habilitado: false });
  h.render({ habilitado: true });
  pendientesRoles[1].resolve({ roles: [{ id: 'nuevo' }], rolesGlobales: [] });
  pendientesFiltros[1].resolve({ tenantSuperAdmins: [{ iud: 'nuevo-sa' }] }); await h.asentar();
  pendientesRoles[0].resolve({ roles: [{ id: 'viejo' }], rolesGlobales: [] });
  pendientesFiltros[0].resolve({ tenantSuperAdmins: [{ iud: 'viejo-sa' }] });
  const estado = await h.asentar();
  assert.equal(estado.roleOptions.roles[0].id, 'nuevo');
  assert.equal(estado.tenantSuperAdmins[0].iud, 'nuevo-sa');
  assert.equal(estado.loading, false); assert.equal(r, 2); assert.equal(f, 2);
});

test('fallo parcial de roles permite reintentar al reabrir', async () => {
  let intentos = 0;
  const h = montar(async () => { if (++intentos === 1) throw new Error('fallo'); return { roles: [{ id: 'ok' }], rolesGlobales: [] }; }, async () => ({ tenantSuperAdmins: [] }));
  h.render({ habilitado: true }); await h.asentar();
  h.render({ habilitado: false }); h.render({ habilitado: true }); const estado = await h.asentar();
  assert.equal(intentos, 2); assert.equal(estado.roleOptions.roles[0].id, 'ok');
});

test('un error de filtros posterior al cierre no muestra notificación obsoleta', async () => {
  const pendiente = diferida();
  const h = montar(async () => ({ roles: [], rolesGlobales: [] }), () => pendiente.promise);
  h.render({ habilitado: true }); h.render({ habilitado: false });
  pendiente.reject(new Error('viejo')); await h.asentar();
  assert.deepEqual(h.errores, []); assert.equal(h.render().loading, false);
});
