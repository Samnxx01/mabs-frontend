// Publicidad: listado, formulario, vista previa y modal de inicio ante respuestas tardías o repetidas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';
import { cargarConImportMeta } from './helpers/cargarConImportMeta.mjs';

const BASE = 'src/app/presentation';
const PANEL = `${BASE}/pages/admin/hooks`;
const nada = () => {};
function pendientes() {
  const cola = [];
  const fn = espia(() => { const d = diferida(); cola.push(d); return d.promise; });
  fn.cola = cola;
  return fn;
}
const TIPOS = '@/app/presentation/pages/admin/hooks/publicidadPanelTipos';

// ── useListadoPublicidad ─────────────────────────────────────────────────────
test('Listado: la lectura en vivo anterior al guardado no pisa la recarga posterior', async () => {
  const getApi = pendientes();
  const vivo = {};
  const { useListadoPublicidad } = cargar(`${PANEL}/publicidad/useListadoPublicidad.ts`, {
    [TIPOS]: { LIST_URL: '/lista' },
    '@/app/services/admin/publicidadPanelService': { getApi },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: (_c, fn) => { vivo.avisar = fn; } },
  });
  const h = await montar(() => useListadoPublicidad(nada));
  await h.actuar(() => getApi.cola[0].resolve({ publicidades: [] }));
  await h.actuar(() => vivo.avisar());
  await h.actuar(() => { void h.actual.fetchData(); });
  await h.actuar(() => getApi.cola[2].resolve({ publicidades: [{ tittle: 'nueva' }] }));
  await h.actuar(() => getApi.cola[1].resolve({ publicidades: [{ tittle: 'vieja' }] }));
  assert.equal(h.actual.data[0].tittle, 'nueva');
  assert.equal(h.actual.loading, false);
});

// ── useOpcionesPublicidad ────────────────────────────────────────────────────
function opciones() {
  const catalogo = diferida();
  const { useOpcionesPublicidad } = cargar(`${PANEL}/publicidad/useOpcionesPublicidad.ts`, {
    [TIPOS]: {
      API_BASE_URL: '/api',
      mapPublicRouteCatalog: () => [],
      esFormularioOSubformulario: () => true,
      routeMatchesSearch: () => true,
      optionMatchesSearch: () => true,
      normalizeRoutePath: (p) => p,
    },
    '@/app/services/routeService': { getRouteCatalog: () => catalogo.promise },
    '@/app/services/inventarioService': { default: { obtenerFormulariosAutorizacionOpciones: async () => ({ formularios: [] }) } },
    '@/app/services/empleadoGlobalService': {
      getEmpleadoGlobalContext: async () => ({ tenantGlobales: [{ id: 'tg', label: 'TG' }] }),
      getTenantCorporativos: async () => [],
    },
    '@/app/services/admin/publicidadPanelService': { getSeguridadRutasListarRutasPublic: async () => ({ data: [] }) },
  });
  const useFormulario = () => {
    const [form, setForm] = useFormularioReal({ tenantSuperAdminId: '', tenantGlobalId: '', tenantCorporativoId: '', routeIds: [], routePaths: [] });
    return { form, setForm, ...useOpcionesPublicidad(form, setForm) };
  };
  return { catalogo, montar: () => montar(useFormulario) };
}
const { useState: useFormularioReal } = await import('react');
const registro = { tenantSuperAdminId: '', tenantGlobalId: 'tg', tenantCorporativoId: 'tc', routeIds: ['r1'], routePaths: ['/r1'] };

test('Alcance: editar antes de que carguen los catálogos no borra el alcance guardado', async () => {
  const caso = opciones();
  const h = await caso.montar();
  await h.actuar(() => h.actual.setForm(registro));
  assert.equal(h.actual.form.tenantGlobalId, 'tg');
  assert.deepEqual(h.actual.form.routeIds, ['r1']);
  await h.actuar(() => caso.catalogo.resolve([{ iud: 'r1', path: '/r1', name: 'R1' }]));
  await h.asentar();
  assert.equal(h.actual.form.tenantGlobalId, 'tg');
  assert.deepEqual(h.actual.form.routeIds, ['r1']);
  // Ya cargados, una selección que no está permitida se sigue limpiando.
  await h.actuar(() => h.actual.setForm({ ...registro, routeIds: ['ajena'], tenantGlobalId: 'otro' }));
  assert.equal(h.actual.form.tenantGlobalId, '');
  assert.deepEqual(h.actual.form.routeIds, []);
});

test('Alcance: si los catálogos fallan, editar no vacía el alcance del registro', async () => {
  const caso = opciones();
  const h = await caso.montar();
  await h.actuar(() => caso.catalogo.reject(new Error('sin red')));
  await h.asentar();
  await h.actuar(() => h.actual.setForm(registro));
  assert.equal(h.actual.form.tenantGlobalId, 'tg');
  assert.deepEqual(h.actual.form.routePaths, ['/r1']);
});

// ── useAccionesPublicidad + useOrdenSugerido ─────────────────────────────────
function acciones() {
  const base = avisosSimulados();
  const renombrar = pendientes();
  const borrar = pendientes();
  const vacio = { tittle: '', etiqueta: '', prioridad: '0', seccionPath: '' };
  const tipos = {
    emptyForm: vacio,
    stripHtml: (v) => v || '',
    getPublicidadId: (p) => p.iud,
    SAVE_URL: '', UPDATE_URL: () => '', DELETE_URL: () => '', appendPublicidadFields: nada,
  };
  const modulos = {
    ...base.modulos,
    [TIPOS]: tipos,
    '@/app/utils/alertasTransaccion': { abrirAlerta: () => 1, cerrarAlerta: nada },
    '@/app/services/contenidoDestacadoService': {
      renombrarEtiquetaPublicidad: renombrar, listarEtiquetasPublicidad: async () => [], getPublicidadImageUrls: () => [],
    },
    '@/app/services/admin/publicidadPanelService': { deleteApi: borrar, putApi: nada, postApi: nada, putApi2: nada },
    [`@/app/presentation/pages/admin/hooks/publicidad/publicidadPanelPayload`]: {
      construirCuerpoPublicidad: async () => null,
      formularioDesdeRegistro: (p) => ({ ...vacio, etiqueta: p.etiqueta, prioridad: '1' }),
    },
  };
  const { useAccionesPublicidad } = cargar(`${PANEL}/publicidad/useAccionesPublicidad.ts`, modulos, {
    window: { prompt: () => 'renombrada', confirm: () => true },
  });
  const { useOrdenSugerido } = cargar(`${PANEL}/publicidad/useOrdenSugerido.ts`, {});
  const data = [{ iud: 'p1', prioridad: 4 }];
  const usePanel = () => {
    const [form, setForm] = useFormularioReal(vacio);
    const [editandoId, setEditandoId] = useFormularioReal('');
    const [prioridadTocada, setPrioridadTocada] = useFormularioReal(false);
    useOrdenSugerido({ data, form, setForm, editandoId, prioridadTocada });
    const resto = useAccionesPublicidad({
      form, setForm, editandoId, setEditandoId, setImagenesActuales: nada, setEtiquetaNueva: nada, setPrioridadTocada,
      setFormularioAbierto: nada, etiquetasExistentes: [], setEtiquetasServidor: nada, setError: nada, setSuccess: nada,
      fetchData: async () => {},
    });
    return { ...resto, form, setForm, setPrioridadTocada };
  };
  return { renombrar, borrar, montar: () => montar(usePanel) };
}

test('Nuevo: el orden sugerido se aplica también después de haber editado o escrito uno a mano', async () => {
  const h = await acciones().montar();
  assert.equal(h.actual.form.prioridad, '5');
  await h.actuar(() => h.actual.abrirNuevo());
  assert.equal(h.actual.form.prioridad, '5');
  await h.actuar(() => { h.actual.setPrioridadTocada(true); h.actual.setForm((f) => ({ ...f, prioridad: '9' })); });
  assert.equal(h.actual.form.prioridad, '9', 'lo que escribe el usuario se respeta');
  await h.actuar(() => h.actual.abrirNuevo());
  assert.equal(h.actual.form.prioridad, '5');
});

test('Renombrar etiqueta: la respuesta tardía no cambia la etiqueta de otro registro abierto', async () => {
  const caso = acciones();
  const h = await caso.montar();
  await h.actuar(() => h.actual.editarRegistro({ iud: 'p1', etiqueta: 'vieja' }));
  await h.actuar(() => { void h.actual.handleRenombrarEtiqueta(); });
  await h.actuar(() => h.actual.cancelarEdicion());
  await h.actuar(() => h.actual.editarRegistro({ iud: 'p2', etiqueta: 'distinta' }));
  await h.actuar(() => caso.renombrar.cola[0].resolve({}));
  assert.equal(h.actual.form.etiqueta, 'distinta');
});

test('Eliminar: el mismo registro no se borra dos veces mientras otro borrado está en curso', async () => {
  const caso = acciones();
  const h = await caso.montar();
  const borrar = (iud) => h.actuar(() => { void h.actual.handleEliminar({ iud }); });
  await borrar('a');
  await borrar('b');
  await borrar('a');
  assert.equal(caso.borrar.llamadas.length, 2);
  await h.actuar(() => caso.borrar.cola[0].resolve({}));
  await h.asentar();
  assert.equal(h.actual.eliminandoId, 'b', 'el borrado que sigue en curso mantiene su indicador');
});

// ── useVistaPreviaPublicidad ─────────────────────────────────────────────────
test('Vista previa: la respuesta tardía del registro anterior no se muestra en el actual', async () => {
  const obtener = pendientes();
  const { useVistaPreviaPublicidad } = cargar(`${BASE}/components/admin/hooks/useVistaPreviaPublicidad.ts`, {
    '@/app/services/contenidoDestacadoService': { obtenerPublicidadModalActiva: obtener },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: nada },
  });
  const h = await montar(({ open, target }) => useVistaPreviaPublicidad(open, target), { open: true, target: { etiqueta: 'a' } });
  await h.actualizar({ open: false, target: null });
  await h.actualizar({ open: true, target: { etiqueta: 'b' } });
  await h.actuar(() => obtener.cola[1].resolve({ tittle: 'B' }));
  await h.actuar(() => obtener.cola[0].resolve({ tittle: 'A' }));
  assert.equal(h.actual.publicidad.tittle, 'B');
  assert.equal(h.actual.loading, false);
  await h.actualizar({ target: { etiqueta: 'c' } });
  assert.equal(h.actual.publicidad, null, 'al cambiar de destino no queda el contenido anterior');
});

// ── useModalInicio ───────────────────────────────────────────────────────────
function modalInicio() {
  const aviso = avisosSimulados();
  const crear = pendientes();
  const lectores = [];
  globalThis.FileReader = class { readAsDataURL(file) { lectores.push(() => this.onload({ target: { result: `data:${file.name}` } })); } };
  const { useModalInicio } = cargarConImportMeta(`${PANEL}/useModalInicio.ts`, {
    ...aviso.modulos,
    './useListadoModalPost': { useListadoModalPost: () => ({ filas: [], recargar: nada, cargando: false, controles: {} }) },
    '@/app/services/admin/modalInicioService': { postParametrizableGuardarContenidoPost: crear },
    '@/app/services/admin/modalInicioUtil': {
      FORMULARIO_PUBLICIDAD_VACIO: { titulo: '', file: null, filePreview: null },
      TIPOS_ARCHIVO_PUBLICIDAD: ['image/png'],
      adaptarPublicidad: (p) => p,
      construirFormDataPublicidad: () => ({}),
      formularioDesdePublicidad: (p) => p,
      validarPublicidad: () => '',
    },
  });
  return { crear, lectores, montar: () => montar(useModalInicio) };
}
const elegir = (name) => ({ target: { files: [{ name, type: 'image/png' }] } });

test('Modal de inicio: el guardado que termina tarde no cierra el diálogo abierto después', async () => {
  const caso = modalInicio();
  const h = await caso.montar();
  await h.actuar(() => h.actual.handleAdd());
  await h.actuar(() => { void h.actual.handleSubmit({ preventDefault: nada }); });
  await h.actuar(() => h.actual.handleClose());
  await h.actuar(() => h.actual.handleAdd());
  await h.actuar(() => caso.crear.cola[0].resolve({}));
  assert.equal(h.actual.openDialog, true);
  assert.equal(h.actual.isSubmitting, false);
});

test('Modal de inicio: un archivo que termina de leerse tarde no reemplaza al elegido ni entra en otro formulario', async () => {
  const caso = modalInicio();
  const h = await caso.montar();
  await h.actuar(() => h.actual.handleAdd());
  await h.actuar(() => h.actual.handleFileChange(elegir('grande')));
  await h.actuar(() => h.actual.handleFileChange(elegir('chica')));
  await h.actuar(() => caso.lectores[1]());
  await h.actuar(() => caso.lectores[0]());
  assert.equal(h.actual.formData.filePreview, 'data:chica');
  await h.actuar(() => h.actual.handleFileChange(elegir('otra')));
  await h.actuar(() => h.actual.handleClose());
  await h.actuar(() => h.actual.handleAdd());
  await h.actuar(() => caso.lectores[2]());
  assert.equal(h.actual.formData.filePreview, null);
});

// ── useAffiliateBanner ───────────────────────────────────────────────────────
test('Banner: una imagen fallida no oculta la imagen del contenido que llega después', async () => {
  const consultar = pendientes();
  const vivo = {};
  const { useAffiliateBanner } = cargar('src/app/hooks/contenido/useAffiliateBanner.ts', {
    ...avisosSimulados().modulos,
    'react-router-dom': { useNavigate: () => nada, useLocation: () => ({ pathname: '/' }), useSearchParams: () => [new URLSearchParams()] },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: (_c, fn) => { vivo.avisar = fn; } },
    '@/app/router/navegacionPrivada': { getNavigationSearch: () => '' },
    '@/app/utils/espacioBanner': { bannerEstabaVacio: () => false, recordarBannerVacio: nada },
    '@/app/services/publicAttributionParams': { resolvePublicAttributionContext: () => ({}) },
    '@/app/services/referralAttributionService': { resolverAccesoUnirmePipelineA: nada },
    '@/app/services/affiliateBannerService': { consultarBannerAfiliados: consultar, mismaRuta: nada, rutaFinalAcceso: nada },
    '@/app/utils/sanitizeRichText': { sanitizeRichText: (v) => v, richTextToPlain: (v) => v },
  });
  const h = await montar(() => useAffiliateBanner({}));
  await h.actuar(() => consultar.cola[0].resolve({ tituloHtml: 't', imagen: '/rota.png' }));
  await h.actuar(() => h.actual.marcarImagenFallida());
  assert.equal(h.actual.hayImagen, false);
  await h.actuar(() => vivo.avisar());
  await h.actuar(() => consultar.cola[1].resolve({ tituloHtml: 't', imagen: '/buena.png' }));
  assert.equal(h.actual.hayImagen, true);
});
