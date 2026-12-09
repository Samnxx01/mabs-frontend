import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const base = '../src/app/hooks/gobernanza/';
const conteos = cargarTsPuro(new URL('../src/app/services/gobernanza/conteosGobernanza.ts', import.meta.url));
const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
const regla = id => ({ _id: id, recurso: [{ _id: 'v1' }, { iud: 'v2' }], accionesUsu: [{}], estado: true });
function montar(nombre, servicios) {
  const avisos = [];
  const toast = Object.fromEntries(['error', 'success', 'loading', 'dismiss'].map(tipo => [tipo, (...args) => {
    avisos.push({ tipo, args }); return `toast-${avisos.length}`;
  }]));
  const h = montarHookPuro(new URL(`${base}${nombre}.ts`, import.meta.url), nombre, {}, react => ({
    './useGuardiaReglasDios': cargarTsPuro(new URL(`${base}useGuardiaReglasDios.ts`, import.meta.url), { react }),
    '@/app/services/reglasGobernanzaDiosService': {
      listarSaAlcanceDios: async () => ({ tenants: [{ id: 'a', puedeManipularDios: true }, { id: 'b', puedeManipularDios: false }] }),
      ...servicios,
    },
    '@/app/services/gobernanza/conteosGobernanza': conteos,
    sonner: { toast },
  }));
  return { ...h, avisos, seleccionar(id) { h.render().handleTenantChange({ target: { value: id } }); return h.render(); } };
}

for (const nombre of ['useReglasListarDiosForm', 'useReglasEliminarDiosForm', 'useReglasDesactivadasDiosModal']) {
  test(`${nombre}: cargas fuera de orden no mezclan tenants y limpiar selección invalida resultados`, async () => {
    const a = diferida(), b = diferida();
    const leer = id => id === 'a' ? a.promise : b.promise;
    const h = montar(nombre, { listarReglasDiosPorTenant: leer, listarReglasDesactivadasDiosPorTenant: leer });
    h.render(); await h.asentar(); h.seleccionar('a'); h.seleccionar('b');
    b.resolve({ reglas: [regla('nueva')], total: 1 }); await h.asentar();
    a.resolve({ reglas: [regla('vieja')], total: 1 });
    let estado = await h.asentar();
    assert.equal(estado.reglas[0]._id, 'nueva');
    assert.equal(estado.tenantSelId, 'b');
    estado = h.seleccionar('');
    assert.equal(estado.reglas.length, 0);
    assert.equal(estado.faseReglas, 'idle');
  });

  test(`${nombre}: un fallo tras limpiar selección o desmontar no muestra error obsoleto`, async () => {
    const pendiente = diferida();
    const leer = () => pendiente.promise;
    const h = montar(nombre, { listarReglasDiosPorTenant: leer, listarReglasDesactivadasDiosPorTenant: leer });
    h.render(); await h.asentar(); h.seleccionar('a'); h.seleccionar(''); h.desmontar();
    pendiente.reject(new Error('respuesta vieja')); await h.asentar();
    assert.equal(h.avisos.filter(a => a.tipo === 'error').length, 0);
  });
}

for (const accion of ['eliminar', 'desactivar']) {
  test(`confirmar ${accion} bloquea doble envío y no modifica reglas del tenant seleccionado después`, async () => {
    const pendiente = diferida(); const llamadas = [];
    const ejecutar = async (...args) => { llamadas.push(args); return pendiente.promise; };
    const h = montar('useReglasEliminarDiosForm', {
      listarReglasDiosPorTenant: async () => ({ reglas: [regla('r1')], total: 1 }),
      eliminarReglaDiosPorId: ejecutar, desactivarReglaDiosPorId: ejecutar,
    });
    h.render(); await h.asentar(); h.seleccionar('a'); await h.asentar();
    h.render().setConfirmar({ id: 'r1', accion });
    const estado = h.render(); const trabajo = estado.handleConfirmar(); await estado.handleConfirmar();
    assert.deepEqual(llamadas, [['a', 'r1']]);
    h.seleccionar('b'); await h.asentar(); pendiente.resolve(); await trabajo;
    assert.equal(h.render().reglas[0].estado, true);
    assert.equal(h.render().reglas.length, 1);
    assert.equal(h.avisos.filter(a => a.tipo === 'success').length, 0);
    assert.equal(h.avisos.filter(a => a.tipo === 'dismiss').length, 1);
  });
}

test('eliminar, desactivar y quitar vistas conservan sus resultados locales en el tenant actual', async () => {
  const llamadas = [];
  const h = montar('useReglasEliminarDiosForm', {
    listarReglasDiosPorTenant: async () => ({ reglas: [regla('r1'), regla('r2')], total: 2 }),
    desactivarVistasEnRegla: async (id, ids) => llamadas.push([id, [...ids]]),
    desactivarReglaDiosPorId: async () => {}, eliminarReglaDiosPorId: async () => {},
  });
  h.render(); await h.asentar(); h.seleccionar('a'); await h.asentar();
  h.render().enterModoVistas('r1'); h.render().selectAllVistas(['v2']);
  await h.render().handleDesactivarVistas();
  assert.deepEqual(llamadas, [['r1', ['v2']]]);
  assert.equal(h.render().reglas[0].recurso.length, 1);
  h.render().setConfirmar({ id: 'r1', accion: 'desactivar' }); await h.render().handleConfirmar();
  assert.equal(h.render().reglas[0].estado, false);
  h.render().setConfirmar({ id: 'r2', accion: 'eliminar' }); await h.render().handleConfirmar();
  assert.equal(h.render().reglas.length, 1);
  assert.equal(h.render().resultados.length, 3);
});

test('reactivar no se duplica; un error permite reintentar conservando la confirmación', async () => {
  let falla = true; let llamadas = 0;
  const h = montar('useReglasDesactivadasDiosModal', {
    listarReglasDesactivadasDiosPorTenant: async () => ({ reglas: [regla('r1')], total: 1 }),
    activarReglaDiosPorId: async () => { llamadas++; if (falla) throw new Error('fallo'); },
  });
  h.render(); await h.asentar(); h.seleccionar('a'); await h.asentar();
  h.render().setActivando({ reglaId: 'r1', tenantId: 'a' });
  await h.render().handleActivar(); assert.equal(h.render().faseActivar, 'error');
  assert.equal(h.render().activando.reglaId, 'r1');
  falla = false;
  const estado = h.render(); const trabajo = estado.handleActivar(); await estado.handleActivar(); await trabajo;
  assert.equal(llamadas, 2);
  assert.equal(h.render().reglas.length, 0);
  assert.deepEqual([...h.render().activadas], ['r1']);
});

test('listado mantiene filtros y conteos del catálogo', async () => {
  const h = montar('useReglasListarDiosForm', { listarReglasDiosPorTenant: async () => ({ reglas: [regla('r1'), { ...regla('r2'), estado: false }], total: 2 }) });
  h.render(); await h.asentar(); h.seleccionar('a'); let estado = await h.asentar();
  assert.equal(estado.totalReglas, 2); assert.equal(estado.totalVistas, 4);
  estado.setSoloActivas(true); estado = h.render();
  assert.equal(estado.reglasFiltradas.length, 1); assert.equal(estado.totalAcciones, 1);
  assert.equal(estado.tenantsManipulables.length, 1); assert.equal(estado.tenantsBloqueados.length, 1);
});

test('reactivación pendiente del tenant anterior no vacía reglas del nuevo ni deja toast cargando', async () => {
  const pendiente = diferida(); const llamadas = [];
  const h = montar('useReglasDesactivadasDiosModal', {
    listarReglasDesactivadasDiosPorTenant: async () => ({ reglas: [regla('r1')], total: 1 }),
    activarReglaDiosPorId: async (...args) => { llamadas.push(args); return pendiente.promise; },
  });
  h.render(); await h.asentar(); h.seleccionar('a'); await h.asentar();
  h.render().setActivando({ reglaId: 'r1', tenantId: 'a' });
  const trabajo = h.render().handleActivar();
  h.seleccionar('b'); await h.asentar(); pendiente.resolve(); await trabajo;
  assert.deepEqual(llamadas, [['a', 'r1']]);
  assert.equal(h.render().reglas.length, 1);
  assert.equal(h.render().activadas.length, 0);
  assert.equal(h.avisos.filter(a => a.tipo === 'dismiss').length, 1);
});

test('quitar vistas bloquea otra mutación simultánea y libera la operación tras un fallo', async () => {
  const pendiente = diferida(); let vistas = 0, eliminaciones = 0;
  const h = montar('useReglasEliminarDiosForm', {
    listarReglasDiosPorTenant: async () => ({ reglas: [regla('r1')], total: 1 }),
    desactivarVistasEnRegla: async () => { vistas++; return pendiente.promise; },
    eliminarReglaDiosPorId: async () => { eliminaciones++; },
  });
  h.render(); await h.asentar(); h.seleccionar('a'); await h.asentar();
  h.render().enterModoVistas('r1'); h.render().selectAllVistas(['v1']);
  const trabajo = h.render().handleDesactivarVistas();
  h.render().setConfirmar({ id: 'r1', accion: 'eliminar' }); await h.render().handleConfirmar();
  assert.equal(eliminaciones, 0); assert.equal(vistas, 1);
  pendiente.reject(new Error('fallo')); await trabajo;
  assert.equal(h.render().faseVistas, 'error');
  assert.equal(h.render().vistasSel.size, 1);
  await h.render().handleConfirmar(); assert.equal(eliminaciones, 1);
});
