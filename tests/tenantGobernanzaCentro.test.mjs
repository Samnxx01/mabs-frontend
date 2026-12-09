import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
const catalogo = [{ id: 'boton', label: 'Boton', moduleId: 'mod', moduleLabel: 'Modulo', groupId: 'grupo', groupLabel: 'Grupo', routePath: '/ruta', operation: 'UPDATE' }];
const vacio = () => ({ tenantSuperAdminIds: [], tenantGlobalIds: [], usuarioIds: [] });
const config = (id = 'sa') => ({ slug: 'cfg', botonesCatalogo: [{ buttonId: 'boton', rolIds: ['rol'] }], filtrosVista: { ...vacio(), tenantSuperAdminIds: [id] } });
const pure = cargarTsPuro(new URL('../src/app/services/gobernanza/catalogoBotonesPayload.ts', import.meta.url));
function montar(servicios = {}, props = {}, confirmar = async () => ({ isConfirmed: true })) {
  const avisos = [], guardados = [], borrados = [], refrescos = [], eventos = [];
  const h = montarHookPuro(new URL('../src/app/hooks/gobernanza/useTenantGobernanzaCentro.ts', import.meta.url), 'useTenantGobernanzaCentro', {
    habilitado: true, rutaId: 'ruta-a', configSeleccionada: null, catalogo, refrescarAcciones: () => refrescos.push(true), ...props,
  }, {
    react: {},
    'react-toastify': { toast: { error: text => avisos.push(['error', text]), success: text => avisos.push(['success', text]) } },
    '@/lib/sweetalert': { swalFire: confirmar },
    '@/app/services/gobernanzaBotonesService': { obtenerBotonesGobernanzaPorRuta: async () => [], ...servicios },
    '@/app/services/gobernanza/support/gobernanzaModuloService': {
      fetchGobernanzaModuloFiltrosOpciones: async () => ({ tenantGlobales: [], usuarios: [] }),
      guardarGobernanzaBotonesCatalogo: async p => guardados.push(p),
      desactivarGobernanzaModulo: async slug => borrados.push(slug), ...servicios,
    },
    '@/app/services/gobernanza/catalogoBotonesPayload': pure,
    './useOpcionesCentroGobernanza': { useOpcionesCentroGobernanza: () => ({ roleOptions: { roles: [], rolesGlobales: [] }, tenantSuperAdmins: [], loading: false }) },
  }, { Event: class Event { constructor(type) { this.type = type; } }, window: { dispatchEvent: event => eventos.push(event.type) } });
  return { ...h, avisos, guardados, borrados, refrescos, eventos };
}

test('payload conserva campos y copias del alcance y rechaza seleccion invalida', () => {
  const alcance = { ...vacio(), usuarioIds: ['u'] };
  const args = { rutaId: ' ruta ', catalogo, seleccion: new Set(['boton']), alcance, rolIds: ['r'], rolGlobalIds: ['rg'] };
  const payload = pure.construirCatalogoBotonesPayload(args);
  assert.equal(payload.rutaId, 'ruta');
  assert.equal(payload.botonesCatalogo[0].operation, 'UPDATE');
  assert.equal(payload.botonesCatalogo[0].usuarioIds[0], 'u');
  alcance.usuarioIds.push('otro');
  assert.equal(payload.botonesCatalogo[0].usuarioIds.length, 1);
  assert.throws(() => pure.construirCatalogoBotonesPayload({ ...args, rutaId: '' }), /Selecciona una ruta/);
  assert.throws(() => pure.construirCatalogoBotonesPayload({ ...args, alcance: vacio(), rolIds: [], rolGlobalIds: [] }), /al menos un tenant/);
  assert.throws(() => pure.construirCatalogoBotonesPayload({ ...args, seleccion: new Set() }), /al menos un bot/);
  assert.throws(() => pure.construirCatalogoBotonesPayload({ ...args, catalogo: [...catalogo, ...catalogo] }), /duplicados/);
});

test('cambiar ruta limpia seleccion y descarta una respuesta anterior incluso si termina despues', async () => {
  const a = diferida(), b = diferida();
  const h = montar({ obtenerBotonesGobernanzaPorRuta: id => id === 'ruta-a' ? a.promise : b.promise });
  h.render(); h.render({ rutaId: 'ruta-b' });
  b.resolve([{ buttonId: 'nuevo', rolIds: ['nuevo'] }]); await h.asentar();
  a.resolve([{ buttonId: 'viejo', tenantSuperAdminIds: ['viejo-sa'] }]);
  const estado = await h.asentar();
  assert.deepEqual([...estado.selectedButtonIds], ['nuevo']); assert.equal(estado.rolIds[0], 'nuevo');
  assert.equal(estado.buttonScope.tenantSuperAdminIds.length, 0);
});

test('configuracion explicita prevalece y evita pedir otro catalogo por ruta', async () => {
  let lecturas = 0;
  const h = montar({ obtenerBotonesGobernanzaPorRuta: async () => { lecturas++; return []; } }, { configSeleccionada: config() });
  h.render(); const estado = await h.asentar();
  assert.equal(lecturas, 0); assert.deepEqual([...estado.selectedButtonIds], ['boton']);
  assert.equal(estado.buttonScope.tenantSuperAdminIds[0], 'sa'); assert.equal(estado.rolIds[0], 'rol');
  assert.equal(estado.catalogoLoading, false);
});

test('ruta sin botones no hereda el alcance anterior y un callback retenido no guarda otra ruta', async () => {
  const h = montar({ obtenerBotonesGobernanzaPorRuta: async id => id === 'ruta-a' ? [{ buttonId: 'boton', tenantSuperAdminIds: ['sa'] }] : [] });
  h.render(); const anterior = await h.asentar();
  h.render({ rutaId: 'ruta-b' }); const actual = await h.asentar();
  assert.equal(actual.selectedButtonIds.size, 0); assert.equal(actual.buttonScope.tenantSuperAdminIds.length, 0);
  await anterior.guardarCatalogoBotones(); assert.equal(h.guardados.length, 0);
});

test('guardado conserva payload y evento; doble clic y eliminacion simultanea no duplican escrituras', async () => {
  const pendiente = diferida(); const llamadas = [];
  const h = montar({ guardarGobernanzaBotonesCatalogo: async p => { llamadas.push(p); return pendiente.promise; } }, { configSeleccionada: config() });
  h.render(); const estado = await h.asentar();
  const trabajo = estado.guardarCatalogoBotones();
  await estado.guardarCatalogoBotones(); await estado.eliminarCatalogo('cfg', 'Nombre');
  assert.equal(llamadas.length, 1); assert.equal(h.borrados.length, 0);
  assert.equal(llamadas[0].rutaId, 'ruta-a'); assert.equal(llamadas[0].botonesCatalogo[0].rolIds[0], 'rol');
  pendiente.resolve(); await trabajo;
  assert.equal(h.refrescos.length, 1); assert.deepEqual(h.eventos, ['governance-buttons-updated']);
  assert.equal(h.render().savingButtonCatalog, false);
});

test('error de guardado permite reintentar y conserva borrador; respuesta tras cierre no refresca otra vista', async () => {
  let intento = 0; const pendiente = diferida();
  const h = montar({ guardarGobernanzaBotonesCatalogo: async () => { if (++intento === 1) throw new Error('fallo'); return pendiente.promise; } }, { configSeleccionada: config() });
  h.render(); let estado = await h.asentar();
  await estado.guardarCatalogoBotones(); estado = h.render();
  assert.equal(estado.savingButtonCatalog, false); assert.equal(estado.selectedButtonIds.size, 1);
  const trabajo = estado.guardarCatalogoBotones();
  h.render({ habilitado: false }); pendiente.resolve(); await trabajo;
  assert.equal(h.refrescos.length, 0); assert.equal(h.avisos.filter(a => a[0] === 'success').length, 0);
  assert.deepEqual(h.eventos, ['governance-buttons-updated']); assert.equal(intento, 2);
});

test('confirmacion de eliminar bloquea duplicados y cambiar ruta libera el bloqueo sin escribir', async () => {
  const confirmacion = diferida(); let preguntas = 0;
  const h = montar({}, { configSeleccionada: config() }, () => { preguntas++; return confirmacion.promise; });
  h.render(); let estado = await h.asentar();
  const trabajo = estado.eliminarCatalogo('cfg', 'Nombre');
  await estado.eliminarCatalogo('cfg', 'Nombre'); assert.equal(preguntas, 1);
  h.render({ rutaId: 'ruta-b' }); confirmacion.resolve({ isConfirmed: true }); await trabajo;
  assert.equal(h.borrados.length, 0);
  estado = await h.asentar(); await estado.eliminarCatalogo('cfg', 'Nombre');
  assert.deepEqual(h.borrados, ['cfg']); assert.equal(h.refrescos.length, 1);
});

test('cancelar y fallar una eliminacion liberan el bloqueo para reintentar', async () => {
  let preguntas = 0, llamadas = 0;
  const h = montar({ desactivarGobernanzaModulo: async () => { if (++llamadas === 1) throw new Error('fallo'); } }, { configSeleccionada: config() }, async () => ({ isConfirmed: ++preguntas > 1 }));
  h.render(); await h.asentar();
  await h.render().eliminarCatalogo('cfg', 'Nombre'); assert.equal(llamadas, 0);
  await h.render().eliminarCatalogo('cfg', 'Nombre'); assert.equal(h.refrescos.length, 0);
  await h.render().eliminarCatalogo('cfg', 'Nombre'); assert.equal(h.refrescos.length, 1);
  assert.equal(llamadas, 2); assert.equal(h.render().deletingCatalogSlug, '');
});

test('un callback de una apertura anterior no guarda al reabrir la misma ruta', async () => {
  const h = montar({}, { configSeleccionada: config() });
  h.render(); const anterior = await h.asentar();
  h.render({ habilitado: false }); h.render({ habilitado: true }); await h.asentar();
  await anterior.guardarCatalogoBotones(); assert.equal(h.guardados.length, 0);
  await h.render().guardarCatalogoBotones(); assert.equal(h.guardados.length, 1);
});

test('rama anterior no cambia opciones ni termina el loading de la nueva', async () => {
  const a = diferida(), b = diferida();
  const h = montar({ fetchGobernanzaModuloFiltrosOpciones: id => id === 'sa-a' ? a.promise : b.promise }, { configSeleccionada: config('sa-a') });
  h.render(); await h.asentar();
  h.render().toggleScopeId('tenantSuperAdminIds', 'sa-a', false);
  h.render().toggleScopeId('tenantSuperAdminIds', 'sa-b', true); await h.asentar();
  a.resolve({ tenantGlobales: [{ iud: 'viejo' }], usuarios: [] }); await h.asentar();
  assert.equal(h.render().scopeLoading, true); assert.equal(h.render().tenantGlobales.length, 0);
  b.resolve({ tenantGlobales: [{ iud: 'nuevo' }, { iud: 'nuevo' }], usuarios: [] }); const estado = await h.asentar();
  assert.equal(estado.scopeLoading, false); assert.equal(estado.tenantGlobales.length, 1); assert.equal(estado.tenantGlobales[0].iud, 'nuevo');
});

test('fallos posteriores al desmontaje no notifican ni refrescan', async () => {
  const pendiente = diferida();
  const h = montar({ obtenerBotonesGobernanzaPorRuta: () => pendiente.promise });
  h.render(); h.desmontar(); pendiente.reject(new Error('viejo')); await h.asentar();
  assert.equal(h.avisos.length, 0); assert.equal(h.refrescos.length, 0);
});
