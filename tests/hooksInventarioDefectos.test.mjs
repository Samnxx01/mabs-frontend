// Defectos corregidos en los hooks de inventario y compras: respuestas tardías, reinicios por identidad de las props,
// avisos de fallo tras una operación ya registrada y peticiones repetidas. React real, sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const PAGINAS = 'src/app/presentation/pages/admin';
const COMPONENTES = `${PAGINAS}/components/hooks`;
const PANTALLA = 'src/app/hooks/inventario/pantalla';
const nada = () => {};
const id = (letra) => letra.repeat(24);

/** Como `avisosSimulados`, con los avisos de progreso (`loading`/`update`/`dismiss`) que usan estos hooks. */
function avisos() {
  const lista = [];
  const toast = Object.fromEntries(['success', 'error', 'info', 'warning', 'warn']
    .map((tipo) => [tipo, (mensaje) => { lista.push([tipo, String(mensaje)]); return lista.length; }]));
  toast.loading = (mensaje) => { lista.push(['loading', String(mensaje)]); return lista.length; };
  toast.update = (_id, opciones) => { lista.push([opciones.type ?? 'update', String(opciones.render)]); };
  toast.dismiss = nada;
  return { lista, modulos: { 'react-toastify': { toast }, sonner: { toast } } };
}

/** Servicio simulado: cada método anota sus argumentos y responde con lo indicado (o lista vacía). */
function servicio(respuestas = {}) {
  const llamadas = [];
  const proxy = new Proxy({}, {
    get: (_, nombre) => (nombre === '__esModule' || nombre === 'then' ? undefined : (...args) => {
      llamadas.push([nombre, ...args]);
      return respuestas[nombre] ? respuestas[nombre](...args) : Promise.resolve([]);
    }),
  });
  const de = (nombre) => llamadas.filter(([n]) => n === nombre);
  return { llamadas, de, modulo: { default: proxy, inventarioService: proxy } };
}

/** Cola de respuestas que la prueba resuelve en el orden que quiera. */
function cola() {
  const pendientes = [];
  return { pendientes, pedir: () => { const d = diferida(); pendientes.push(d); return d.promise; } };
}

// ── Formularios autorizados por tenant ───────────────────────────────────────
const cargarFormularios = (inventario) => cargar(`${COMPONENTES}/useInventarioFormulariosTenantModal.ts`, {
  ...avisos().modulos,
  '@/app/services/inventarioService': inventario.modulo,
}).useInventarioFormulariosTenantModal;
const opciones = (rutaId) => ({ formularios: [{ id: rutaId, name: 'Ruta', path: '/inventario/x' }], policy: { esDios: true } });

test('formularios tenant: una lista de módulos nueva con el mismo contenido no recarga ni borra la selección', async () => {
  const inventario = servicio({ obtenerFormulariosAutorizacionOpciones: async () => opciones(id('a')) });
  const modulos = () => [{ tab: 'stock', title: 'Stock', path: '/inventario/stock' }];
  const h = await montar(cargarFormularios(inventario), { openParametrizacion: true, modules: modulos() });
  await h.asentar();
  await h.actuar(() => h.actual.setSelectedRutas({ [id('a')]: true }));
  await h.actualizar({ modules: modulos() });
  await h.asentar();
  assert.equal(inventario.de('obtenerFormulariosAutorizacionOpciones').length, 1);
  assert.deepEqual(h.actual.selectedRutas, { [id('a')]: true });
});

test('formularios tenant: la respuesta atrasada de otra tarjeta no pisa el catálogo actual', async () => {
  const red = cola();
  const inventario = servicio({ obtenerFormulariosAutorizacionOpciones: red.pedir });
  const h = await montar(cargarFormularios(inventario), {
    openParametrizacion: true, modules: [], focusTarjeta: { catalogPath: '', tenantSuperAdminId: id('1') },
  });
  await h.actualizar({ focusTarjeta: { catalogPath: '', tenantSuperAdminId: id('2') } });
  await h.actuar(() => red.pendientes[1].resolve(opciones(id('b'))));
  await h.asentar();
  await h.actuar(() => red.pendientes[0].resolve(opciones(id('a'))));
  await h.asentar();
  assert.deepEqual(h.actual.rows.map((r) => r.id), [id('b')]);
});

// ── Detalle de orden de compra ───────────────────────────────────────────────
function detalles(respuestas) {
  const inventario = servicio(respuestas);
  const { useInventarioOrdenCompraDetalles } = cargar(`${COMPONENTES}/useInventarioOrdenCompraDetalles.ts`, {
    ...avisos().modulos,
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/presentation/pages/admin/utils/ordenCompraIdUtils': { getOrdenCompraId: (o) => o?._id ?? '' },
    '@/app/services/inventario/desgloseCompra': { resumenOrden: () => null },
    '@/app/presentation/pages/admin/utils/estadoOrdenCompraUi': { puedeConfirmarOrdenCompra: () => true },
  });
  return useInventarioOrdenCompraDetalles;
}
const orden = (letra, extra = {}) => ({ _id: letra, numeroOrden: letra, estado: 'BORRADOR', items: [], ...extra });

test('detalle de orden: la respuesta atrasada de la orden anterior no se muestra en la nueva', async () => {
  const red = cola();
  const h = await montar(detalles({ obtenerOrdenCompra: red.pedir }), { open: true, ordenProp: orden('A'), estadosOrden: [], onOpenChange: nada });
  await h.actualizar({ ordenProp: orden('B') });
  await h.actuar(() => red.pendientes[1].resolve(orden('B', { concepto: 'detalle B' })));
  await h.actuar(() => red.pendientes[0].resolve(orden('A', { concepto: 'detalle A' })));
  await h.asentar();
  assert.equal(h.actual.orden._id, 'B');
  assert.equal(h.actual.cargandoDetalle, false);
});

test('detalle de orden: confirmar en segundo plano no sustituye la orden que se abrió después', async () => {
  const confirmacion = diferida();
  const h = await montar(detalles({
    obtenerOrdenCompra: async (ordenId) => orden(ordenId),
    confirmarOrdenCompra: () => confirmacion.promise,
  }), { open: true, ordenProp: orden('A'), estadosOrden: [], onOpenChange: nada });
  await h.asentar();
  let tarea;
  await h.actuar(() => { tarea = h.actual.confirmarOrden(); });
  await h.actualizar({ ordenProp: orden('B') });
  await h.actuar(async () => { confirmacion.resolve({ orden: orden('A') }); await tarea; });
  assert.equal(h.actual.orden._id, 'B');
});

// ── Responsabilidades fiscales del proveedor ─────────────────────────────────
test('responsabilidades: las del proveedor anterior no aparecen marcadas en el siguiente', async () => {
  const red = cola();
  const inventario = servicio({ listarResponsabilidadesProveedor: red.pedir });
  const { useProveedorResponsabilidades } = cargar(`${COMPONENTES}/useProveedorResponsabilidades.ts`, {
    ...avisos().modulos,
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/services/reglasContablesService': servicio().modulo,
  });
  const h = await montar(useProveedorResponsabilidades, { open: true, proveedor: { _id: 'p1' }, onOpenChange: nada });
  await h.actualizar({ proveedor: { _id: 'p2' } });
  await h.actuar(() => red.pendientes[1].resolve([{ responsabilidadCodigo: 'O-15' }]));
  await h.actuar(() => red.pendientes[0].resolve([{ responsabilidadCodigo: 'O-13' }]));
  await h.asentar();
  assert.deepEqual(h.actual.seleccion, ['O-15']);
});

// ── Vista del comprobante y reporte kardex ───────────────────────────────────
const comprobante = (numero) => ({ numeroRecepcion: numero, estado: 'PENDIENTE_APROBACION', items: [{ sku: 'S', bodega: 'B', cantidadRecibida: 2 }] });
const vistas = [
  {
    nombre: 'useInventarioComprobanteEntradaVistaModal',
    extras: { '@/app/presentation/pages/admin/utils/ordenCompraLineaCalculo': { subtotalLineaComprobanteEntrada: () => 0 } },
  },
  {
    nombre: 'useInventarioReporteKardexModal',
    extras: {
      '@/app/presentation/pages/admin/utils/inventarioReporteKardexExport': {},
      '@/lib/print/printDocument': { resolveCorporateNameFromSession: () => '' },
    },
  },
];
for (const { nombre, extras } of vistas) {
  test(`${nombre}: un onOpenChange nuevo en cada repintado del padre no vuelve a pedir el comprobante`, async () => {
    const inventario = servicio({ obtenerDetalleComprobanteEntrada: async () => comprobante('REC-1') });
    const hook = cargar(`${COMPONENTES}/${nombre}.ts`, {
      ...avisos().modulos, '@/app/services/inventarioService': inventario.modulo, ...extras,
    })[nombre];
    const h = await montar(hook, { open: true, recepcionId: 'r1', onOpenChange: () => {} });
    await h.asentar();
    for (let i = 0; i < 3; i += 1) await h.actualizar({ onOpenChange: () => {} });
    await h.asentar();
    assert.equal(inventario.de('obtenerDetalleComprobanteEntrada').length, 1);
  });
}

test('vista del comprobante: si la carga falla se cierra con el onOpenChange vigente', async () => {
  const red = cola();
  const inventario = servicio({ obtenerDetalleComprobanteEntrada: red.pedir });
  const { useInventarioComprobanteEntradaVistaModal } = cargar(`${COMPONENTES}/useInventarioComprobanteEntradaVistaModal.ts`, {
    ...avisos().modulos, '@/app/services/inventarioService': inventario.modulo, ...vistas[0].extras,
  });
  const viejo = espia(); const vigente = espia();
  const h = await montar(useInventarioComprobanteEntradaVistaModal, { open: true, recepcionId: 'r1', onOpenChange: viejo });
  await h.actualizar({ onOpenChange: vigente });
  const error = console.error; console.error = nada;
  try {
    await h.actuar(() => red.pendientes.at(-1).reject(new Error('sin permiso')));
    await h.asentar();
  } finally { console.error = error; }
  assert.deepEqual(vigente.llamadas, [[false]]);
});

test('vista del comprobante: la relectura tras guardar no pisa el comprobante que se abrió después', async () => {
  const guardado = diferida();
  const inventario = servicio({
    obtenerDetalleComprobanteEntrada: async (recepcionId) => comprobante(recepcionId),
    actualizarComprobanteEntradaPendiente: () => guardado.promise,
  });
  const { useInventarioComprobanteEntradaVistaModal } = cargar(`${COMPONENTES}/useInventarioComprobanteEntradaVistaModal.ts`, {
    ...avisos().modulos, '@/app/services/inventarioService': inventario.modulo, ...vistas[0].extras,
  });
  const h = await montar(useInventarioComprobanteEntradaVistaModal, { open: true, recepcionId: 'r1', onOpenChange: nada });
  await h.asentar();
  let tarea;
  await h.actuar(() => { tarea = h.actual.guardarEdicion(); });
  await h.actualizar({ recepcionId: 'r2' });
  await h.asentar();
  await h.actuar(async () => { guardado.resolve({}); await tarea; });
  assert.equal(h.actual.detalle.numeroRecepcion, 'r2');
});

// ── Formulario de orden de compra ────────────────────────────────────────────
function modalOrden({ inventario = servicio(), reglas = servicio() } = {}) {
  const { useInventarioOrdenCompraModal } = cargar(`${COMPONENTES}/useInventarioOrdenCompraModal.ts`, {
    ...avisos().modulos,
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/services/reglasContablesService': reglas.modulo,
  });
  return useInventarioOrdenCompraModal;
}
const propsOrden = (cambios = {}) => ({ open: true, onOpenChange: nada, proveedores: [], bodegas: [], productos: [], onCreated: nada, ...cambios });

test('orden de compra: refrescar las bodegas no borra lo digitado y completa las líneas sin bodega', async () => {
  const h = await montar(modalOrden(), propsOrden());
  await h.actuar(() => { h.actual.setConcepto('Compra mensual'); h.actual.updateLine(h.actual.lines[0].id, { sku: 'ABC' }); });
  await h.actualizar({ bodegas: [{ nombre: 'Principal' }] });
  assert.equal(h.actual.concepto, 'Compra mensual');
  assert.equal(h.actual.lines[0].sku, 'ABC');
  assert.equal(h.actual.lines[0].bodega, 'Principal');
  await h.actualizar({ bodegas: [{ nombre: 'Principal' }] });
  assert.equal(h.actual.concepto, 'Compra mensual');
});

test('orden de compra: la tarifa atrasada del proveedor anterior no sobrescribe la del actual', async () => {
  const red = cola();
  const h = await montar(modalOrden({ reglas: servicio({ obtenerTarifaAplicable: red.pedir }) }), propsOrden());
  await h.actuar(() => h.actual.cambiarProveedor('p1'));
  await h.actuar(() => h.actual.cambiarProveedor('p2'));
  await h.actuar(() => red.pendientes[1].resolve({ tarifa: 5, codigo: 'IVA5' }));
  await h.actuar(() => red.pendientes[0].resolve({ tarifa: 19, codigo: 'IVA19' }));
  await h.asentar();
  assert.equal(h.actual.lines[0].codigoReglaImpuesto, 'IVA5');
});

// ── Estados y flujo por tipo de movimiento ───────────────────────────────────
const estado = (codigo, extra = {}) => ({ _id: codigo, codigo, nombre: codigo, activo: true, orden: 0, ...extra });
function modalEstados(inventario) {
  return cargar(`${COMPONENTES}/useInventarioEstadoOrdenCompraConfigModal.ts`, {
    ...avisos().modulos, '@/app/services/inventarioService': inventario.modulo,
  }).useInventarioEstadoOrdenCompraConfigModal;
}
const propsEstados = { open: true, dominio: 'INVENTORY_LEDGER', onOpenChange: nada };

test('flujo por tipo: al reabrir, las relaciones se aplican aunque respondan antes que el catálogo', async () => {
  const red = cola();
  const inventario = servicio({
    listarTiposEstado: red.pedir,
    listarTiposMovimientoAdmin: async () => [{ _id: 't1', estado: true }],
    listarEstadosTipoMovimiento: async () => [{ tipoEstadoId: estado('APROBADO'), esInicial: true }],
  });
  const h = await montar(modalEstados(inventario), propsEstados);
  await h.actuar(() => red.pendientes[0].resolve([estado('APROBADO')]));
  await h.asentar();
  assert.equal(h.actual.rowsVisibles[0].esEstadoInicial, true);
  await h.actualizar({ open: false });
  await h.actualizar({ open: true });
  await h.asentar();
  await h.actuar(() => red.pendientes[1].resolve([estado('APROBADO')]));
  await h.asentar();
  assert.equal(h.actual.rowsVisibles[0].esEstadoInicial, true);
  assert.deepEqual([...h.actual.codigosRelacionados], ['APROBADO']);
});

test('flujo por tipo: al cambiar de tipo no se conservan los estados marcados del anterior', async () => {
  const red = cola();
  const inventario = servicio({
    listarTiposEstado: async () => [estado('APROBADO')],
    listarTiposMovimientoAdmin: async () => [{ _id: 't1', estado: true }, { _id: 't2', estado: true }],
    listarEstadosTipoMovimiento: red.pedir,
  });
  const h = await montar(modalEstados(inventario), propsEstados);
  await h.asentar();
  await h.actuar(() => red.pendientes[0].resolve([{ tipoEstadoId: estado('APROBADO') }]));
  await h.asentar();
  await h.actuar(() => h.actual.setTipoMovimientoId('t2'));
  assert.deepEqual([...h.actual.codigosRelacionados], []);
});

// ── Parámetros del comprobante de entrada ────────────────────────────────────
function modalParametros(inventario) {
  const lista = avisos();
  const { useInventarioComprobanteEntradaParamModal } = cargar(`${COMPONENTES}/useInventarioComprobanteEntradaParamModal.ts`, {
    ...lista.modulos,
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/services/inventario/documentoSoporteNumeracion': { nextDocNumero: () => ({ numero: 'REC-000001' }) },
    '@/app/presentation/pages/admin/utils/ordenCompraIdUtils': { getOrdenCompraId: (o) => o?._id ?? '' },
    './inventarioComprobanteEntradaParamModalTipos': {
      buildRecepcionItems: () => [{}], ordenCompraTienePendienteRecepcion: () => true, ordenCompraEstaConfirmada: () => true,
      tiposCatalogoActivos: (x) => x, resolverTipoDocumentoDefault: () => 'RECEPCION_OC', numeroRecepcionParaOrden: () => '', consecutivoOrdenCompra: () => null,
    },
  });
  return { hook: useInventarioComprobanteEntradaParamModal, avisos: lista.lista };
}

test('parámetros del comprobante: reabrir no conserva la orden elegida la vez anterior', async () => {
  const { hook } = modalParametros(servicio({ listarDocumentosSoporte: async () => [{ codigo: 'RECEPCION_OC' }] }));
  const h = await montar(hook, { open: true, ordenesCompra: [{ _id: 'o1' }], onOpenChange: nada, onPreview: nada });
  await h.actuar(() => h.actual.elegirOrden('o1'));
  await h.actualizar({ open: false });
  await h.actualizar({ open: true });
  assert.equal(h.actual.values.ordenId, '');
});

test('parámetros del comprobante: si falla la relectura tras crear el borrador, se abre la vista previa sin avisar fallo', async () => {
  let lecturas = 0;
  const inventario = servicio({
    listarDocumentosSoporte: async () => { lecturas += 1; if (lecturas > 1) throw new Error('red'); return [{ codigo: 'RECEPCION_OC' }]; },
    obtenerOrdenCompra: async () => ({ _id: 'o1' }),
    registrarRecepcionOrdenCompra: async () => ({ recepcion: { numeroRecepcion: 'REC-000001' } }),
  });
  const { hook, avisos: lista } = modalParametros(inventario);
  const onPreview = espia();
  const h = await montar(hook, { open: true, ordenesCompra: [{ _id: 'o1' }], onOpenChange: nada, onPreview });
  await h.asentar();
  await h.actuar(() => h.actual.elegirOrden('o1'));
  const error = console.error; console.error = nada;
  try { await h.actuar(() => h.actual.generarComprobante()); } finally { console.error = error; }
  assert.equal(onPreview.llamadas.length, 1);
  assert.equal(lista.filter(([tipo]) => tipo === 'error').length, 0);
});

// ── Comprobantes contables ───────────────────────────────────────────────────
function comprobantesContables(inventario, productos = servicio()) {
  return cargar(`${COMPONENTES}/useConfigComprobante.ts`, {
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/services/productosService': productos.modulo,
  }).useConfigComprobante;
}

test('comprobantes contables: la respuesta atrasada del periodo anterior no pisa la tabla', async () => {
  const red = cola();
  const hook = comprobantesContables(servicio({ listarComprobantesContables: red.pedir }));
  const h = await montar(({ mes }) => hook({ anio: 2026, mes }), { mes: 1 });
  await h.actualizar({ mes: 2 });
  await h.actuar(() => red.pendientes[1].resolve({ data: ['febrero'] }));
  await h.actuar(() => red.pendientes[0].resolve({ data: ['enero'] }));
  await h.asentar();
  assert.deepEqual(h.actual.rows, ['febrero']);
});

test('comprobantes contables: lo digitado mientras cargan los catálogos no se borra al terminar', async () => {
  const productos = diferida();
  const hook = comprobantesContables(servicio({
    listarComprobantesContables: async () => ({ data: [] }),
    listarDocumentosSoporte: async () => [{ codigo: 'CC', activo: true }],
    previewSiguienteNumeroComprobante: async () => ({ siguienteFormateado: 'CC-1' }),
  }), servicio({ listarProductosAdmin: () => productos.promise }));
  const h = await montar(() => hook({ anio: 2026 }), {});
  await h.actuar(() => h.actual.setModalOpen(true));
  await h.actuar(() => h.actual.setForm((f) => ({ ...f, reason: 'ajuste de cierre' })));
  await h.actuar(() => productos.resolve([]));
  await h.asentar();
  assert.equal(h.actual.form.reason, 'ajuste de cierre');
  assert.equal(h.actual.form.documentoCodigo, 'CC');
  assert.equal(h.actual.siguientePreview, 'CC-1');
  await h.actuar(() => h.actual.setModalOpen(false));
  await h.actuar(() => h.actual.setModalOpen(true));
  assert.equal(h.actual.form.reason, '', 'al reabrir empieza en blanco');
});

// ── Stock y kardex ───────────────────────────────────────────────────────────
function stockKardex(inventario) {
  return cargar(`${PANTALLA}/useStockKardexPantalla.ts`, {
    ...avisos().modulos,
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/services/inventario/inventarioCalculosService': {
      buildResumenStockConsulta: (_filas, _filtro, bodega) => ({ bodega }), resolverStockKardexSku: nada,
    },
  }).useStockKardexPantalla;
}

test('stock: elegir bodega consulta con la bodega recién elegida, no con la anterior', async () => {
  const inventario = servicio();
  const h = await montar(stockKardex(inventario), {});
  await h.actuar(() => h.actual.handleStockSkuChange('ABC'));
  await h.actuar(() => h.actual.handleBodegaVistaStockChange('Norte'));
  await h.asentar();
  assert.equal(inventario.de('stockActual').at(-1)[1].bodega, 'Norte');
  assert.equal(inventario.de('listarKardex').at(-1)[1].bodega, 'Norte');
  assert.equal(h.actual.stockConsulta.bodega, 'Norte');
});

test('stock: la consulta atrasada de la bodega anterior no pisa la actual', async () => {
  const red = cola();
  const inventario = servicio({ stockActual: red.pedir });
  const h = await montar(stockKardex(inventario), {});
  await h.actuar(() => h.actual.handleBodegaVistaStockChange('Norte'));
  await h.actuar(() => h.actual.handleBodegaVistaStockChange('Sur'));
  await h.actuar(() => red.pendientes[1].resolve([{ bodega: 'Sur' }]));
  await h.actuar(() => red.pendientes[0].resolve([{ bodega: 'Norte' }]));
  await h.asentar();
  assert.deepEqual(h.actual.stockActual, [{ bodega: 'Sur' }]);
});

// ── Ajustes paginados ────────────────────────────────────────────────────────
test('ajustes: una carga atrasada entrega las filas de la petición más reciente', async () => {
  const red = cola();
  const { useAjustesPaginados } = cargar('src/app/hooks/inventario/useAjustesPaginados.ts', {
    '@/app/services/inventarioService': servicio({ listarAjustesPaginado: red.pedir }).modulo,
  });
  const h = await montar(useAjustesPaginados, {});
  let primera; let segunda;
  await h.actuar(() => { primera = h.actual.cargar('PENDIENTE'); });
  await h.actuar(() => { segunda = h.actual.cargar('APROBADO'); });
  await h.actuar(() => red.pendientes[1].resolve({ data: ['aprobado'], total: 1, pendientes: 0 }));
  await h.actuar(() => red.pendientes[0].resolve({ data: ['pendiente'], total: 1, pendientes: 1 }));
  await h.asentar();
  assert.deepEqual(await primera, ['aprobado']);
  assert.deepEqual(await segunda, ['aprobado']);
});

// ── Operación registrada cuya relectura falla ────────────────────────────────
const fallaRelectura = () => Promise.reject(new Error('red'));
const sinConsola = async (accion) => {
  const { error } = console; console.error = nada;
  try { await accion(); } finally { console.error = error; }
};

test('registrar movimiento: si falla la relectura, no se anuncia que el registro falló', async () => {
  const lista = avisos();
  const { useRegistroMovimientoPantalla } = cargar(`${PANTALLA}/useRegistroMovimientoPantalla.ts`, {
    ...lista.modulos,
    '@/app/services/inventarioService': servicio({ stockActual: fallaRelectura }).modulo,
    '@/app/services/inventario/inventarioFormulariosService': { movimientoInicial: {} },
    '@/app/services/inventario/inventarioMovimientosService': {
      prepararMovimientoInventario: () => ({ cantidad: 1, tipoSeleccionado: { naturaleza: 'SALIDA' } }),
      registrarMovimientoSimple: async () => ({ _id: 'm1' }),
      ErrorMovimientoInventario: class extends Error {},
    },
    '@/app/services/inventario/ordenCompraIdUtils': { getOrdenCompraId: nada },
    '@/app/utils/inventarioComprasMensajes': { FLUJO_COMPRAS_PASOS: {}, mensajeErrorComprasInventario: (_e, x) => x },
  });
  const opcionesPantalla = {
    movimientoForm: { sku: 'A', bodega: 'B' }, setMovimientoForm: nada, tiposMovimientoEntradaActivos: [],
    compras: { ordenesCompra: [], setOrdenesCompra: nada },
    comprobantes: { setComprobantesEntradaMov: nada }, stock: { setStockActual: nada, setKardex: nada },
  };
  const h = await montar(() => useRegistroMovimientoPantalla(opcionesPantalla), {});
  await sinConsola(() => h.actuar(() => h.actual.registrarMovimiento()));
  assert.deepEqual(lista.lista.map(([tipo]) => tipo), ['loading', 'success']);
});

test('aprobar ajuste: si falla la relectura de stock, se informa la aprobación', async () => {
  const lista = avisos();
  const { useAjustesPantalla } = cargar(`${PANTALLA}/useAjustesPantalla.ts`, {
    ...lista.modulos,
    '@/app/services/inventarioService': {
      ...servicio({ stockActual: fallaRelectura, aprobarAjuste: async () => ({ data: { _id: 'a1' } }) }).modulo,
      getAjusteInventarioId: (a) => a?._id,
    },
    '@/app/hooks/inventario/useAjustesPaginados': { useAjustesPaginados: () => ({ cargar: async () => [] }) },
    '@/app/services/inventario/inventarioCatalogosFormService': {},
    '@/app/services/inventario/inventarioFormulariosService': { ajusteInicial: {} },
  });
  const opcionesPantalla = { setSaving: nada, setStockActual: nada, setComprobantesEntradaMov: nada };
  const h = await montar(() => useAjustesPantalla(opcionesPantalla), {});
  await sinConsola(() => h.actuar(() => h.actual.cambiarEstadoAjuste({ _id: 'a1' }, 'aprobar')));
  assert.deepEqual(lista.lista.map(([tipo]) => tipo), ['success']);
});

test('confirmar comprobante: si falla la relectura de la lista, se informa la confirmación', async () => {
  const lista = avisos();
  const { useComprobantesEntradaPantalla } = cargar(`${PANTALLA}/useComprobantesEntradaPantalla.ts`, {
    ...lista.modulos,
    '@/app/services/inventarioService': servicio({
      confirmarRecepcionOrdenCompra: async () => ({ recepcion: { numeroRecepcion: 'REC-1' } }),
      listarComprobantesEntradaMovimientos: fallaRelectura,
    }).modulo,
    '@/app/utils/inventarioComprasMensajes': { mensajeErrorComprasInventario: (_e, x) => x },
  });
  const h = await montar(useComprobantesEntradaPantalla, {});
  await sinConsola(() => h.actuar(() => h.actual.confirmarComprobanteMovimiento('r1')));
  assert.deepEqual(lista.lista.map(([tipo]) => tipo), ['loading', 'success']);
});

// ── SKU inactivos ────────────────────────────────────────────────────────────
/** Catálogo local mínimo: las dos listas y sus setters con la firma de React. */
function catalogoSku() {
  const listas = { activos: [{ _id: 'a' }], inactivos: [{ _id: 'i', codigoBarras: '12345678' }], registrados: new Set(['i']) };
  const setter = (clave) => (v) => { listas[clave] = typeof v === 'function' ? v(listas[clave]) : v; };
  return { listas, catalogo: { skuOptions: [], setProductosSku: setter('activos'), setSkusInactivos: setter('inactivos'), setCodigosRegistrados: setter('registrados') } };
}
const barcode = {
  getProductoId: (p) => p?._id ?? '',
  generarCodigoBarrasDesdeSkú: () => 'NUEVO123',
  normalizarCodigoBarrasAlfanumerico: (x) => x,
};
const pantallaSku = (archivo, respuestas) => cargar(`${PANTALLA}/${archivo}.ts`, {
  ...avisos().modulos,
  '@/app/services/productosService': servicio(respuestas).modulo,
  '@/app/services/inventario/inventarioBarcodeService': barcode,
})[archivo];

test('eliminar SKU inactivo (uno o en bloque) lo quita de la lista de inactivos', async () => {
  const useActivacion = pantallaSku('useActivacionSkuPantalla');
  for (const eliminar of [(a) => a.eliminarSkuCatalogo({ _id: 'i' }), (a) => a.eliminarSkusCatalogoMasivo([{ _id: 'i' }])]) {
    const { listas, catalogo } = catalogoSku();
    await eliminar(useActivacion(catalogo, true, nada));
    assert.deepEqual(listas.inactivos, []);
    assert.equal(listas.activos.length, 1);
  }
});

test('códigos de barras de un SKU inactivo: borrar y generar se reflejan en su fila', async () => {
  const useCodigos = pantallaSku('useCodigosBarrasSkuPantalla', { actualizarProductoAdmin: async (_id, cambios) => cambios });
  const { listas, catalogo } = catalogoSku();
  const acciones = useCodigos(catalogo, true, nada);
  await acciones.eliminarCodigoBarrasCatalogo([{ _id: 'i' }]);
  assert.equal(listas.inactivos[0].codigoBarras, undefined);
  await acciones.generarCodigoSkuCatalogo({ _id: 'i', sku: 'S' });
  assert.equal(listas.inactivos[0].codigoBarras, 'NUEVO123');
  await acciones.generarCodigosMasivoSkuCatalogo([{ producto: { _id: 'i' }, codigoBarras: 'LOTE1234' }]);
  assert.equal(listas.inactivos[0].codigoBarras, 'LOTE1234');
});

// ── Importar XML de nota ─────────────────────────────────────────────────────
test('importar XML: la validación que llega después de cambiar el formulario no habilita el registro', async () => {
  const validacion = diferida();
  const { useImportarXmlNota } = cargar('src/app/hooks/compras/useNotasCompra.ts', {
    '@/app/services/compras/notaCompraService': {},
    '@/app/services/compras/dianConfigService': { validarDocumentoRecibido: () => validacion.promise },
    '@/app/services/compras/erroresComprasService': { ErrorCompras: class extends Error {}, traducirErrorCompras: (e) => e },
    '@/app/stores/comprasCacheStore': { CLAVES_COMPRAS: {}, claveFiltros: () => '', comprasCacheStore: {} },
    './useConsultaCache': { useConsultaCache: () => ({}) },
    './useDebouncedValue': { useDebouncedValue: (x) => x },
  });
  const h = await montar(() => useImportarXmlNota(), {});
  await h.actuar(() => { h.actual.cambiar('xml', '<a/>'); h.actual.cambiar('proveedorNit', '900'); });
  let tarea;
  await h.actuar(() => { tarea = h.actual.validar(); });
  await h.actuar(() => h.actual.cambiar('xml', '<b/>'));
  await h.actuar(async () => { validacion.resolve({ valido: true }); await tarea; });
  assert.equal(h.actual.validacion, null);
  assert.equal(h.actual.validando, false);
});

// ── Consultas por documento e historial de precio ────────────────────────────
test('conciliación: la respuesta atrasada de la consulta anterior no reemplaza el resultado', async () => {
  const red = cola();
  const { useConciliacionLedger } = cargar('src/app/hooks/inventario/useConciliacionLedger.ts', {
    ...avisos().modulos, '@/app/services/inventarioService': servicio({ obtenerLedgerPorInvoice: red.pedir }).modulo,
  });
  const h = await montar(useConciliacionLedger, {});
  await h.actuar(() => h.actual.setInvoiceId('uno'));
  await h.actuar(() => { void h.actual.consultar(); });
  await h.actuar(() => h.actual.setInvoiceId('dos'));
  await h.actuar(() => { void h.actual.consultar(); });
  await h.actuar(() => red.pendientes[1].resolve({ movements: [1], documentoTipo: 'dos' }));
  await h.actuar(() => red.pendientes[0].resolve({ movements: [1], documentoTipo: 'uno' }));
  await h.asentar();
  assert.equal(h.actual.result.documentoTipo, 'dos');
  assert.equal(h.actual.loading, false);
});

test('historial de precio: el de otro SKU que responde tarde no se muestra', async () => {
  const red = cola();
  const { useInventarioSkuModal } = cargar(`${COMPONENTES}/useInventarioSkuModal.ts`, {
    ...avisos().modulos,
    '@/app/services/productosService': servicio({ obtenerHistorialPrecioProducto: red.pedir }).modulo,
    '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils': barcode,
    '@/app/services/inventario/disponibleVenta': { calcularDisponibleVenta: () => 0 },
  });
  const props = { mode: 'edit', productoId: 'p1', form: { codigoBarras: '' }, codigosBarrasExistentes: [], excluirCodigoBarras: '', onFormChange: nada };
  const h = await montar(useInventarioSkuModal, props);
  await h.actuar(() => { void h.actual.abrirHistorial(); });
  await h.actualizar({ productoId: 'p2' });
  await h.actuar(() => { void h.actual.abrirHistorial(); });
  await h.actuar(() => red.pendientes[1].resolve({ data: ['de p2'] }));
  await h.actuar(() => red.pendientes[0].resolve({ data: ['de p1'] }));
  await h.asentar();
  assert.deepEqual(h.actual.historial, ['de p2']);
});

// ── Peticiones repetidas ─────────────────────────────────────────────────────
test('pestaña de órdenes: no vuelve a pedir las listas que ya entrega el padre, aunque lleguen vacías', async () => {
  for (const [props, esperadas] of [[{ ordenesCompra: [], proveedoresCompra: [] }, 0], [{}, 1]]) {
    const inventario = servicio();
    const { useInventarioOrdenComprasTab } = cargar(`${COMPONENTES}/useInventarioOrdenComprasTab.ts`, {
      ...avisos().modulos,
      '@/app/services/inventarioService': inventario.modulo,
      '@/app/presentation/actions': { buildOrdenCompraRowActionCatalog: () => [] },
      '@/app/services/governedNavigation': { getGovernedPath: () => '', isGovernedPathConfigured: () => false },
      '@/app/hooks/useListadoPaginado': { useListadoPaginado: () => ({ filas: [] }) },
      '@/app/presentation/pages/admin/utils/estadoOrdenCompraUi': { codigosEstadoPermitenComprobanteEntrada: () => new Set() },
      '@/app/presentation/pages/admin/utils/ordenCompraIdUtils': {},
      '../InventarioProveedorModal': {},
      '../InventarioComprobanteEntradaParamModal': {},
      './inventarioOrdenComprasTabTipos': {},
    });
    const h = await montar(() => useInventarioOrdenComprasTab(props), {});
    await h.asentar();
    assert.equal(inventario.de('listarOrdenesCompraCompletas').length, esperadas);
    assert.equal(inventario.de('listarProveedoresCompra').length, esperadas);
    await h.desmontar();
  }
});

test('configuración de inventario: al montar no pide las tarjetas por segunda vez', async () => {
  const inventario = servicio({ obtenerFormulariosAutorizacionOpciones: async () => ({ formularios: [] }) });
  const refreshTarjetas = espia(async () => {});
  const { useConfigInventario } = cargar(`${COMPONENTES}/useConfigInventario.ts`, {
    ...avisos().modulos,
    'lucide-react': { Boxes: nada },
    '@/app/services/inventarioService': inventario.modulo,
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: null }) },
    '@/app/utils/esDios': { esRolPrincipalSesionDios: () => false },
    '@/app/hooks/useAmbitosReglaContable': { useAmbitosReglaContable: () => ({ ambitos: [] }) },
    '../../inventario/inventarioModulosCatalog': {
      inventarioModulosParaGridConfig: () => [], inventarioTabsDesdeCatalogo: () => [],
      inventarioTenantSuperAdminIdDesdeUsuario: () => null, inventarioUsuarioTieneAnclaScope: () => false,
    },
    '../../inventario/inventarioFormularioPathMatch': {},
    '../../inventario/inventarioComprasMensajes': {},
    '../../inventario/useInventarioTarjetasDinamicas': { useInventarioTarjetasDinamicas: () => ({ tarjetas: [], refreshTarjetas }) },
    '../../inventario/useMetodosValuacionOpciones': { useMetodosValuacionOpciones: () => ({ opciones: [] }) },
    '../InventarioFormulariosTenantModal': {},
  });
  const props = { config: null, actualizarMetodo: nada };
  const h = await montar(useConfigInventario, props);
  await h.asentar();
  assert.equal(inventario.de('obtenerFormulariosAutorizacionOpciones').length, 1);
  assert.equal(refreshTarjetas.llamadas.length, 0);
});

// ── Comprobante de entrada: acción en curso y otro comprobante abierto ────────
test('comprobante de entrada: confirmar en segundo plano no sustituye el comprobante que se abrió después', async () => {
  const confirmacion = diferida();
  const datos = (rid, estadoRecepcion = 'PENDIENTE_APROBACION') => ({ recepcion: { _id: rid, estado: estadoRecepcion, items: [] }, orden: { items: [] } });
  const { useInventarioComprobanteEntradaModal } = cargar(`${COMPONENTES}/useInventarioComprobanteEntradaModal.ts`, {
    ...avisos().modulos,
    '@/app/services/inventarioService': servicio({ confirmarRecepcionOrdenCompra: () => confirmacion.promise }).modulo,
    '@/app/services/inventario/desgloseCompra': { resumenRecepcion: () => null, totalRecepcion: () => 0 },
    '@/app/services/inventario/comprobanteEntradaImpresion': {},
    '@/app/presentation/pages/admin/utils/estadoComprobanteEntradaUi': {},
    '@/app/presentation/pages/admin/utils/ordenCompraIdUtils': { getRecepcionCompraId: (r) => r?._id ?? '' },
    '../../inventario/inventarioComprasMensajes': {},
  });
  const h = await montar(useInventarioComprobanteEntradaModal, { open: true, data: datos('r1'), recepcionAutomatica: false });
  let tarea;
  await h.actuar(() => { tarea = h.actual.confirmarComprobante(); });
  await h.actualizar({ data: datos('r2') });
  await h.actuar(async () => { confirmacion.resolve(datos('r1', 'APROBADA')); await tarea; });
  assert.equal(h.actual.dataUi.recepcion._id, 'r2');
  assert.equal(h.actual.mostrarConfirmar, true);
});
