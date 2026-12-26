// Modales que pueden montarse YA abiertos: el reinicio que antes hacía un efecto ahora ocurre durante el render
// y tiene que aplicarse también en el montaje. `commits[0]` es lo primero que ve el usuario. React real, sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
/** Servicio cuyos métodos responden vacío salvo los indicados; anota las llamadas por nombre. */
function servicio(respuestas = {}) {
  const llamadas = [];
  const proxy = new Proxy({}, {
    get: (_, nombre) => (...args) => { llamadas.push(nombre); return respuestas[nombre] ? respuestas[nombre](...args) : Promise.resolve([]); },
  });
  return { llamadas, modulo: { default: proxy, seguridadAlertasService: proxy } };
}
const comunes = () => ({
  ...avisosSimulados().modulos,
  '@/app/hooks/useBloqueoFormulario': { useBloqueoFormulario: () => ({ soloLectura: false }) },
  '@/app/utils/inventarioAjusteAlerts': { toastAjusteError: nada, toastAjusteExito: nada },
});
const PAGINAS = 'src/app/presentation/pages/admin/components';

// ── Formularios de alta/edición ──────────────────────────────────────────────
const formularios = [
  {
    nombre: 'useMetodoPagoFormSubmodal',
    ruta: `${PAGINAS}/hooks/useMetodoPagoFormSubmodal.ts`,
    modulos: () => ({
      '@/app/services/metodoPagoService': servicio().modulo,
      '@/app/services/reglasContablesService': servicio().modulo,
      '@/app/hooks/useBancosColombiaCatalogo': { useBancosColombiaCatalogo: () => ({ bancos: [] }) },
    }),
    registro: { codigo: 'PSE', nombre: 'Débito', medioPagoDian: '42', esPse: true, bancosPse: ['b1'], estado: false },
    otro: { codigo: 'EF', nombre: 'Efectivo', medioPagoDian: '10' },
    esperado: { codigo: 'PSE', nombre: 'Débito', descripcion: '', medioPagoDian: '42', estado: false, modoBancos: 'MULTIPLE', bancosAsociados: ['b1'] },
  },
  {
    nombre: 'useTipoReglaContableFormSubmodal',
    ruta: `${PAGINAS}/reglas-contables/hooks/useTipoReglaContableFormSubmodal.ts`,
    modulos: () => ({ '@/app/services/reglasContablesService': servicio().modulo }),
    registro: { codigo: 'IVA', nombre: 'Impuesto', codigoDian: '01' },
    otro: { codigo: 'ICA', nombre: 'Industria', codigoDian: '03' },
    esperado: { codigo: 'IVA', nombre: 'Impuesto', descripcion: '', codigoDian: '01', estado: true },
  },
  {
    nombre: 'useTarifaReglaContableFormSubmodal',
    ruta: `${PAGINAS}/reglas-contables/hooks/useTarifaReglaContableFormSubmodal.ts`,
    modulos: () => ({
      '@/app/services/reglasContablesService': servicio().modulo,
      '@/app/hooks/useAmbitosReglaContable': { useAmbitosReglaContable: () => ({ ambitos: [] }) },
    }),
    extra: { ambitosRefreshKey: 0 },
    registro: { codigo: 'T19', nombre: 'General', valor: 19, ambitoCodigo: 'VENTA' },
    otro: { codigo: 'T5', nombre: 'Reducida', valor: 5 },
    esperado: { codigo: 'T19', nombre: 'General', descripcion: '', valor: '19', ambitoCodigo: 'VENTA', estado: true },
  },
  {
    nombre: 'useCausalAjusteForm',
    ruta: 'src/app/hooks/inventario/useCausalAjusteForm.ts',
    modulos: () => ({ '@/app/services/inventarioService': servicio().modulo }),
    registro: { codigo: 'ROT', nombre: 'Rotura', tipoMovimientoId: { _id: 'tm1' } },
    otro: { codigo: 'SOB', nombre: 'Sobrante', tipoMovimientoId: 'tm2' },
    esperado: { codigo: 'ROT', nombre: 'Rotura', descripcion: '', tipoMovimientoId: 'tm1', estado: true },
  },
  {
    nombre: 'useTipoAjusteForm',
    ruta: 'src/app/hooks/inventario/useTipoAjusteForm.ts',
    modulos: () => ({ '@/app/services/inventarioService': servicio().modulo }),
    registro: { codigo: 'BAJA', nombre: 'Baja', direccion: 'NEGATIVO', estado: false },
    otro: { codigo: 'ALTA', nombre: 'Alta', direccion: 'POSITIVO' },
    esperado: { codigo: 'BAJA', nombre: 'Baja', direccion: 'NEGATIVO', descripcion: '', estado: false },
  },
];

for (const caso of formularios) {
  const hook = () => cargar(caso.ruta, { ...comunes(), ...caso.modulos() })[caso.nombre];
  const props = (mas) => ({ open: true, onOpenChange: nada, registro: caso.registro, ...caso.extra, ...mas });

  test(`${caso.nombre}: montado ya abierto en edición trae el registro desde el primer cuadro`, async () => {
    const h = await montar(hook(), props());
    assert.deepEqual(h.commits[0].draft, caso.esperado);
  });

  test(`${caso.nombre}: cambiar de registro recarga; reabrir descarta lo que se había escrito`, async () => {
    const h = await montar(hook(), props());
    await h.actualizar({ registro: caso.otro });
    assert.equal(h.actual.draft.codigo, caso.otro.codigo);
    assert.equal(h.actual.draft.nombre, caso.otro.nombre);
    await h.actuar(() => h.actual.setDraft((d) => ({ ...d, nombre: 'escrito' })));
    await h.actualizar({ onOpenChange: () => {} });
    assert.equal(h.actual.draft.nombre, 'escrito', 'un repintado no pisa lo escrito');
    await h.actualizar({ open: false });
    await h.actualizar({ open: true });
    assert.equal(h.actual.draft.nombre, caso.otro.nombre);
  });
}

test('useTipoReglaVentaFormSubmodal: montado abierto carga el registro; en alta aplica el alcance preferido', async () => {
  const cargarHook = (alcance) => cargar(`${PAGINAS}/hooks/useTipoReglaVentaFormSubmodal.ts`, {
    ...comunes(),
    '@/app/services/reglasVentasService': servicio().modulo,
    '@/app/hooks/useAlcanceFormulario': { useAlcanceFormulario: () => alcance },
    '@/app/services/seleccionAlcanceFormulario': { prepararPayloadAlcance: (x) => x },
    '@/app/hooks/useGuardarAlcanceFormulario': { useGuardarAlcanceFormulario: () => ({}) },
  }).useTipoReglaVentaFormSubmodal;
  const preferencia = { tenantPropietarioId: 'sa', tenantIds: ['sa'] };
  const edicion = await montar(cargarHook({ preferencia, marcarSucio: nada }), {
    open: true, onOpenChange: nada, registro: { codigo: 'MAX', nombre: 'Máximo', comportamiento: 'LIMITE_CANTIDAD', orden: 3, tenantId: 't1', tenantIds: ['t1'] },
  });
  assert.equal(edicion.commits[0].draft.orden, '3');
  assert.equal(edicion.commits[0].draft.tenantPropietarioId, 't1', 'la preferencia no pisa el registro editado');
  const alta = await montar(cargarHook({ preferencia, marcarSucio: nada }), { open: true, onOpenChange: nada, registro: null });
  assert.equal(alta.commits[0].draft.tenantPropietarioId, 'sa');
  assert.deepEqual(alta.commits[0].draft.tenantIds, ['sa']);
});

test('useRolCorporativoEdit: montado abierto prellena el rol y marca la carga de roles', async () => {
  const roles = diferida();
  const listar = espia(() => roles.promise);
  const { useRolCorporativoEdit } = cargar('src/app/presentation/components/admin/usuarios-tenant/hooks/useRolCorporativoEdit.ts', {
    ...comunes(),
    '@/app/services/rolesTenantService': { listarRolesCorporativos: listar },
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: null }) },
    '@/app/services/rolCorporativoEdicion': { rolesCorporativosUnicos: (x) => x, cambiosRolCorporativo: () => ({}) },
  });
  const h = await montar(useRolCorporativoEdit, { open: true, onClose: nada, onSave: nada, usuario: { _id: 'u1', correo: 'a@x.co', rol: 'CAJERO' } });
  assert.deepEqual(h.commits[0].form, { rol: 'CAJERO', password: '' });
  assert.equal(h.commits[0].loadingRoles, true);
  assert.equal(listar.llamadas.length, 1);
  await h.actuar(() => roles.resolve([{ id: 'CAJERO' }]));
  assert.equal(h.actual.loadingRoles, false);
  assert.equal(h.actual.roles.length, 1);
  await h.actuar(() => h.actual.cambiarPassword('secreta'));
  await h.actualizar({ usuario: { _id: 'u2', correo: 'b@x.co', rol: 'ASESOR' } });
  assert.deepEqual(h.actual.form, { rol: 'ASESOR', password: '' }, 'la contraseña escrita no pasa a otro usuario');
});

// ── Diálogos que cargan su lista al abrir ────────────────────────────────────
const listados = [
  {
    nombre: 'useCausalesAjusteCatalogo', ruta: 'src/app/hooks/inventario/useCausalesAjusteCatalogo.ts', campo: 'loading',
    modulos: (red) => ({ '@/app/services/inventarioService': red.modulo }), lectura: 'listarCausalesAjusteAdmin', props: (open) => ({ open }), argumento: (p) => p,
  },
  {
    nombre: 'useTiposAjusteCatalogo', ruta: 'src/app/hooks/inventario/useTiposAjusteCatalogo.ts', campo: 'loading',
    modulos: (red) => ({ '@/app/services/inventarioService': red.modulo }), lectura: 'listarTiposAjusteAdmin', props: (open) => ({ open }), argumento: (p) => p,
  },
  {
    nombre: 'useAuditoriaPagosMembresia', ruta: 'src/app/hooks/membresia/useAuditoriaPagosMembresia.ts', campo: 'cargando',
    modulos: (red) => ({
      '@/app/services/admin/auditoriaPagosMembresiaDialogService': { getApi: red.modulo.default.getApi },
      '@/app/realtime/usePagosMembresiaRealtime': { usePagosMembresiaRealtime: nada },
      '@/app/services/pagos/conciliacionPago': { conDetalleConciliacion: (x) => x },
    }),
    lectura: 'getApi', props: (open) => ({ open }), argumento: (p) => p.open,
  },
  {
    nombre: 'useCatalogoTiemposSeguridad', ruta: `${PAGINAS}/hooks/useCatalogoTiemposSeguridad.ts`, campo: 'loading',
    modulos: (red) => ({
      '@/app/services/seguridadAlertasService': red.modulo,
      '@/app/realtime/useParametrizacionRealtime': { useParametrizacionRealtime: nada },
    }),
    lectura: 'obtener', respuesta: { catalogoTiempos: [] }, props: (open) => ({ open, onOpenChange: nada, onSaved: nada }), argumento: (p) => p,
  },
  {
    nombre: 'useCatalogoMediosPagoDianModal', ruta: `${PAGINAS}/hooks/useCatalogoMediosPagoDianModal.ts`, campo: 'loading',
    modulos: (red) => ({ '@/app/services/reglasContablesService': red.modulo }), lectura: 'listarCatalogoCodigosAdmin', props: (open) => ({ open }), argumento: (p) => p,
  },
];

for (const caso of listados) {
  const preparar = () => {
    const pendientes = [];
    const red = servicio({ [caso.lectura]: () => { const d = diferida(); pendientes.push(d); return d.promise; } });
    const exportado = cargar(caso.ruta, { ...comunes(), ...caso.modulos(red) })[caso.nombre];
    const hook = (props) => exportado(caso.argumento(props));
    const lecturas = () => red.llamadas.filter((n) => n === caso.lectura).length;
    const responder = (h) => h.actuar(() => pendientes.splice(0).forEach((d) => d.resolve(caso.respuesta ?? [])));
    return { hook, lecturas, responder };
  };

  test(`${caso.nombre}: montado ya abierto marca la carga desde el primer cuadro, pide una vez y termina`, async () => {
    const { hook, lecturas, responder } = preparar();
    const h = await montar(hook, caso.props(true));
    assert.equal(h.commits[0][caso.campo], true);
    assert.equal(lecturas(), 1);
    await responder(h);
    assert.equal(h.actual[caso.campo], false);
    assert.equal(lecturas(), 1);
  });

  test(`${caso.nombre}: cerrado no pide nada; al abrir no pinta un cuadro sin carga`, async () => {
    const { hook, lecturas, responder } = preparar();
    const h = await montar(hook, caso.props(false));
    assert.equal(h.actual[caso.campo], false);
    assert.equal(lecturas(), 0);
    const antes = h.commits.length;
    await h.actualizar({ open: true });
    assert.equal(h.commits[antes][caso.campo], true);
    assert.equal(lecturas(), 1);
    await responder(h);
    assert.equal(h.actual[caso.campo], false);
  });
}

// ── Comprobante de entrada: la copia local se reemplaza cuando llegan datos nuevos ───────────
test('useInventarioComprobanteEntradaModal: tras confirmar, datos nuevos o reabrir descartan la copia local', async () => {
  const recepcion = (estado) => ({ recepcion: { _id: 'r1', estado, items: [] }, orden: { items: [] } });
  const { useInventarioComprobanteEntradaModal } = cargar(`${PAGINAS}/hooks/useInventarioComprobanteEntradaModal.ts`, {
    ...comunes(),
    '@/app/services/inventarioService': { default: { confirmarRecepcionOrdenCompra: async () => recepcion('APROBADA') } },
    '@/app/services/inventario/desgloseCompra': { resumenRecepcion: () => null, totalRecepcion: () => 0 },
    '@/app/services/inventario/comprobanteEntradaImpresion': { imprimirComprobanteEntrada: nada },
    '@/app/presentation/pages/admin/utils/estadoComprobanteEntradaUi': { labelEstadoComprobanteEntrada: (x) => x },
    '@/app/presentation/pages/admin/utils/ordenCompraIdUtils': { getRecepcionCompraId: (r) => r?._id ?? '' },
    '@/app/presentation/pages/admin/inventario/inventarioComprasMensajes': { mensajeErrorComprasInventario: String },
  });
  const data = recepcion('PENDIENTE_APROBACION');
  const h = await montar(useInventarioComprobanteEntradaModal, { open: true, data, recepcionAutomatica: true });
  assert.equal(h.actual.mostrarConfirmar, true);
  await h.actuar(() => h.actual.confirmarComprobante());
  assert.equal(h.actual.dataUi.recepcion.estado, 'APROBADA');
  await h.actualizar({ recepcionAutomatica: false });
  assert.equal(h.actual.dataUi.recepcion.estado, 'APROBADA', 'un repintado no deshace la confirmación');
  await h.actualizar({ data: recepcion('ANULADA') });
  assert.equal(h.actual.dataUi.recepcion.estado, 'ANULADA');
  assert.equal(h.actual.mostrarAnular, false);
});
