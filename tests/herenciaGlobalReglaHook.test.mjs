import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';

const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
const catalogo = id => ({ tenantGlobal: id, reglaGlobal: { total: 1 },
  tenantAsignacion: { id: `asignacion-${id}`, vistas: ['v1'], acciones: ['a1'] },
  vistas: [{ id: 'v1', name: 'Inicio', path: '/' }], acciones: [{ id: 'a1' }], usuarios: [],
});
function montar(servicios, confirmar = true) {
  const avisos = [];
  const realtime = {};
  const h = montarHookPuro(new URL('../src/app/hooks/useHerenciaGlobalRegla.ts', import.meta.url), 'useHerenciaGlobalRegla', {}, {
    '@/app/services/admin/herenciaGlobalReglaService': servicios,
    '@/app/hooks/gobernanza/useCambiosHerenciaGlobal': { useCambiosHerenciaGlobal: (id, cargar) => { realtime.id = id; realtime.cargar = cargar; } },
    'react-toastify': { toast: { success: msg => avisos.push(['success', msg]), error: msg => avisos.push(['error', msg]) } },
  }, { window: { confirm: () => confirmar } });
  return { ...h, avisos, realtime };
}

test('cambiar tenant descarta catálogo antiguo y bloquea envío hasta disponer del catálogo correcto', async () => {
  const a = diferida(), b = diferida();
  let envios = 0;
  const h = montar({ getTenants: async () => ({ data: [{ id: 'a' }, { id: 'b' }] }),
    getCatalogo: id => id === 'a' ? a.promise : b.promise,
    postApi: async () => envios++,
  });
  h.render(); await h.asentar();
  h.render().setTenantId('a'); h.render();
  h.render().setTenantId('b'); h.render();
  await h.render().guardar();
  assert.equal(envios, 0);
  b.resolve({ data: catalogo('b') });
  await h.asentar(); a.resolve({ data: catalogo('a') });
  const estado = await h.asentar();
  assert.equal(estado.catalogo.tenantGlobal, 'b');
  assert.equal(estado.habilitado, true);
});

test('guardado en tenant anterior no recarga ni aplica selección al tenant nuevo y evita doble envío', async () => {
  const peticion = diferida(); const envios = [], consultas = [];
  const h = montar({ getTenants: async () => ({ data: [{ id: 'a' }] }),
    getCatalogo: async id => { consultas.push(id); return { data: catalogo(id) }; },
    postApi: async (...args) => { envios.push(args); return peticion.promise; },
  });
  h.render(); let estado = await h.asentar();
  const guardado = estado.guardar(); await estado.guardar();
  assert.equal(envios.length, 1);
  assert.equal(envios[0][0], 'a');
  estado.setTenantId('b'); estado = await h.asentar();
  peticion.resolve(); await guardado; estado = await h.asentar();
  assert.equal(estado.catalogo.tenantGlobal, 'b');
  assert.deepEqual(consultas, ['a', 'b']);
  assert.deepEqual(h.avisos, []);
});

test('realtime conserva el borrador y desactivar respeta confirmación y refresca la asignación actual', async () => {
  const borrados = [];
  const h = montar({ getTenants: async () => ({ data: [{ id: 'a' }] }),
    getCatalogo: async id => ({ data: catalogo(id) }), deleteApi: async asignacion => borrados.push(asignacion.id),
  });
  h.render(); let estado = await h.asentar();
  estado.setVistasSel(new Set(['borrador']));
  await h.realtime.cargar('a'); estado = await h.asentar();
  assert.deepEqual([...estado.vistasSel], ['borrador']);
  await estado.desactivar();
  assert.deepEqual(borrados, ['asignacion-a']);
  assert.equal(h.render().deleting, false);
  const cancelado = montar({ getTenants: async () => ({ data: [{ id: 'a' }] }),
    getCatalogo: async id => ({ data: catalogo(id) }), deleteApi: async () => assert.fail('Cancelado'),
  }, false);
  cancelado.render(); await cancelado.asentar(); await cancelado.render().desactivar();
});

test('error de guardado conserva selección y permite reintento; desmontar impide consultas retenidas', async () => {
  let consultas = 0, envios = 0;
  const h = montar({ getTenants: async () => ({ data: [{ id: 'a' }] }),
    getCatalogo: async id => { consultas++; return { data: catalogo(id) }; },
    postApi: async () => { envios++; throw new Error('fallo'); },
  });
  h.render(); await h.asentar();
  await h.render().guardar(); await h.render().guardar();
  assert.equal(envios, 2);
  assert.deepEqual([...h.render().vistasSel], ['v1']);
  assert.equal(h.render().saving, false);
  h.desmontar(); await h.realtime.cargar('a');
  assert.equal(consultas, 1);
});
