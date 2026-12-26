// Pantallas de administración que leen datos: al montar se pide UNA sola vez, el indicador de carga se ve mientras
// no hay respuesta y termina en false, también si falla. React real; cada petición queda pendiente hasta que la
// prueba responde. Sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
const ADMIN = 'src/app/presentation/pages/admin';

/**
 * «Servidor» simulado: `fn(nombre)` crea la función de servicio; cada llamada queda pendiente.
 * `responder(h)` contesta con `respuestas[nombre]` hasta que no quede ninguna (incluidas las encadenadas).
 */
function servidor(respuestas = {}) {
  const llamadas = [];
  let pendientes = [];
  const fn = (nombre) => (...args) => {
    const d = diferida();
    llamadas.push([nombre, ...args]);
    pendientes.push({ nombre, args, ...d });
    return d.promise;
  };
  const contestar = async (h, decidir) => {
    for (let vuelta = 0; pendientes.length && vuelta < 10; vuelta += 1) {
      const actuales = pendientes;
      pendientes = [];
      await h.actuar(() => actuales.forEach(decidir));
    }
  };
  return {
    llamadas,
    fn,
    pendientes: () => pendientes,
    veces: (nombre) => llamadas.filter(([n]) => n === nombre).length,
    responder: (h) => contestar(h, (p) => {
      const r = respuestas[p.nombre];
      p.resolve(typeof r === 'function' ? r(...p.args) : r);
    }),
    fallar: (h) => contestar(h, (p) => p.reject(new Error('caído'))),
    servicios: (...nombres) => Object.fromEntries(nombres.map((n) => [n, fn(n)])),
  };
}

const ventana = () => {
  const oyentes = new Map();
  return {
    addEventListener: (t, f) => oyentes.set(t, [...(oyentes.get(t) ?? []), f]),
    removeEventListener: (t, f) => oyentes.set(t, (oyentes.get(t) ?? []).filter((x) => x !== f)),
    dispatchEvent: (e) => { (oyentes.get(e.type) ?? []).forEach((f) => f(e)); return true; },
    localStorage: { getItem: () => null, setItem: nada },
  };
};

// ── Casos de una pantalla = unas lecturas + un indicador ─────────────────────
const catalogosRutas = {
  getAllRoutes: { success: true, data: [], toolbarPolicy: { canCreate: true } },
  getTiposNodoRuta: { success: true, data: [] },
  getAccessTypes: { success: true, data: [] },
  getRouteById: { success: true, data: { _id: 'r1', name: 'Inicio', path: '/inicio' } },
};
const modulosRutas = (red) => ({
  '@/app/services/routesService': red.servicios('getAllRoutes', 'getTiposNodoRuta', 'getAccessTypes', 'getRouteById', 'createRoute', 'updateRoute', 'deleteRoute'),
  '@/app/utils/normalizeMongoId': { normalizeMongoId: (x) => x?._id ?? '', resolveRouteApiId: (x) => x?._id ?? '' },
  '@/app/services/routeService': { invalidateSidebarCache: nada },
  '@/app/router/redireccionRutasGuard': { iniciarGraciaRedireccion: nada },
  '@/app/router/componentRegistry': { getComponentLabel: String },
  '@/app/realtime/useGobernanzaRealtime': { useGobernanzaRealtime: nada },
  'react-router-dom': { useParams: () => ({}), useSearchParams: () => [new URLSearchParams()] },
  [`@/app/presentation/pages/admin/editar-ruta/editarRutaForm`]: {
    validarRutaForm: () => '', rutaAFormulario: (r) => ({ name: r.name, accessType: [] }), cambiosRuta: () => ({}),
  },
  '@/app/presentation/pages/admin/hooks/editarRutaTipos': {},
  '@/app/presentation/pages/admin/hooks/crearRutaTipos': {
    vacio: () => ({ accessType: [] }), leerBorrador: () => null, guardarBorrador: nada, formularioSinCambios: () => true,
  },
});

const casos = [
  {
    nombre: 'useMetodosPagoParametrizacion',
    ruta: `${ADMIN}/ParametrizacionPagos/hooks/useMetodosPagoParametrizacion.ts`,
    modulos: (red) => ({
      '@/app/services/metodoPagoService': { default: red.servicios('listarPadres', 'listarAdmin') },
      '@/app/realtime/useParametrizacionRealtime': { useParametrizacionRealtime: nada },
      '@/app/presentation/pages/admin/ParametrizacionPagos/hooks/metodosPagoParametrizacionTipos': { PADRE_DRAFT_INICIAL: {}, errorMessage: (_, m) => m },
    }),
    respuestas: { listarPadres: [{ codigo: 'P' }], listarAdmin: [{ codigo: 'M' }] },
    lecturas: ['listarPadres', 'listarAdmin'],
    indicadores: ['loading'],
    final: (v) => { assert.equal(v.padreSeleccionado.codigo, 'P'); assert.equal(v.metodos.length, 1); },
  },
  {
    nombre: 'useCrearRuta', ruta: `${ADMIN}/hooks/useCrearRuta.ts`, props: {}, modulos: modulosRutas, respuestas: catalogosRutas,
    lecturas: ['getAllRoutes', 'getTiposNodoRuta', 'getAccessTypes'], indicadores: ['cargando'],
    final: (v) => { assert.equal(v.permitido, true); assert.equal(v.error, ''); },
  },
  {
    nombre: 'useEditarRuta', ruta: `${ADMIN}/hooks/useEditarRuta.ts`, props: { initialRutaId: 'r1' }, modulos: modulosRutas, respuestas: catalogosRutas,
    lecturas: ['getAllRoutes', 'getTiposNodoRuta', 'getAccessTypes', 'getRouteById'], indicadores: ['cargando', 'leyendo'],
    final: (v) => { assert.equal(v.ruta.name, 'Inicio'); assert.equal(v.error, ''); },
  },
  {
    nombre: 'useEliminarRuta', ruta: `${ADMIN}/hooks/useEliminarRuta.ts`,
    modulos: (red) => ({ ...modulosRutas(red), 'react-router-dom': { useParams: () => ({ id: 'r1' }), useSearchParams: () => [new URLSearchParams()] } }),
    respuestas: catalogosRutas, lecturas: ['getAllRoutes', 'getRouteById'], indicadores: ['cargando', 'leyendo'],
    final: (v) => { assert.equal(v.ruta.name, 'Inicio'); assert.equal(v.error, ''); },
  },
  {
    nombre: 'useCatalogoTenant', ruta: `${ADMIN}/hooks/useCatalogoTenant.ts`,
    modulos: (red) => ({
      '@/app/services/admin/catalogoTenantService': red.servicios('obtenerCatalogoTenant'),
      '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
    }),
    respuestas: { obtenerCatalogoTenant: { secciones: [{ id: 's' }], endpoints: [], metodos: [] } },
    lecturas: ['obtenerCatalogoTenant'], indicadores: ['catalogoCargando'],
    final: (v) => assert.equal(v.secciones.length, 1),
  },
  {
    nombre: 'useTenantGlobalesLista', ruta: `${ADMIN}/hooks/useTenantGlobalesLista.ts`,
    modulos: (red) => ({
      '@/app/services/admin/reglasTenantGlobalService': red.servicios('getTipoListarGlobalesContextoRoles'),
      '@/app/services/admin/reglasTenantGlobalUtil': {
        esSesionListadoPlataforma: () => false, filasUnicasTenantGlobal: (x) => x, filtrarTenantGlobales: (x) => x,
        pickActor: () => null, pickRows: (r) => r.filas,
      },
    }),
    respuestas: { getTipoListarGlobalesContextoRoles: { filas: [{ id: 'tg' }] } },
    lecturas: ['getTipoListarGlobalesContextoRoles'], indicadores: ['loading'],
    final: (v) => assert.equal(v.filtered.length, 1),
  },
  {
    nombre: 'useDesactivarPerfilCorporativo', ruta: `${ADMIN}/hooks/useDesactivarPerfilCorporativo.ts`,
    modulos: (red) => ({
      '@/app/services/admin/desactivarPerfilCorporativoService': red.servicios(
        'getConfigParametrizacionListarPerfil', 'getConfigListarRepresenteEmpresarial', 'deleteConfigParametrizacionDesactivarPerfilCoporativa'),
      '@/app/realtime/useCorporativoRealtime': { useCorporativoRealtime: nada },
    }),
    respuestas: { getConfigParametrizacionListarPerfil: { perfiles: [{ _id: 'p' }] }, getConfigListarRepresenteEmpresarial: { representantes: [] } },
    lecturas: ['getConfigParametrizacionListarPerfil', 'getConfigListarRepresenteEmpresarial'], indicadores: ['loading', 'loadingRepresentantes'],
    final: (v) => assert.equal(v.perfiles.length, 1),
  },
  {
    nombre: 'useEstadoSistema', ruta: `${ADMIN}/hooks/useEstadoSistema.ts`,
    modulos: (red) => ({
      '@/app/services/healthService': red.servicios('getHealthStatus', 'pingDianSoap'),
      '@/app/services/healthCache': { loadHealthCache: () => null, saveHealthCache: nada },
      '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
    }),
    globales: { setInterval: () => 1, clearInterval: nada, document: { hidden: false } },
    respuestas: { getHealthStatus: { timestamp: '2026-01-01T00:00:00Z', refrescoSegundos: 60 } },
    lecturas: ['getHealthStatus'], indicadores: ['loading'],
    final: (v) => { assert.equal(v.refrescoSegundos, 60); assert.equal(v.error, null); },
  },
  {
    nombre: 'useDocumentosCorporativos', ruta: `${ADMIN}/hooks/useDocumentosCorporativos.ts`,
    modulos: (red) => ({
      'date-fns': { format: nada, isValid: () => false, parseISO: nada }, 'date-fns/locale': { es: {} },
      '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
      '@/app/services/admin/documentosCorporativosService': red.servicios('getConfigParametrizacionListarDocumentosCoporativa'),
    }),
    respuestas: { getConfigParametrizacionListarDocumentosCoporativa: { documentos: [] } },
    lecturas: ['getConfigParametrizacionListarDocumentosCoporativa'], indicadores: ['loading'],
  },
];

for (const caso of casos) {
  const preparar = async () => {
    const red = servidor(caso.respuestas);
    const avisos = avisosSimulados();
    const exportado = cargar(caso.ruta, { ...avisos.modulos, ...caso.modulos(red) }, {
      window: ventana(), console: { error: nada, warn: nada }, ...caso.globales,
    })[caso.nombre];
    const h = await montar((props) => exportado(props), caso.props ?? {});
    return { red, h };
  };

  test(`${caso.nombre}: al montar pide cada lectura una sola vez y la carga termina`, async () => {
    const { red, h } = await preparar();
    assert.equal(h.actual[caso.indicadores[0]], true, 'sin respuesta todavía está cargando');
    await red.responder(h);
    await h.asentar();
    for (const indicador of caso.indicadores) assert.equal(h.actual[indicador], false, indicador);
    for (const lectura of caso.lecturas) assert.equal(red.veces(lectura), 1, lectura);
    assert.equal(red.llamadas.length, caso.lecturas.length, 'no hay peticiones de más');
    caso.final?.(h.actual);
  });

  test(`${caso.nombre}: si la lectura falla no queda cargando ni reintenta sola`, async () => {
    const { red, h } = await preparar();
    await red.fallar(h);
    await h.asentar();
    for (const indicador of caso.indicadores) assert.equal(h.actual[indicador], false, indicador);
    for (const lectura of caso.lecturas) assert.ok(red.veces(lectura) <= 1, lectura);
  });
}

// ── Recargas a petición ──────────────────────────────────────────────────────
test('useCrearRuta: «recargar» vuelve a marcar la carga en el mismo cuadro y pide una vez más', async () => {
  const red = servidor(catalogosRutas);
  const { useCrearRuta } = cargar(`${ADMIN}/hooks/useCrearRuta.ts`, { ...avisosSimulados().modulos, ...modulosRutas(red) }, { window: ventana() });
  const h = await montar(useCrearRuta, {});
  await red.responder(h);
  const antes = h.commits.length;
  await h.actuar(() => h.actual.setRevision((n) => n + 1));
  assert.equal(h.commits[antes].cargando, true);
  assert.equal(red.veces('getAllRoutes'), 2);
  await red.responder(h);
  assert.equal(h.actual.cargando, false);
});

// ── useAsientosContables ─────────────────────────────────────────────────────
function asientos() {
  const red = servidor({
    obtenerVisorContable: { periodo: { anio: 2026, mes: 3 }, permitirTodoElAnio: true },
    listarAsientosContables: { data: [{ id: 1 }], total: 1, page: 1, limit: 50 },
  });
  const window = ventana();
  const { useAsientosContables } = cargar(`${ADMIN}/components/hooks/useAsientosContables.ts`, {
    '@/app/services/inventarioService': { default: red.servicios('obtenerVisorContable', 'listarAsientosContables', 'guardarVisorContable') },
    '@/app/realtime/dataRealtime': { ASIENTOS_BROWSER_EVENT: 'asientos', INVENTARIO_BROWSER_EVENT: 'inventario' },
    '@/app/presentation/pages/admin/asientos/visorContableDefecto': { visorContableDefecto: () => ({ periodo: { anio: 2000, mes: 1 }, permitirTodoElAnio: false }) },
  }, { window });
  return { red, window, montar: () => montar(() => useAsientosContables(), {}) };
}

test('useAsientosContables: espera la parametrización y consulta los asientos una sola vez', async () => {
  const caso = asientos();
  const h = await caso.montar();
  assert.equal(caso.red.veces('listarAsientosContables'), 0, 'sin periodo todavía no se consulta');
  await caso.red.responder(h);
  await h.asentar();
  assert.equal(caso.red.veces('obtenerVisorContable'), 1);
  assert.equal(caso.red.veces('listarAsientosContables'), 1);
  assert.deepEqual(caso.red.llamadas.at(-1)[1], { vista: 'asientos', page: 1, q: '', anio: 2026, mes: 3 });
  assert.equal(h.actual.loading, false);
  assert.equal(h.actual.pagina.total, 1);
  const conPeriodoSinDatos = h.commits.filter((c) => c.periodo && c.pagina.total === 0);
  assert.ok(conPeriodoSinDatos.length > 0 && conPeriodoSinDatos.every((c) => c.loading), 'nunca se pinta «vacío» antes de leer');
});

test('useAsientosContables: el aviso del socket marca carga y relee; en «comprobantes» no consulta', async () => {
  const caso = asientos();
  const h = await caso.montar();
  await caso.red.responder(h);
  await h.actuar(() => { caso.window.dispatchEvent({ type: 'asientos' }); });
  assert.equal(h.actual.loading, true);
  assert.equal(caso.red.veces('listarAsientosContables'), 2);
  await caso.red.fallar(h);
  assert.equal(h.actual.loading, false);
  assert.equal(h.actual.error, 'caído');
  await h.actuar(() => h.actual.cambiarVista('comprobantes'));
  await h.actuar(() => { caso.window.dispatchEvent({ type: 'asientos' }); });
  assert.equal(caso.red.veces('listarAsientosContables'), 2);
});

// ── useDashboard ─────────────────────────────────────────────────────────────
function tablero(user, extra = {}) {
  const red = servidor({
    getJerarquiaUsuarios: { tenantsGlobales: [] },
    getRegistroListarRegistro: { data: [{ iud: 'u1' }] },
    getGovernanceParametrizacionGlobal: (id) => ({ parametrizacion: { modoReferir: id === 'tg-b' ? 'INHABILITADO' : 'SELECCION', alcanceMultinivel: 'EDITAR' } }),
    obtenerColoresPublico: { colores: {} },
  });
  const presencia = new Set();
  const { useDashboard } = cargar(`${ADMIN}/hooks/useDashboard.ts`, {
    ...avisosSimulados().modulos,
    '@/app/providers/AuthProvider': { useAuth: () => ({ user }) },
    '@/app/services/tenantUsuariosService': red.servicios('getJerarquiaUsuarios'),
    '@/app/socket/socketEvents': { socketListeners: { onPaletaColoresActualizada: nada }, socketCleanup: { offPaletaColoresActualizada: nada } },
    '@/app/utils/ColorUtils': { aplicarPaletaEnApp: nada },
    '@/app/services/coloresAppService': { ...red.servicios('obtenerColoresPublico', 'guardarColoresApp'), fusionarColoresApp: (x) => x ?? {} },
    '@/app/utils/adminEntityId': { adminEntityId: (x) => String((typeof x === 'string' ? x : x?.iud) ?? ''), sameAdminEntityId: () => false },
    '@/app/realtime/useNivelesReferidoRealtime': { useNivelesReferidoRealtime: nada },
    '@/app/realtime/useUserPresence': { useUserPresence: () => presencia },
    '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
    '@/app/presentation/actions': { USER_MANAGEMENT_ACTION_IDS: {} },
    '@/app/services/admin/dashboardService': { ...red.servicios('getRegistroListarRegistro', 'getGovernanceParametrizacionGlobal'), ...extra },
    '@/app/presentation/pages/admin/hooks/dashboardTipos': {
      DEFAULT_DASHBOARD_TEXT_CONFIG: {}, DASHBOARD_TEXT_CONFIG_KEY: 'k', loadDashboardTextConfig: () => ({}), esSoloConsultaPorPrincipal: () => false,
      findTenantGlobalById: (lista, id) => lista.find((t) => t.iud === id), normalizeTenantGlobalInfo: (x) => x,
    },
  }, { window: ventana() });
  return { red, montar: () => montar(() => useDashboard(), {}) };
}

test('useDashboard: al montar pide usuarios, jerarquía, colores y parametrización una vez y nada queda cargando', async () => {
  const caso = tablero({ tenantSuperAdminId: 'sa', tenantGlobalId: 'tg-a' });
  const h = await caso.montar();
  assert.deepEqual([h.actual.usuariosLoading, h.actual.loadingTenants, h.actual.loadingParametrizacion], [true, true, true]);
  await caso.red.responder(h);
  await h.asentar();
  assert.deepEqual([h.actual.usuariosLoading, h.actual.loadingTenants, h.actual.loadingParametrizacion], [false, false, false]);
  for (const lectura of ['getRegistroListarRegistro', 'getJerarquiaUsuarios', 'obtenerColoresPublico', 'getGovernanceParametrizacionGlobal']) {
    assert.equal(caso.red.veces(lectura), 1, lectura);
  }
  assert.equal(caso.red.llamadas.length, 4);
  assert.equal(h.actual.modoReferir, 'SELECCION');
  assert.equal(h.actual.alcanceMultinivel, 'EDITAR');
});

test('useDashboard: al editar un usuario solo viaja lo cambiado y el vencimiento sin cambios no se reenvía', async () => {
  const guardados = [];
  const caso = tablero({ tenantSuperAdminId: 'sa' }, {
    putSeguridadPruebasActualizarRegistro: async (id, body) => { guardados.push([id, JSON.parse(JSON.stringify(body))]); },
  });
  const h = await caso.montar();
  await caso.red.responder(h);
  const usuario = { iud: 'u1', correo: 'a@x.co', rol: 'ADMIN', passwordCambioProgramado: true, passwordCambioDias: 30 };
  await h.actuar(() => h.actual.openEditUser(usuario));
  await h.actuar(() => h.actual.handleSaveUser());
  assert.deepEqual(guardados, [], 'sin cambios no se llama');
  await h.actuar(() => h.actual.openEditUser(usuario));
  await h.actuar(() => h.actual.setUserEditForm((p) => ({ ...p, password: 'secreta1' })));
  await h.actuar(() => h.actual.handleSaveUser());
  await h.actuar(() => h.actual.openEditUser(usuario));
  await h.actuar(() => h.actual.setUserEditForm((p) => ({ ...p, passwordCambioDias: '60' })));
  await h.actuar(() => h.actual.handleSaveUser());
  assert.deepEqual(guardados, [
    ['u1', { password: 'secreta1' }],
    ['u1', { passwordCambioProgramado: true, passwordCambioDias: 60 }],
  ]);
});

test('useDashboard: un actor sin tenant no pide jerarquía ni parametrización y no muestra carga', async () => {
  const caso = tablero({ rol: 'CLIENTE' });
  const h = await caso.montar();
  assert.deepEqual([h.actual.loadingTenants, h.actual.loadingParametrizacion], [false, false]);
  await caso.red.responder(h);
  assert.equal(caso.red.veces('getJerarquiaUsuarios'), 0);
  assert.equal(caso.red.veces('getGovernanceParametrizacionGlobal'), 0);
});

test('useDashboard: cambiar de TenantGlobal marca la carga y, al quitarlo, vuelve al alcance por defecto', async () => {
  const caso = tablero({ tenantSuperAdminId: 'sa' });
  const h = await caso.montar();
  await caso.red.responder(h);
  const antes = h.commits.length;
  await h.actuar(() => h.actual.setSelectedTenantGlobalId('tg-b'));
  assert.equal(h.commits[antes].loadingParametrizacion, true);
  await caso.red.responder(h);
  assert.equal(h.actual.modoReferir, 'INHABILITADO');
  await h.actuar(() => h.actual.setSelectedTenantGlobalId(null));
  assert.equal(h.actual.modoReferir, 'TODOS');
  assert.equal(h.actual.alcanceMultinivel, 'VER');
});

test('useDashboard: la parametrización tardía del TenantGlobal anterior no pisa la del elegido', async () => {
    const caso = tablero({ tenantSuperAdminId: 'sa' });
    const h = await caso.montar();
    await caso.red.responder(h);
    await h.actuar(() => h.actual.setSelectedTenantGlobalId('tg-a'));
    await h.actuar(() => h.actual.setSelectedTenantGlobalId('tg-b'));
    const [deA, deB] = caso.red.pendientes();
    await h.actuar(() => deB.resolve({ parametrizacion: { modoReferir: 'INHABILITADO' } }));
    await h.actuar(() => deA.resolve({ parametrizacion: { modoReferir: 'SELECCION' } }));
    assert.equal(h.actual.modoReferir, 'INHABILITADO');
  });

// ── useDashboardVenta (comisión por producto) ────────────────────────────────
test('useDashboardVenta: pide una vez, termina de cargar y los niveles siguen a la configuración elegida', async () => {
  let porcentaje = 20;
  const red = servidor({
    listarProductos: [{ iud: 'p1' }],
    listarConfiguraciones: () => [{ id: 'c1', originId: 'p1', levels: [{ gen: 1, percent: porcentaje }] }],
  });
  const { useDashboardVenta } = cargar('src/app/hooks/comisiones/useDashboardVenta.ts', {
    ...avisosSimulados().modulos,
    '@/app/services/dashboardVentaService': { default: red.servicios('listarProductos', 'listarConfiguraciones', 'guardarNivelesOrigen') },
    '@/app/services/comisiones/nivelesPipelineB': {
      makeLevel: (l) => ({ ...l, key: `${l.gen}-${l.percent}` }), idConfiguracion: (c) => c.id,
      mapaConfiguraciones: (cs) => new Map(cs.map((c) => [c.originId, c])), normalizeLevels: (x) => x,
      resumenPipelineB: () => ({}), actualizarNivel: (x) => x,
    },
  });
  const h = await montar(() => useDashboardVenta(), {});
  assert.equal(h.commits[0].loading, true);
  await red.responder(h);
  assert.equal(h.actual.loading, false);
  assert.equal(red.llamadas.length, 2);

  await h.actuar(() => h.actual.onSelectProducto('p1'));
  assert.equal(h.actual.editingConfigId, 'c1');
  assert.deepEqual(h.actual.levels.map((l) => l.percent), [20]);
  porcentaje = 35;
  await h.actuar(() => { void h.actual.loadData(); });
  assert.equal(h.actual.loading, true);
  await red.responder(h);
  assert.equal(h.actual.loading, false);
  assert.deepEqual(h.actual.levels.map((l) => l.percent), [35], 'la configuración releída reemplaza el borrador');
});
