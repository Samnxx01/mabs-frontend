// Hooks de gobernanza y usuarios tenant: respuestas tardías, cargas que no terminan, caché tras un fallo o un
// cambio y peticiones repetidas. React real, sin red: cada prueba ordena a mano las respuestas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
const TENANT = 'src/app/presentation/components/admin/usuarios-tenant/hooks';
const GOB = 'src/app/presentation/pages/admin/gobernanza';
const P_GOB = '@/app/presentation/pages/admin/gobernanza';

/** Cada llamada queda pendiente hasta que la prueba la resuelve; `pendientes[i]` es la i-ésima. */
function aPedido() {
  const pendientes = [];
  const fn = espia(() => { const d = diferida(); pendientes.push(d); return d.promise; });
  fn.pendientes = pendientes;
  return fn;
}
const entidades = () => ({
  normalizePublicIdForApi: (v) => String(v?._id ?? v ?? '').trim(),
  resolveEntityPublicId: (v) => String(v?.iud ?? v?._id ?? v?.id ?? ''),
});
const comunes = () => ({
  ...avisosSimulados().modulos,
  '@/app/utils/entityPublicId': entidades(),
});

// ── Alta de usuario Tenant Global sin sesión ─────────────────────────────────
function usuarioGlobal() {
  const porRama = aPedido();
  const ramas = aPedido();
  const { useUsuarioGlobalForm } = cargar(`${TENANT}/useUsuarioGlobalForm.ts`, {
    ...comunes(),
    '@/app/providers/AuthProvider': { useAuth: () => ({ token: null }) },
    '@/app/services/tenantUsuariosService': { getTenantsGlobalRegistro: porRama, getTenantsSuperAdmin: ramas },
    '@/app/services/acceso/altaUsuarioTenant': { FORMULARIO_USUARIO_GLOBAL_VACIO: { tenantGlobalId: '' }, construirAltaUsuarioGlobal: (f) => ({ ...f }) },
  });
  return { useUsuarioGlobalForm, porRama, ramas };
}
const propsAlta = { open: true, onClose: nada, onSubmit: async () => true, scope: 'SUPER_ADMIN' };

test('useUsuarioGlobalForm: la respuesta de la rama anterior no pisa los Tenant Global de la elegida', async () => {
  const { useUsuarioGlobalForm, porRama } = usuarioGlobal();
  const h = await montar(useUsuarioGlobalForm, propsAlta);
  await h.actuar(() => h.actual.elegirRama('A'));
  await h.actuar(() => h.actual.elegirRama('B'));
  await h.actuar(() => porRama.pendientes[1].resolve({ tenantsGlobales: [{ _id: 'de-B' }] }));
  await h.actuar(() => porRama.pendientes[0].resolve({ tenantsGlobales: [{ _id: 'de-A' }] }));
  assert.deepEqual(h.actual.globalesJerarquia, [{ _id: 'de-B' }]);
  assert.equal(h.actual.loadingGlobJerarquia, false);
});

test('useUsuarioGlobalForm: cerrar con la rama cargando no deja el indicador encendido al reabrir', async () => {
  const { useUsuarioGlobalForm, porRama } = usuarioGlobal();
  const h = await montar(useUsuarioGlobalForm, propsAlta);
  await h.actuar(() => h.actual.elegirRama('A'));
  await h.actualizar({ open: false });
  await h.actuar(() => porRama.pendientes[0].resolve({ tenantsGlobales: [{ _id: 'de-A' }] }));
  await h.actualizar({ open: true });
  assert.equal(h.actual.loadingGlobJerarquia, false);
  assert.deepEqual(h.actual.globalesJerarquia, []);
});

// ── Alta de usuario SuperAdmin ───────────────────────────────────────────────
test('useUsuarioSuperAdminForm: una respuesta que llega con el diálogo cerrado no escribe en el formulario', async () => {
  const listar = aPedido();
  const { useUsuarioSuperAdminForm } = cargar(`${TENANT}/useUsuarioSuperAdminForm.ts`, {
    ...comunes(),
    '@/app/providers/AuthProvider': { useAuth: () => ({ token: null, user: null }) },
    '@/app/services/tenantUsuariosService': {
      getTenantsSuperAdmin: listar,
      filtrarTenantsSuperAdminDestinoRegistro: (t) => t,
      resolverTenantSuperAdminIdDesdeJwtScope: () => '',
    },
    '@/app/services/acceso/altaUsuarioTenant': {
      FORMULARIO_USUARIO_SUPERADMIN_VACIO: { tenantSuperAdminId: '' },
      tenantSuperAdminDesdeUrl: () => '',
      tenantSuperAdminIdDesdeToken: () => '',
    },
  });
  const h = await montar(useUsuarioSuperAdminForm, { ...propsAlta, diosUserExists: true });
  assert.equal(h.actual.loadingPublicTenants, true);
  await h.actualizar({ open: false });
  await h.actuar(() => listar.pendientes[0].resolve({ tenants: [{ _id: 'unico' }] }));
  assert.equal(h.actual.form.tenantSuperAdminId, '');
  assert.equal(h.actual.loadingPublicTenants, false);
  await h.actualizar({ open: true });
  await h.actuar(() => listar.pendientes[1].resolve({ tenants: [{ _id: 'unico' }] }));
  assert.equal(h.actual.form.tenantSuperAdminId, 'unico');
  assert.equal(h.actual.loadingPublicTenants, false);
});

// ── Alta directa RegisUsu ────────────────────────────────────────────────────
function regisUsu({ opciones, crear = async () => 'creado' }) {
  return cargar(`${TENANT}/useRegisUsuDirecto.ts`, {
    ...comunes(),
    '@/app/services/tenantUsuariosService': { obtenerOpcionesRegisUsu: opciones, crearRegisUsuDirecto: crear },
    '@/app/realtime/useGobernanzaRealtime': { useGobernanzaRealtime: nada },
  }).useRegisUsuDirecto;
}

test('useRegisUsuDirecto: que la pantalla recalcule `perfiles` no vuelve a pedir las opciones', async () => {
  const opciones = aPedido();
  const h = await montar(regisUsu({ opciones }), { open: true, onClose: nada, perfiles: [] });
  await h.actuar(() => opciones.pendientes[0].resolve({ perfilesSuperAdmin: [{ id: 'p1' }], roles: [] }));
  await h.actualizar({ perfiles: [{ id: 'x' }] });
  await h.actualizar({ perfiles: [{ id: 'y' }] });
  assert.equal(opciones.llamadas.length, 1, 'antes: una petición por cada render de la pantalla');
  assert.equal(h.actual.loadingOptions, false);
  // Reabrir sigue consultando, y si falla se usan los perfiles más recientes de la pantalla.
  await h.actualizar({ open: false });
  await h.actualizar({ open: true });
  await h.actuar(() => opciones.pendientes[1].reject(new Error('caído')));
  assert.deepEqual(h.actual.options, [{ id: 'y' }]);
});

test('useRegisUsuDirecto: un alta que termina tras cerrar y reabrir no cierra la apertura nueva', async () => {
  const crear = aPedido();
  const onClose = espia();
  const onCreated = espia();
  const h = await montar(regisUsu({ opciones: aPedido(), crear }), { open: true, onClose, onCreated, perfiles: [] });
  let envio;
  await h.actuar(() => { envio = h.actual.submit({ preventDefault: nada }); });
  await h.actualizar({ open: false });
  await h.actualizar({ open: true });
  await h.actuar(async () => { crear.pendientes[0].resolve('creado'); await envio; });
  assert.equal(onClose.llamadas.length, 0);
  assert.equal(onCreated.llamadas.length, 1, 'el alta sí se notifica');
  assert.equal(h.actual.saving, false);
});

// ── Listados que reutilizan datos 60 s: un fallo no cuenta como carga ────────
const listados = [
  {
    nombre: 'useRolesTg',
    ruta: `${TENANT}/useRolesTg.ts`,
    modulos: (leer) => ({
      '@/app/services/rolesTenantService': { cargarRolesTg: leer },
      '@/app/services/rolesTgFormulario': { FORMULARIO_ROL_TG_VACIO: {} },
    }),
    exito: { rolesGlobales: [], tenantSuperAdmins: [] },
  },
  {
    nombre: 'useUsuariosRolCorporativoListado',
    ruta: `${TENANT}/useUsuariosRolCorporativoListado.ts`,
    modulos: (leer) => ({
      '@/app/services/tenantUsuariosService': { listarUsuariosRolCorporativo: leer },
      '@/app/services/adminService': {},
      '@/app/modules/afiliado-permisos/api/marco.api': {},
      '@/app/realtime/useUserPresence': { useUserPresence: () => new Set() },
      '@/app/services/gobernanza/conteosGobernanza': { contarUsuariosEnLinea: () => 0 },
      '@/app/services/usuariosRolCorporativoVista': { contarPendientesSync: () => 0, filtrarUsuariosRolCorporativo: (u) => u },
    }),
    exito: { usuarios: [] },
  },
  {
    nombre: 'useUsuariosTenantJerarquiaListadoModal',
    ruta: `${TENANT}/useUsuariosTenantJerarquiaListadoModal.ts`,
    modulos: (leer) => ({
      '@/app/services/tenantUsuariosService': { getJerarquiaUsuarios: leer },
      '@/app/presentation/utils/jerarquiaUsuariosFlatten': { buildUsuariosSaTgTcDesdeJerarquia: () => ({ sa: [], tg: [], tc: [], meta: {} }) },
      '@/app/realtime/useUserPresence': { useUserPresence: () => new Set() },
      '@/app/presentation/components/admin/usuarios-tenant/hooks/usuariosTenantJerarquiaListadoModalTipos': { filtrarUsuarios: (u) => u },
    }),
    exito: {},
    props: (open) => ({ open }),
  },
];

for (const caso of listados) {
  test(`${caso.nombre}: tras un fallo, reabrir reintenta; tras un éxito reciente, no`, async () => {
    const leer = aPedido();
    const hook = cargar(caso.ruta, { ...comunes(), ...caso.modulos(leer) })[caso.nombre];
    const useCaso = caso.props ? hook : ({ open }) => hook(open);
    const h = await montar(useCaso, { open: true });
    const reabrir = async () => { await h.actualizar({ open: false }); await h.actualizar({ open: true }); };
    await h.actuar(() => leer.pendientes[0].reject(new Error('sin conexión')));
    await reabrir();
    assert.equal(leer.llamadas.length, 2);
    await h.actuar(() => leer.pendientes[1].resolve(caso.exito));
    await reabrir();
    assert.equal(leer.llamadas.length, 2);
    assert.equal(h.actual.loading, false);
  });
}

// ── Editor de acciones de un rol ─────────────────────────────────────────────
test('useAccionesRol: si la relectura falla no queda lista para guardar la selección descartada', async () => {
  const obtener = aPedido();
  const { useAccionesRol } = cargar(`${TENANT}/useAccionesRol.ts`, {
    ...comunes(),
    '@/app/services/rolesTenantService': { obtenerAccionesRol: obtener, guardarAccionesRol: async () => {} },
    '@/app/realtime/useEventoRealtime': { useEventoRealtime: nada },
  });
  const h = await montar(() => useAccionesRol('roles', 'r1'));
  await h.actuar(() => h.actual.setOpen(true));
  await h.actuar(() => obtener.pendientes[0].resolve({ catalogo: [{ id: 'a' }], acciones: [] }));
  await h.actuar(() => h.actual.marcar('a', true));
  await h.actuar(() => h.actual.setOpen(false));
  await h.actuar(() => h.actual.setOpen(true));
  await h.actuar(() => obtener.pendientes[1].reject(new Error('sin conexión')));
  assert.deepEqual(h.actual.seleccion, []);
  assert.deepEqual(h.actual.catalogo, []);
  assert.equal(h.actual.error, 'sin conexión');
});

// ── Catálogo de roles globales ───────────────────────────────────────────────
test('useRolesGlobalesModal: un cambio que termina con el diálogo cerrado vence la caché', async () => {
  const listar = espia(async () => []);
  const crear = aPedido();
  const { useRolesGlobalesModal } = cargar('src/app/hooks/useRolesGlobalesModal.ts', {
    ...comunes(),
    '@/app/services/rolesTenantService': { listarRolesAdminConTimeout: listar, crearRolAdmin: crear },
    '@/app/utils/esDios': { esRolDiosExacto: () => false },
  });
  const h = await montar(({ open }) => useRolesGlobalesModal(open), { open: true });
  await h.actuar(() => h.actual.setNuevoRol('nuevo'));
  let creacion;
  await h.actuar(() => { creacion = h.actual.handleCrear(); });
  await h.actualizar({ open: false });
  await h.actuar(async () => { crear.pendientes[0].resolve(); await creacion; });
  assert.equal(listar.llamadas.length, 1, 'cerrado no se pide');
  await h.actualizar({ open: true });
  assert.equal(listar.llamadas.length, 2, 'al reabrir se relee y aparece el rol creado');
});

// ── Reglas de Tenant Global ──────────────────────────────────────────────────
test('useReglasTg: las reglas del tenant anterior no se pintan bajo el elegido', async () => {
  const reglas = aPedido();
  const { useReglasTg } = cargar(`${GOB}/reglas-tg/useReglasTg.ts`, {
    ...comunes(),
    '@/app/services/politicasRuntimeService': { fetchPoliticasRuntimeCatalogo: async () => [] },
    '@/app/realtime/dataRealtime': { GOBERNANZA_BROWSER_EVENT: 'gobernanza-prueba' },
    [`${P_GOB}/reglas-tg/reglasTgApi`]: {
      listarTenantGlobalesTg: async () => [{ id: 'A' }, { id: 'B' }],
      listarReglasTg: reglas,
      obtenerCatalogoTg: async () => null,
    },
  });
  const h = await montar(() => useReglasTg('desactivar'));
  await h.asentar();
  await h.actuar(() => h.actual.setTenantId('A'));
  await h.actuar(() => h.actual.setTenantId('B'));
  await h.actuar(() => reglas.pendientes[1].resolve([{ xReglaId: 'de-B' }]));
  await h.asentar();
  await h.actuar(() => reglas.pendientes[0].resolve([{ xReglaId: 'de-A' }]));
  await h.asentar();
  assert.deepEqual(h.actual.reglas, [{ xReglaId: 'de-B' }]);
  assert.equal(h.actual.reglaId, 'de-B');
});

// ── Menú operativo de un módulo ──────────────────────────────────────────────
test('useGobernanzaModuloMenu: al cambiar de ruta, la respuesta anterior no reemplaza el menú', async () => {
  const operativo = aPedido();
  const lista = (x) => x ?? [];
  const parametros = [new URLSearchParams(), nada];
  const S = '@/app/services/gobernanza/support';
  const C = '@/app/config/gobernanza/support';
  const { useGobernanzaModuloMenu } = cargar('src/app/hooks/gobernanza/support/useGobernanzaModuloMenu.ts', {
    ...comunes(),
    'react-router-dom': { useNavigate: () => nada, useLocation: () => ({ pathname: '/admin/x' }), useSearchParams: () => parametros },
    [`${C}/gobernanzaModuloConfig`]: { GOBERNANZA_MODULO_ACTION_QUERY_DEFAULT: 'accion', gobernanzaModuloOperativoStub: (slug) => ({ slug }) },
    [`${C}/gobernanzaModulosCatalog`]: { getGobernanzaModuloCatalogoLocal: () => null, normalizeGobernanzaModuloSlug: (s) => s },
    [`${S}/gobernanzaActionIds`]: {
      GOBERNANZA_GENERIC_ACTION_IDS: new Set(), normalizarGobernanzaMenuAcciones: lista,
      normalizarGobernanzaMenuPath: (p) => String(p ?? ''), resolverGobernanzaEndpointId: () => '',
    },
    [`${S}/gobernanzaEndpointCatalog`]: { ENDPOINTS_BY_ID: {} },
    [`${S}/gobernanzaModuloAlcance`]: { filtrarConfigsConAlcancesParametrizados: lista },
    [`${S}/gobernanzaModuloMenuMappers`]: {
      accionMenuToEndpointSpec: (a) => ({ id: a.id }), accionToEndpointSpecMinimo: (a) => ({ id: a.id }),
      buildAccionesFromConfigsClient: lista, buildAccionesHubDesdeConfigsClient: lista,
      endpointSpecCatalogoSinFieldsSiComponente: (e) => e, endpointSpecParaFormulario: () => null,
      enriquecerAccionesDesdeConfigs: lista, esAccionMenuFormulario: () => false, resolverConfigActivaPorMenuPath: () => null,
    },
    [`${S}/gobernanzaModuloMenuUi`]: { buildGobernanzaAccionesGridFromEndpoints: () => [], buildGobernanzaMenuTabsFromEndpoints: () => [] },
    [`${S}/gobernanzaModuloService`]: { fetchGobernanzaModuloConfigs: async () => ({ configs: [] }), fetchGobernanzaModuloOperativo: operativo },
    [`${S}/gobernanzaModuloTipoDefaults`]: { canonicalGobernanzaTipoSection: (s) => s ?? '' },
    [`${S}/gobernanzaSeleccionAccion`]: { resolverSeleccionAccionGobernanza: () => '' },
  });
  const h = await montar(useGobernanzaModuloMenu, { moduloSlug: 'tenant', menuPath: '/uno' });
  await h.actualizar({ menuPath: '/dos' });
  await h.actuar(() => operativo.pendientes[1].resolve({ acciones: [{ id: 'dos' }] }));
  await h.actuar(() => operativo.pendientes[0].resolve({ acciones: [{ id: 'uno' }] }));
  await h.asentar();
  assert.deepEqual(h.actual.menuAcciones, [{ id: 'dos' }]);
  assert.equal(h.actual.menuLoading, false);
});

// ── Modal «parametrizar módulo» ──────────────────────────────────────────────
function parametrizar() {
  const detalle = aPedido();
  const tipos = aPedido();
  const vacio = () => [];
  const rutas = { rutas: [], sugerida: null, ayuda: null, loading: false, refresh: async () => {} };
  const { useGobernanzaModuloParametrizar } = cargar(`${GOB}/useGobernanzaModuloParametrizar.ts`, {
    ...comunes(),
    [`${P_GOB}/gobernanzaModulosCatalog`]: { getGobernanzaModuloCatalogoLocal: () => null },
    [`${P_GOB}/gobernanzaModuloSeedPayload`]: {},
    [`${P_GOB}/gobernanzaModuloService`]: {
      fetchGobernanzaAccionesCatalogo: async () => [],
      fetchGobernanzaModuloConfigs: async () => ({ configs: [] }),
      fetchGobernanzaModuloMenu: async () => ({}),
      fetchGobernanzaModuloFormularioDetalle: detalle,
      fetchGobernanzaModuloTipos: tipos,
    },
    [`${P_GOB}/gobernanzaModuloParametrizarOpciones`]: {
      accionesCatalogDesdeAccionesApi: vacio, accionesCatalogDesdeConfig: vacio, buildAccionesCatalogoDinamico: vacio,
      buildAccionesOpciones: vacio, buildAccionesPublicablesParametrizar: vacio, buildTiposModuloOpciones: vacio,
      filtrarAccionesPorTipo: vacio, filtrarAccionesPorContextoOperativo: vacio, resolverConfigPorRuta: () => null,
    },
    [`${P_GOB}/gobernanzaActionIds`]: {
      normalizarGobernanzaMenuPath: (p) => String(p ?? ''),
      normalizarGobernanzaRutaId: (v) => String(v ?? ''),
      normalizarGobernanzaTipoId: (v) => String(v ?? ''),
    },
    [`${P_GOB}/useGobernanzaModuloRutasOpciones`]: { useGobernanzaModuloRutasOpciones: () => rutas },
    [`${P_GOB}/gobernanzaModuloTipoDefaults`]: {
      canonicalGobernanzaTipoSection: (s) => s ?? '', esSectionSlugValido: Boolean,
      resolverTipoSectionFiltroInicial: () => 'permisos', sectionDesdeComponente: () => '',
    },
    [`${P_GOB}/moduloParametrizar/reglasModuloParametrizar`]: {
      componenteDelFormulario: () => null, elegirConfigPrincipal: () => null, publicadasDesdeConfig: vacio,
      rutaIdDesdeConfig: () => '', rutaIdDesdePath: () => '',
    },
    [`${P_GOB}/moduloParametrizar/useGuardadoModuloParametrizar`]: { useGuardadoModuloParametrizar: () => ({}) },
    [`${P_GOB}/moduloParametrizar/useSeleccionConfigModuloParametrizar`]: { CONFIG_NUEVO: '__nuevo__', useSeleccionConfigModuloParametrizar: () => ({}) },
    [`${P_GOB}/moduloParametrizar/useVistaPreviaModuloParametrizar`]: { useVistaPreviaModuloParametrizar: () => ({}) },
  });
  return { useGobernanzaModuloParametrizar, detalle, tipos };
}

test('useGobernanzaModuloParametrizar: el formulario de la ruta anterior no reemplaza al de la elegida', async () => {
  const { useGobernanzaModuloParametrizar, detalle } = parametrizar();
  const h = await montar(useGobernanzaModuloParametrizar, { moduloSlug: 'tenant', open: true });
  await h.actuar(() => h.actual.setRutaId('r1'));
  await h.actuar(() => h.actual.setRutaId('r2'));
  await h.actuar(() => detalle.pendientes[1].resolve({ component: 'DeR2' }));
  await h.actuar(() => detalle.pendientes[0].resolve({ component: 'DeR1' }));
  assert.equal(h.actual.formularioDetalle.component, 'DeR2');
  assert.equal(h.actual.cargandoFormulario, false);
  // Sin ruta no queda ni el detalle ni el indicador de la petición pendiente.
  await h.actuar(() => h.actual.setRutaId('r3'));
  await h.actuar(() => h.actual.setRutaId(''));
  await h.actuar(() => detalle.pendientes[2].resolve({ component: 'DeR3' }));
  assert.equal(h.actual.formularioDetalle, null);
  assert.equal(h.actual.cargandoFormulario, false);
});

test('useGobernanzaModuloParametrizar: los tipos de la section anterior no pisan los de la elegida', async () => {
  const { useGobernanzaModuloParametrizar, tipos } = parametrizar();
  const h = await montar(useGobernanzaModuloParametrizar, { moduloSlug: 'tenant', open: true });
  await h.actuar(() => h.actual.seleccionarTipoSectionFiltro('reglas'));
  const ultima = tipos.pendientes.length - 1;
  await h.actuar(() => tipos.pendientes[ultima].resolve({ tipos: [{ id: 'de-reglas' }] }));
  await h.actuar(() => tipos.pendientes[0].resolve({ tipos: [{ id: 'de-permisos' }] }));
  assert.deepEqual(h.actual.moduloTipos, [{ id: 'de-reglas' }]);
  assert.equal(h.actual.tiposLoading, false);
});

// ── Árbol de recursos de una regla DIOS ──────────────────────────────────────
test('useDiosRecursosJerarquia: un árbol nuevo con los mismos módulos no reabre los cerrados; buscar sí', async () => {
  const { useDiosRecursosJerarquia } = cargar(`${GOB}/hooks/useDiosRecursosJerarquia.ts`, {
    '@/app/services/gobernanza/filtroRecursosJerarquia': {
      aplicarMarcaRecursos: () => [],
      filtrarArbolRecursos: (tree) => tree,
      filtrarRecursosPlanos: (filas) => filas,
    },
    [`${P_GOB}/gobernanzaEntityId`]: { gobernanzaEntityId: (x) => x.id },
  });
  const arbol = (...mods) => [{ id: 's', modulos: mods.map((id) => ({ id, formularios: [] })) }];
  const base = { flatFallback: [], seleccionados: [], onChangeSeleccion: nada, search: '' };
  const h = await montar(useDiosRecursosJerarquia, { ...base, tree: arbol('m1', 'm2') });
  await h.actuar(() => h.actual.toggleModuloExpanded('s::m1'));
  await h.actualizar({ tree: arbol('m1', 'm2') });
  assert.deepEqual([...h.actual.modulosAbiertos], ['s::m2']);
  await h.actualizar({ search: 'algo' });
  assert.deepEqual([...h.actual.modulosAbiertos], ['s::m1', 's::m2']);
  await h.actualizar({ tree: arbol('m1', 'm2', 'm3') });
  assert.equal(h.actual.modulosAbiertos.size, 3);
});
