// Tenant DB: sincronizaciones y conexiones con respuestas tardías o doble ejecución. React real; servicio simulado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const BASE = 'src/app/presentation/pages/admin';
const nada = () => {};
/** Función simulada cuyas respuestas se entregan a mano: `cola[i]` es la de la llamada `i`. */
function pendientes() {
  const cola = [];
  const fn = espia(() => { const d = diferida(); cola.push(d); return d.promise; });
  fn.cola = cola;
  return fn;
}
function avisos() {
  const base = avisosSimulados();
  const toast = base.modulos['react-toastify'].toast;
  toast.loading = () => 'aviso';
  toast.update = (_id, o) => { base.lista.push(['update', String(o.render)]); };
  return base;
}
const conexion = (iud, extra = {}) => ({
  iud, corporativo: 'corp', contenedorId: 'cont', poolName: iud, dbName: `db-${iud}`, estado: true,
  coleccionesSync: [], ...extra,
});
const col = (nombre, extra = {}) => ({ coleccion: nombre, sourceConfigId: 'padre', modo: 'full', filtro: null, estado: true, ...extra });
const cargarHook = (ruta, servicio, aviso) => cargar(`${BASE}/${ruta}`, { ...aviso.modulos, '@/app/services/tenantDbService': { tenantDbService: servicio } });

// ── useConfiguracionSync ─────────────────────────────────────────────────────
function configuracion() {
  const aviso = avisos();
  const servicio = {
    listarColeccionesSyncDisponibles: pendientes(),
    configurarSync: pendientes(),
    ejecutarSync: espia(async () => ({ data: {} })),
  };
  const { useConfiguracionSync } = cargarHook('hooks/tenantDb/useConfiguracionSync.ts', servicio, aviso);
  const configs = [conexion('destino'), conexion('origenA'), conexion('origenB')];
  const props = { configs, cargarConfigs: async () => {}, setSyncPreview: nada };
  return { aviso, servicio, configs, montar: () => montar(useConfiguracionSync, props) };
}
const elegirOrigen = (h, id) => h.actuar(() => h.actual.setSyncForm((f) => ({ ...f, sourceConfigId: id })));

test('Configurar sync: la lista tardía del origen anterior no reemplaza a la del origen elegido', async () => {
  const caso = configuracion();
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgSync(caso.configs[0]));
  await elegirOrigen(h, 'origenA');
  await elegirOrigen(h, 'origenB');
  const [lentaA, rapidaB] = caso.servicio.listarColeccionesSyncDisponibles.cola;
  await h.actuar(() => rapidaB.resolve({ data: ['de-b'] }));
  await h.actuar(() => lentaA.resolve({ data: ['de-a'] }));
  assert.deepEqual(h.actual.syncCollections, ['de-b']);
  assert.equal(h.actual.syncCollectionsLoading, false);
});

test('Configurar sync: mientras carga el origen nuevo no queda la lista del anterior', async () => {
  const caso = configuracion();
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgSync(caso.configs[0]));
  await elegirOrigen(h, 'origenA');
  await h.actuar(() => caso.servicio.listarColeccionesSyncDisponibles.cola[0].resolve({ data: ['de-a'] }));
  await elegirOrigen(h, 'origenB');
  assert.deepEqual(h.actual.syncCollections, []);
  assert.equal(h.actual.syncCollectionsLoading, true);
});

test('Configurar sync: cerrar el diálogo mientras se resuelven las colecciones no configura nada', async () => {
  const caso = configuracion();
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgSync(caso.configs[0]));
  await elegirOrigen(h, 'origenA');
  await h.actuar(() => { void h.actual.handleGuardarSyncConfig(); });
  await h.actuar(() => h.actual.setDlgSync(false));
  await h.actuar(() => caso.servicio.listarColeccionesSyncDisponibles.cola[1].resolve({ data: ['usuarios'] }));
  assert.equal(caso.servicio.configurarSync.llamadas.length, 0);
  assert.equal(h.actual.syncSaving, false);
});

test('Configurar sync: con la corrida anterior en curso no se lanza otra sobre la misma conexión', async () => {
  const caso = configuracion();
  const h = await caso.montar();
  const preparar = async () => {
    await h.actuar(() => h.actual.abrirDlgSync(caso.configs[0]));
    await elegirOrigen(h, 'origenA');
    const { cola } = caso.servicio.listarColeccionesSyncDisponibles;
    await h.actuar(() => cola.at(-1).resolve({ data: ['usuarios'] }));
  };
  await preparar();
  await h.actuar(() => { void h.actual.handleGuardarSyncConfig(); });
  assert.equal(caso.servicio.configurarSync.llamadas.length, 1);
  await preparar();
  await h.actuar(() => { void h.actual.handleGuardarSyncConfig(); });
  assert.equal(caso.servicio.configurarSync.llamadas.length, 1);
  assert.ok(caso.aviso.lista.some(([tipo]) => tipo === 'warning'));
  await h.actuar(() => caso.servicio.configurarSync.cola[0].resolve({}));
  await h.asentar();
  await h.actuar(() => { void h.actual.handleGuardarSyncConfig(); });
  assert.equal(caso.servicio.configurarSync.llamadas.length, 2, 'terminada la corrida, se puede volver a lanzar');
});

// ── useSincronizacionDatos ───────────────────────────────────────────────────
function datos() {
  const aviso = avisos();
  const servicio = { previewSync: pendientes(), ejecutarSync: pendientes() };
  const { useSincronizacionDatos } = cargarHook('hooks/tenantDb/useSincronizacionDatos.ts', servicio, aviso);
  return { aviso, servicio, montar: () => montar(useSincronizacionDatos, { cargarConfigs: async () => {} }) };
}

test('Sincronizar datos: el preview tardío de otra colección no aparece en el diálogo actual', async () => {
  const caso = datos();
  const h = await caso.montar();
  await h.actuar(() => h.actual.handleAbrirSyncDatos(conexion('destino'), col('clientes')));
  await h.actuar(() => { void h.actual.handlePreviewSyncDatos(); });
  await h.actuar(() => h.actual.handleAbrirSyncDatos(conexion('destino'), col('pedidos')));
  assert.equal(h.actual.syncPreviewLoading, false);
  await h.actuar(() => caso.servicio.previewSync.cola[0].resolve({ data: { coleccion: 'clientes' } }));
  assert.equal(h.actual.syncPreview, null);
});

test('Sincronizar datos: la misma colección no se ejecuta dos veces aunque otra esté en curso', async () => {
  const caso = datos();
  const h = await caso.montar();
  const ejecutar = async (nombre) => {
    await h.actuar(() => h.actual.handleAbrirSyncDatos(conexion('destino'), col(nombre)));
    await h.actuar(() => { void h.actual.handleEjecutarSyncDatos(); });
  };
  await ejecutar('clientes');
  await ejecutar('pedidos');
  await ejecutar('clientes');
  assert.equal(caso.servicio.ejecutarSync.llamadas.length, 2);
  await h.actuar(() => caso.servicio.ejecutarSync.cola[1].resolve({ data: {} }));
  assert.equal(h.actual.syncManualLoading, 'destino:clientes', 'la que sigue en curso vuelve a mostrarse ocupada');
  await h.actuar(() => caso.servicio.ejecutarSync.cola[0].resolve({ data: {} }));
  assert.equal(h.actual.syncManualLoading, null);
});

// ── useSincronizacionMasiva ──────────────────────────────────────────────────
function masiva() {
  const aviso = avisos();
  const servicio = { ejecutarSync: pendientes() };
  const { useSincronizacionMasiva } = cargarHook('hooks/tenantDb/useSincronizacionMasiva.ts', servicio, aviso);
  return { aviso, servicio, montar: () => montar(useSincronizacionMasiva, { cargarConfigs: async () => {} }) };
}
const conDos = (iud) => conexion(iud, { coleccionesSync: [col(`${iud}-1`), col(`${iud}-2`)] });
async function correr(h, config) {
  await h.actuar(() => h.actual.abrirDlgSyncMasivo(config));
  await h.actuar(() => h.actual.setSyncMasivoSeleccionadas(new Set(config.coleccionesSync.map((c) => c.coleccion))));
  await h.actuar(() => { void h.actual.iniciarSyncMasivo(); });
}

test('Sync masivo: con una corrida en curso, abrir otra conexión no cambia las filas en progreso', async () => {
  const caso = masiva();
  const h = await caso.montar();
  await correr(h, conDos('a'));
  await h.actuar(() => h.actual.cerrarDlgSyncMasivo());
  await h.actuar(() => h.actual.abrirDlgSyncMasivo(conDos('b')));
  await h.actuar(() => caso.servicio.ejecutarSync.cola[0].resolve({ data: { copiados: 3 } }));
  assert.equal(h.actual.syncMasivoTarget.iud, 'a');
  assert.deepEqual(h.actual.syncMasivoItems.map((i) => i.coleccion), ['a-1', 'a-2']);
  assert.ok(caso.aviso.lista.some(([tipo]) => tipo === 'warning'));
});

test('Sync masivo: reabrir el diálogo no revierte una cancelación ya pedida', async () => {
  const caso = masiva();
  const h = await caso.montar();
  await correr(h, conDos('a'));
  await h.actuar(() => h.actual.cancelarSyncMasivo());
  await h.actuar(() => h.actual.cerrarDlgSyncMasivo());
  await h.actuar(() => h.actual.abrirDlgSyncMasivo(conDos('a')));
  assert.equal(h.actual.dlgSyncMasivo, true);
  await h.actuar(() => caso.servicio.ejecutarSync.cola[0].resolve({ data: { copiados: 1 } }));
  assert.equal(caso.servicio.ejecutarSync.llamadas.length, 1);
  assert.equal(h.actual.syncMasivoRunning, false);
});

// ── useRemocionSync ──────────────────────────────────────────────────────────
function remocion() {
  const aviso = avisos();
  const servicio = { removerSync: pendientes() };
  const { useRemocionSync } = cargarHook('hooks/tenantDb/useRemocionSync.ts', servicio, aviso);
  return { servicio, montar: () => montar(useRemocionSync, { cargarConfigs: async () => {} }) };
}

test('Quitar sync: la respuesta tardía no cierra la confirmación de otra colección ni libera su botón', async () => {
  const caso = remocion();
  const h = await caso.montar();
  await h.actuar(() => h.actual.handleRemoverSync(conexion('a'), 'clientes'));
  await h.actuar(() => { void h.actual.confirmarRemoverSync(); });
  await h.actuar(() => h.actual.handleRemoverSync(conexion('b'), 'pedidos'));
  await h.actuar(() => { void h.actual.confirmarRemoverSync(); });
  await h.actuar(() => caso.servicio.removerSync.cola[0].resolve({}));
  assert.equal(h.actual.dlgRemoverSync, true);
  assert.equal(h.actual.removerSyncTarget.coleccion, 'pedidos');
  assert.equal(h.actual.removerSyncLoading, true);
});

test('Quitar sync: reabrir la misma colección en curso no la borra dos veces', async () => {
  const caso = remocion();
  const h = await caso.montar();
  await h.actuar(() => h.actual.handleRemoverSync(conexion('a'), 'clientes'));
  await h.actuar(() => { void h.actual.confirmarRemoverSync(); });
  await h.actuar(() => h.actual.handleRemoverSync(conexion('a'), 'clientes'));
  assert.equal(h.actual.removerSyncLoading, true);
  await h.actuar(() => { void h.actual.confirmarRemoverSync(); });
  assert.equal(caso.servicio.removerSync.llamadas.length, 1);
  await h.actuar(() => caso.servicio.removerSync.cola[0].resolve({}));
  assert.equal(h.actual.dlgRemoverSync, false);
  assert.equal(h.actual.removerSyncLoading, false);
});

// ── Diálogo de conexión (useConexionTenantDb + useContenedoresTenant + acciones) ──
function dialogo({ configs = [], contenedoresTenant = [], visibles = [], esSuperAdmin = true } = {}) {
  const aviso = avisos();
  const servicio = {
    obtenerConfigEditable: pendientes(),
    guardarConexion: pendientes(),
    listarBasesDatos: pendientes(),
    crearContenedor: pendientes(),
    listarContenedoresVisibles: espia(async () => ({ data: visibles })),
    obtenerCorporativoConContenedores: espia(async () => ({ data: { contenedores: contenedoresTenant } })),
    obtenerTenantConContenedores: espia(async () => ({ data: { contenedores: [] } })),
    listarContenedores: espia(async () => ({ data: [] })),
  };
  const modulos = { ...aviso.modulos, '@/app/services/tenantDbService': { tenantDbService: servicio } };
  const { useContenedoresTenant } = cargar(`${BASE}/hooks/tenantDb/useContenedoresTenant.ts`, modulos);
  const { useConexionTenantDb } = cargar(`${BASE}/hooks/tenantDb/useConexionTenantDb.ts`, modulos);
  const { useAccionesConexionTenantDb } = cargar(`${BASE}/components/tenant-db-manager/hooks/useAccionesConexionTenantDb.ts`, modulos);
  const tenantsDisponibles = [{ iud: 'tg', corporativo: { iud: 'corp' }, estado: true }];
  const useDialogo = () => {
    const contenedores = useContenedoresTenant({ esSuperAdmin });
    const conexionDb = useConexionTenantDb({ configs, tenantsDisponibles, esSuperAdmin, contenedores, cargarConfigs: async () => {} });
    const acciones = useAccionesConexionTenantDb({ ...conexionDb, tenantsDisponibles, handleAbrirParametrizacion: contenedores.handleAbrirParametrizacion });
    return { ...conexionDb, ...acciones, contenedores };
  };
  return { aviso, servicio, tenantsDisponibles, montar: () => montar(useDialogo) };
}
const editable = (iud, extra = {}) => ({ data: { iud, corporativo: 'corp', contenedorId: 'cont', poolName: iud, dbName: `db-${iud}`, mongoUri: `mongodb://${iud}`, ...extra } });

test('Conexión: la edición que responde tarde no pisa el formulario de «Nueva conexión»', async () => {
  const caso = dialogo();
  const h = await caso.montar();
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(conexion('a')); });
  await h.actuar(() => h.actual.abrirDlgNuevaConexion());
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[0].resolve(editable('a')));
  assert.equal(h.actual.form.configId, '');
  assert.equal(h.actual.dialogoConexionModo, 'crear');
});

test('Conexión: de dos ediciones seguidas gana la última pedida', async () => {
  const caso = dialogo();
  const h = await caso.montar();
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(conexion('a')); });
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(conexion('b')); });
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[1].resolve(editable('b')));
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[0].resolve(editable('a')));
  assert.equal(h.actual.form.configId, 'b');
});

test('Conexión: el guardado que termina tarde no cierra ni vacía el diálogo abierto después', async () => {
  const caso = dialogo();
  const h = await caso.montar();
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(conexion('a')); });
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[0].resolve(editable('a')));
  await h.actuar(() => { void h.actual.handleGuardarConexion(); });
  await h.actuar(() => h.actual.cambiarApertura(false));
  await h.actuar(() => h.actual.abrirDlgNuevaConexion());
  await h.actuar(() => h.actual.setForm((f) => ({ ...f, poolName: 'en escritura' })));
  await h.actuar(() => caso.servicio.guardarConexion.cola[0].resolve({}));
  assert.equal(h.actual.dlgConexion, true);
  assert.equal(h.actual.form.poolName, 'en escritura');
});

test('Conexión: editar la raíz no le asigna como padre a su propia hija', async () => {
  const configs = [conexion('raiz'), conexion('hija', { parentTenantDbConfig: 'raiz' }), conexion('nieta', { parentTenantDbConfig: { iud: 'hija' } })];
  const caso = dialogo({ configs: configs.slice(0, 2) });
  const h = await caso.montar();
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(configs[0]); });
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[0].resolve(editable('raiz')));
  assert.equal(h.actual.form.parentTenantDbConfigId, '');
  assert.deepEqual(h.actual.configsPadreDelContenedor, []);
});

test('Conexión: el contenedor elegido en la vista global no se reemplaza por el único de la empresa', async () => {
  const propio = { iud: 'propio', nombre: 'Propio' };
  const otro = { iud: 'otro', nombre: 'Otro' };
  const caso = dialogo({ contenedoresTenant: [propio], visibles: [propio, otro] });
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgNuevaConexion());
  await h.actuar(() => h.actual.handleSeleccionarEmpresa('corp'));
  await h.asentar();
  assert.equal(h.actual.form.contenedorId, 'propio', 'el único de la empresa se sigue autoseleccionando');
  await h.actuar(() => h.actual.handleSeleccionarContenedor(otro));
  assert.equal(h.actual.form.contenedorId, 'otro');
});

test('Conexión: elegir empresa consulta sus contenedores una sola vez', async () => {
  const caso = dialogo({ contenedoresTenant: [{ iud: 'propio', nombre: 'Propio' }] });
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgNuevaConexion());
  await h.actuar(() => h.actual.handleSeleccionarEmpresa('corp'));
  await h.asentar();
  assert.equal(caso.servicio.obtenerCorporativoConContenedores.llamadas.length, 1);
});

test('Conexión: las bases consultadas con otra URI o conexión no se aplican al formulario actual', async () => {
  const caso = dialogo();
  const h = await caso.montar();
  await h.actuar(() => h.actual.abrirDlgNuevaConexion());
  await h.actuar(() => h.actual.cambiarUri('mongodb://uno'));
  await h.actuar(() => { void h.actual.consultarBases(); });
  await h.actuar(() => h.actual.cambiarApertura(false));
  await h.actuar(() => { void h.actual.abrirDlgEditarConexion(conexion('b')); });
  await h.actuar(() => caso.servicio.obtenerConfigEditable.cola[0].resolve(editable('b')));
  await h.actuar(() => caso.servicio.listarBasesDatos.cola[0].resolve({ databases: ['base-de-uno'], poolName: 'uno' }));
  assert.deepEqual(h.actual.dbOptions, []);
  assert.equal(h.actual.form.dbName, 'db-b');
  assert.equal(h.actual.dbLoading, false);
});

test('Contenedores: la creación que termina tarde no borra lo escrito para otro tenant', async () => {
  const caso = dialogo();
  const h = await caso.montar();
  const abrir = (iud) => h.actuar(() => h.actual.contenedores.handleAbrirParametrizacion({ iud, corporativo: { iud: `c-${iud}` } }));
  const escribir = (nombre) => h.actuar(() => h.actual.contenedores.setFormContenedor((f) => ({ ...f, nombre, apisDominios: 'api' })));
  await abrir('uno');
  await escribir('de uno');
  await h.actuar(() => { void h.actual.contenedores.handleCrearContenedor(); });
  await h.actuar(() => h.actual.contenedores.setDlgParametrizacion(false));
  await abrir('dos');
  await escribir('de dos');
  await h.actuar(() => caso.servicio.crearContenedor.cola[0].resolve({}));
  await h.asentar();
  assert.equal(h.actual.contenedores.formContenedor.nombre, 'de dos');
});

// ── useNovedadesSync ─────────────────────────────────────────────────────────
test('Novedades: al terminar una revisión no se apaga el indicador de otra en curso', async () => {
  const aviso = avisos();
  const servicio = { revisarNovedades: pendientes() };
  const { useNovedadesSync } = cargarHook('hooks/tenantDb/useNovedadesSync.ts', servicio, aviso);
  const h = await montar(useNovedadesSync);
  const cfg = (id) => conexion(id, { parentTenantDbConfig: 'padre' });
  await h.actuar(() => { void h.actual.handleRevisarNovedades(cfg('a')); });
  await h.actuar(() => { void h.actual.handleRevisarNovedades(cfg('b')); });
  await h.actuar(() => servicio.revisarNovedades.cola[0].resolve({ data: { totalPendientes: 0 } }));
  assert.equal(h.actual.novedadesLoadingId, 'b');
});

// ── useTenantDbManager: conectividad y entorno ───────────────────────────────
test('Administrador: probar conectividad y marcar entorno no se repiten sobre la misma conexión en curso', async () => {
  const aviso = avisos();
  const servicio = {
    migrarSchemas: pendientes(),
    marcarEntorno: pendientes(),
    listarActivos: async () => ({ data: [] }),
    listarTenantDisponibles: async () => ({ data: [] }),
    listarApisDominios: async () => ({ data: [] }),
    estadoPool: async () => ({}),
  };
  const { useTenantDbManager } = cargar(`${BASE}/hooks/useTenantDbManager.ts`, {
    ...aviso.modulos,
    'react-router-dom': { useNavigate: () => nada },
    '@/lib/sweetalert': { swalFire: async () => ({ isConfirmed: true }) },
    '@/app/services/tenantDbService': { tenantDbService: servicio },
    '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
  }, { localStorage: { getItem: () => null } });
  const h = await montar(useTenantDbManager);
  await h.actuar(() => { void h.actual.handleProbarConectividad(conexion('a')); });
  await h.actuar(() => { void h.actual.handleProbarConectividad(conexion('b')); });
  await h.actuar(() => { void h.actual.handleProbarConectividad(conexion('a')); });
  assert.equal(servicio.migrarSchemas.llamadas.length, 2);
  await h.actuar(() => servicio.migrarSchemas.cola[1].resolve({}));
  await h.asentar();
  assert.equal(h.actual.connectivityLoadingId, 'a');
  await h.actuar(() => { void h.actual.handleCambiarEntorno(conexion('a')); });
  await h.actuar(() => { void h.actual.handleCambiarEntorno(conexion('a')); });
  assert.equal(servicio.marcarEntorno.llamadas.length, 1);
});

// ── useCronSyncHijos ─────────────────────────────────────────────────────────
function cron() {
  const aviso = avisos();
  const servicio = { obtenerCronSyncHijosSettings: pendientes(), guardarCronSyncHijosSettings: pendientes() };
  const tiempoReal = {};
  const { useCronSyncHijos } = cargar(`${BASE}/tenant-db-cronos-sync-hijos/useCronSyncHijos.ts`, {
    ...aviso.modulos,
    '@/app/services/tenantDbService': { tenantDbService: servicio },
    '@/app/realtime/useEventoRealtime': { useEventoRealtime: (_e, fn) => { tiempoReal.avisar = fn; } },
  });
  return { aviso, servicio, tiempoReal, montar: () => montar(() => useCronSyncHijos(true)) };
}
const ajustes = (cronExpresion) => ({
  data: {
    limiteOperacionSegundos: 30, limiteCorridaMinutos: 10, limiteLatenciaNodeMs: 200, habilitado: true, cronExpresion,
    incluirColeccionesAutoSync: false,
  },
});

test('Cronos: si la lectura falla no se pueden guardar los valores por defecto sobre la configuración real', async () => {
  const caso = cron();
  const h = await caso.montar();
  await h.actuar(() => caso.servicio.obtenerCronSyncHijosSettings.cola[0].reject(new Error('sin red')));
  await h.actuar(() => { void h.actual.guardar(); });
  assert.equal(caso.servicio.guardarCronSyncHijosSettings.llamadas.length, 0);
  assert.ok(caso.aviso.lista.some(([tipo]) => tipo === 'warning'));
});

test('Cronos: una lectura en vivo anterior al guardado no revierte lo guardado', async () => {
  const caso = cron();
  const h = await caso.montar();
  await h.actuar(() => caso.servicio.obtenerCronSyncHijosSettings.cola[0].resolve(ajustes('0 1 * * *')));
  await h.actuar(() => caso.tiempoReal.avisar());
  await h.actuar(() => h.actual.setForm((f) => ({ ...f, cronExpresion: '0 2 * * *' })));
  await h.actuar(() => { void h.actual.guardar(); });
  await h.actuar(() => caso.servicio.guardarCronSyncHijosSettings.cola[0].resolve(ajustes('0 2 * * *')));
  await h.actuar(() => caso.servicio.obtenerCronSyncHijosSettings.cola[1].resolve(ajustes('0 1 * * *')));
  assert.equal(h.actual.form.cronExpresion, '0 2 * * *');
});
