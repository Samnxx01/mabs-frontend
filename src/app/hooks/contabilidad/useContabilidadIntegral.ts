import { useCallback, useEffect, useRef, useState } from 'react';
import { contabilidadApi } from '@/app/services/contabilidad/contabilidadApi';
import { camposFormulario, prepararCampos, camposHecho, camposPartida, camposCondicion, camposValor } from '@/app/services/contabilidad/contabilidadFormularios';
import { payloadFormularioContable, payloadParametroContable, payloadHechoContable, valoresDesdeRegistro, partidasDesdeRevision } from '@/app/services/contabilidad/contabilidadFormulariosPayload';
import { tablaCuentasContables, tablaParametrosContables, tablaPeriodosContables, tablaConciliacionContable, vistaSimulacionContable, tablaLibroContable, dineroContableCentavos, tablasActividadContable } from '@/app/services/contabilidad/contabilidadVistaModel';
import { ABRIR_CONTABILIDAD_MOVIMIENTO, consumirMovimientoContable } from '@/app/services/contabilidad/contabilidadEventos';
import type { EntidadContable, CuentaContable, ParametroContable, PeriodoContable, CatalogoContable, TipoParametro, SeccionContable, FormularioContable, ValoresFormulario, CampoContable, LibroGenerado, SimulacionContable, SolicitudContable } from '@/app/services/contabilidad/contabilidadTipos';

/** Orquestación de pantalla: estado, validación, llamadas y respuestas tardías; sin componentes de presentación. */
type Modal = { tipo: FormularioContable | 'transicion' | 'retiro' | 'reversa'; titulo: string; id?: string; version?: number; revision?: number; destino?: string; valores: ValoresFormulario };
const VACIO = { cuentas: [] as CuentaContable[], parametros: [] as ParametroContable[], periodos: [] as PeriodoContable[] };
const ahora = () => new Date().toISOString().slice(0, 16);
const partidaVacia = (naturaleza = 'DEBITO'): ValoresFormulario => ({ cuentaCodigo: '', naturaleza, origen: 'total', porcentaje: '100', impuestoCodigo: '' });
const mensajeError = (error: unknown) => error instanceof Error ? error.message : 'No se pudo completar la operación.';

export function useContabilidadIntegral() {
  const [abierto, setAbierto] = useState(false);
  const [entidades, setEntidades] = useState<EntidadContable[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogoContable | null>(null);
  const [entidadId, setEntidadId] = useState('');
  const [detalle, setDetalle] = useState(VACIO);
  const [seccion, setSeccion] = useState<SeccionContable>('cuentas');
  const [tipoParametro, setTipoParametro] = useState<TipoParametro>('FISCAL');
  const [modal, setModal] = useState<Modal | null>(null);
  const [partidas, setPartidas] = useState<ValoresFormulario[]>([]);
  const [condiciones, setCondiciones] = useState<ValoresFormulario[]>([]);
  const [autorizaciones, setAutorizaciones] = useState<ValoresFormulario[]>([]);
  const [hecho, setHecho] = useState<ValoresFormulario>(() => ({ hechoId: crypto.randomUUID(), fechaOperacion: ahora(), tasaCambio: '1', esHechoEconomico: false }));
  const [movimiento, setMovimiento] = useState<ValoresFormulario>({ movimientoId: '', fechaContable: ahora() });
  const [valores, setValores] = useState<ValoresFormulario[]>([{ nombre: 'total', importe: '' }]);
  const [atributos, setAtributos] = useState<ValoresFormulario[]>([]);
  const [simulacion, setSimulacion] = useState<SimulacionContable | null>(null);
  const [consulta, setConsulta] = useState<ValoresFormulario>({ versionId: '', desde: '', hasta: '' });
  const [libro, setLibro] = useState<LibroGenerado | null>(null);
  const [pageLibro, setPageLibro] = useState(1);
  const [periodoConciliacion, setPeriodoConciliacion] = useState('');
  const [ajustes, setAjustes] = useState<Record<string, unknown>[]>([]);
  const [resultados, setResultados] = useState<{ estado: string; motivo?: string; id?: string }[]>([]);
  const [actividad, setActividad] = useState({ solicitudes: [] as SolicitudContable[], auditorias: [] as Record<string, unknown>[] });
  const [revisionActividad, setRevisionActividad] = useState(0);
  const [loading, setLoading] = useState(false); const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(''); const [mensaje, setMensaje] = useState('');
  const turno = useRef(0); const turnoBase = useRef(0); const turnoFiscal = useRef(0);
  const turnoActividad = useRef(0); const generacion = useRef(0);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; turno.current += 1; turnoBase.current += 1; }; }, []);
  useEffect(() => {
    const abrirMovimiento = (id: string) => { setMovimiento({ movimientoId: id, fechaContable: ahora() }); setSeccion('simulador'); setAbierto(true); };
    const seleccionar = (event: Event) => { const id = (event as CustomEvent<{ movimientoId?: string }>).detail?.movimientoId; if (typeof id !== 'string' || !id) return; consumirMovimientoContable(); abrirMovimiento(id); };
    window.addEventListener(ABRIR_CONTABILIDAD_MOVIMIENTO, seleccionar);
    const pendiente = consumirMovimientoContable(); if (pendiente) abrirMovimiento(pendiente);
    return () => window.removeEventListener(ABRIR_CONTABILIDAD_MOVIMIENTO, seleccionar);
  }, []);

  const cargarBase = useCallback(async () => {
    const propio = ++turnoBase.current; setLoading(true); setError('');
    try { const [lista, opciones] = await Promise.all([contabilidadApi.entidades(), contabilidadApi.catalogo()]);
      if (!vivo.current || propio !== turnoBase.current) return;
      setEntidades(lista); setCatalogo(opciones); setEntidadId((id) => lista.some((e) => e._id === id) ? id : lista[0]?._id || '');
    } catch (e) { if (vivo.current && propio === turnoBase.current) setError(mensajeError(e)); }
    finally { if (vivo.current && propio === turnoBase.current) setLoading(false); }
  }, []);
  const cargarDetalle = useCallback(async () => {
    if (!abierto || !entidadId) return;
    const propio = ++turno.current; setLoading(true); setError('');
    try { const [cuentas, parametros, periodos] = await Promise.all([contabilidadApi.cuentas(entidadId), contabilidadApi.parametros(entidadId), contabilidadApi.periodos(entidadId)]);
      if (!vivo.current || propio !== turno.current) return;
      setDetalle({ cuentas, parametros, periodos }); setPeriodoConciliacion((id) => periodos.some((p) => p._id === id) ? id : periodos[0]?._id || '');
    } catch (e) { if (vivo.current && propio === turno.current) { setDetalle(VACIO); setError(mensajeError(e)); } }
    finally { if (vivo.current && propio === turno.current) setLoading(false); }
  }, [abierto, entidadId]);
  useEffect(() => { if (abierto) void cargarBase(); return () => { turnoBase.current += 1; }; }, [abierto, cargarBase]);
  useEffect(() => { void cargarDetalle(); return () => { turno.current += 1; }; }, [cargarDetalle]);
  useEffect(() => {
    const propio = ++turnoFiscal.current;
    if (!abierto || !entidadId || !periodoConciliacion || seccion !== 'conciliacion') return;
    contabilidadApi.conciliaciones(entidadId, periodoConciliacion).then((r) => { if (vivo.current && propio === turnoFiscal.current) setAjustes(r.data); }).catch((e) => { if (vivo.current && propio === turnoFiscal.current) { setAjustes([]); setError(mensajeError(e)); } });
    return () => { turnoFiscal.current += 1; };
  }, [abierto, entidadId, periodoConciliacion, seccion]);
  useEffect(() => {
    const propio = ++turnoActividad.current;
    if (!abierto || !entidadId || seccion !== 'actividad') return;
    Promise.all([contabilidadApi.solicitudes(entidadId), contabilidadApi.actividad(entidadId)]).then(([solicitudes, auditorias]) => { if (vivo.current && propio === turnoActividad.current) setActividad({ solicitudes, auditorias }); }).catch((e) => { if (vivo.current && propio === turnoActividad.current) setError(mensajeError(e)); });
    return () => { turnoActividad.current += 1; };
  }, [abierto, entidadId, seccion, revisionActividad]);

  /** Todas las acciones capturan generación de entidad para no aplicar resultados en otra empresa. */
  async function ejecutar(accion: () => Promise<void>) {
    const propio = generacion.current; setOcupado(true); setError(''); setMensaje('');
    try { await accion(); }
    catch (e) { if (vivo.current && propio === generacion.current) setError(mensajeError(e)); }
    finally { if (vivo.current) { setOcupado(false); setRevisionActividad((v) => v + 1); } }
  }
  const cambiarEntidad = (id: string) => { generacion.current += 1; turno.current += 1; setActividad({ solicitudes: [], auditorias: [] }); turnoFiscal.current += 1; setEntidadId(id); setDetalle(VACIO); setModal(null); setSimulacion(null); setLibro(null); setAjustes([]); setResultados([]); setMensaje(''); setError(''); };
  const seleccionarSeccion = (valor: string) => { if (['cuentas', 'parametros', 'periodos', 'libros', 'conciliacion', 'simulador', 'actividad'].includes(valor)) setSeccion(valor as SeccionContable); };
  const opcionesCampos = (campos: CampoContable[], v: ValoresFormulario) => prepararCampos(campos, v, detalle.cuentas, detalle.parametros, detalle.periodos);
  const crearFormulario = (tipo: FormularioContable) => {
    const defaults: ValoresFormulario = { vigenteDesde: ahora(), activo: true, permiteMovimientos: true, requiereSoporte: true, soporteRequerido: true, naturaleza: 'DEBITO', clasificacion: 'ACTIVO',
      inicial: '1', longitud: '6', reinicio: 'NINGUNO', prioridad: '0', metodoRedondeo: 'MITAD_ARRIBA', zonaHoraria: Intl.DateTimeFormat().resolvedOptions().timeZone,
      tipoLibro: 'PERSONALIZADO', agrupacion: 'DETALLE', tipo: 'PERMANENTE', periodoId: periodoConciliacion, clave: crypto.randomUUID() };
    setModal({ tipo, titulo: ({ entidad: 'Nueva entidad jurídica', permisos: 'Permisos por entidad', cuenta: 'Cuenta contable', parametro: `Nueva configuración ${tipoParametro}`, periodo: 'Nuevo periodo', control: 'Control de cierre', conciliacion: 'Diferencia contable y fiscal' } as Record<FormularioContable, string>)[tipo], valores: defaults });
    setPartidas([partidaVacia(), partidaVacia('CREDITO')]); setCondiciones([]); setAutorizaciones([]);
  };
  function accionTabla(nombre: string, id: string, accion: string) {
    if (nombre === 'cuentas') { const row = detalle.cuentas.find((r) => r._id === id); if (row) setModal({ tipo: 'cuenta', id, version: row.version, titulo: `Cuenta ${row.codigo}`, valores: valoresDesdeRegistro(row) }); return; }
    if (nombre === 'parametros') {
      const row = detalle.parametros.find((r) => r._id === id); if (!row) return;
      if (accion === 'retirar') { setModal({ tipo: 'retiro', titulo: `Desactivar ${row.codigo} v${row.version}`, id, valores: {} }); return; }
      if (accion === 'clonar') {
        try { const nuevasPartidas = partidasDesdeRevision(row); setTipoParametro(row.tipo); setPartidas(nuevasPartidas); setCondiciones(((row.datos.condiciones || []) as { campo: string; operador: string; valor: unknown }[]).map((c) => ({ campo: c.campo, operador: c.operador, valor: Array.isArray(c.valor) ? c.valor.join(', ') : String(c.valor), tipoValor: typeof (Array.isArray(c.valor) ? c.valor[0] : c.valor) === 'number' ? 'NUMERO' : typeof c.valor === 'boolean' ? 'BOOLEANO' : 'TEXTO' })));
          setModal({ tipo: 'parametro', titulo: `Nueva versión de ${row.codigo}`, valores: { ...valoresDesdeRegistro({ ...row.datos, ...row }), vigenteDesde: ahora(), vigenteHasta: '' } });
        } catch (e) { setError(mensajeError(e)); } return;
      }
      void ejecutar(async () => { const scope = generacion.current;
        if (accion === 'aprobar') await contabilidadApi.aprobar(entidadId, id, row.tipo === 'REGLA' ? payloadHechoContable(hecho, valores, atributos) : undefined);
        if (accion === 'simular') { const result = await contabilidadApi.simularRevision(entidadId, id, payloadHechoContable(hecho, valores, atributos)); if (scope === generacion.current) { setSimulacion(result); setSeccion('simulador'); } }
        if (scope === generacion.current) { setMensaje(accion === 'aprobar' ? 'Revisión aprobada.' : 'Simulación completada sin escrituras.'); await cargarDetalle(); }
      }); return;
    }
    const row = detalle.periodos.find((r) => r._id === id); if (!row) return;
    if (accion === 'control') { setModal({ tipo: 'control', titulo: `Verificación de ${row.codigo}`, id, revision: row.revision, valores: { conforme: false } }); return; }
    if (accion.startsWith('estado:')) setModal({ tipo: 'transicion', titulo: `${row.codigo}: ${accion.slice(7)}`, id, revision: row.revision, destino: accion.slice(7), valores: {} });
  }
  async function guardar(evento?: { preventDefault: () => void }) {
    evento?.preventDefault();
    if (!modal) return;
    await ejecutar(async () => {
      const propio = generacion.current;
      if (modal.tipo === 'entidad') { const row = await contabilidadApi.crearEntidad(payloadFormularioContable('entidad', modal.valores)); if (propio !== generacion.current) return; await cargarBase(); if (propio !== generacion.current) return; cambiarEntidad(row._id); }
      else if (modal.tipo === 'cuenta') await contabilidadApi.guardarCuenta(entidadId, { ...payloadFormularioContable('cuenta', modal.valores), version: modal.version }, modal.id);
      else if (modal.tipo === 'parametro') await contabilidadApi.crearParametro(entidadId, payloadParametroContable(tipoParametro, modal.valores, partidas, condiciones));
      else if (modal.tipo === 'periodo') await contabilidadApi.crearPeriodo(entidadId, payloadFormularioContable('periodo', modal.valores));
      else if (modal.tipo === 'control') await contabilidadApi.control(entidadId, modal.id!, { ...modal.valores, revision: modal.revision });
      else if (modal.tipo === 'transicion') await contabilidadApi.estadoPeriodo(entidadId, modal.id!, { estado: modal.destino, motivo: modal.valores.motivo, revision: modal.revision });
      else if (modal.tipo === 'retiro') await contabilidadApi.retirar(entidadId, modal.id!, { motivo: modal.valores.motivo });
      else if (modal.tipo === 'reversa') { await contabilidadApi.reversar(entidadId, modal.id!, { motivo: modal.valores.motivo, fechaContable: new Date(`${modal.valores.fechaContable}:00Z`).toISOString() }); setLibro(null); }
      else if (modal.tipo === 'conciliacion') { await contabilidadApi.crearConciliacion(entidadId, payloadFormularioContable('conciliacion', modal.valores)); const r = await contabilidadApi.conciliaciones(entidadId, String(modal.valores.periodoId)); if (propio === generacion.current) setAjustes(r.data); }
      else if (modal.tipo === 'permisos') { const entidad = entidades.find((e) => e._id === entidadId); if (!entidad) return; await contabilidadApi.actualizarEntidad(entidadId, { razonSocial: modal.valores.razonSocial, activo: modal.valores.activo, version: entidad.version, autorizaciones: autorizaciones.map((r) => ({ usuarioId: r.usuarioId, acciones: String(r.acciones || '').split(',').map((s) => s.trim()).filter(Boolean) })) }); await cargarBase(); }
      if (propio === generacion.current) { setModal(null); setMensaje('Cambios guardados.'); await cargarDetalle(); }
    });
  }
  const editarPermisos = () => { const entidad = entidades.find((e) => e._id === entidadId); if (!entidad) return; setModal({ tipo: 'permisos', titulo: 'Autorización de la entidad jurídica', valores: { razonSocial: entidad.razonSocial, activo: entidad.activo } }); setAutorizaciones(entidad.autorizaciones.map((a) => ({ usuarioId: a.usuarioId, acciones: a.acciones.join(', ') }))); };
  const simular = () => ejecutar(async () => { const propio = generacion.current; const r = await contabilidadApi.simular(entidadId, payloadHechoContable(hecho, valores, atributos)); if (propio === generacion.current) { setSimulacion(r); setMensaje(r.omitido ? r.motivo || 'Sin hecho económico.' : 'Simulación completada sin reservar consecutivos.'); } });
  const encolar = () => ejecutar(async () => { const propio = generacion.current; const r = await contabilidadApi.encolar(entidadId, payloadHechoContable(hecho, valores, atributos)); if (propio === generacion.current) setMensaje(`Solicitud registrada: ${r._id} · ${r.status}.`); });
  const procesar = () => ejecutar(async () => { const propio = generacion.current; const r = await contabilidadApi.procesar(entidadId); if (propio === generacion.current) { setResultados(r); setMensaje(`Procesadas ${r.length} solicitudes.`); } });
  const reintentar = (id: string) => ejecutar(async () => { await contabilidadApi.reintentar(entidadId, id); setMensaje('Solicitud preparada para reintento.'); });
  const solicitarMovimiento = () => ejecutar(async () => { const propio = generacion.current; const r = await contabilidadApi.solicitarMovimiento(entidadId, String(movimiento.movimientoId || ''), { fechaContable: new Date(`${movimiento.fechaContable}:00Z`).toISOString(), terceroId: hecho.terceroId, centroCostos: hecho.centroCostos, sucursal: hecho.sucursal }); if (propio === generacion.current) setMensaje(`Movimiento solicitado: ${r._id} · ${r.status}.`); });
  function filtroLibro(page: number) { const convertir = (v: string | boolean) => new Date(`${String(v)}:00Z`).toISOString(); return { versionId: String(consulta.versionId), desde: convertir(consulta.desde), hasta: convertir(consulta.hasta), page, limit: 50, terceroId: String(consulta.terceroId || ''), centroCostos: String(consulta.centroCostos || ''), sucursal: String(consulta.sucursal || '') }; }
  const consultarLibro = (page = 1) => ejecutar(async () => { const seleccion = detalle.parametros.find((p) => p._id === consulta.versionId); if (!seleccion) throw new Error('Selecciona una revisión de libro.'); const propio = generacion.current; const r = await contabilidadApi.libro(entidadId, seleccion.codigo, filtroLibro(page)); if (propio === generacion.current) { setLibro(r); setPageLibro(page); } });
  const exportar = () => ejecutar(async () => { const seleccion = detalle.parametros.find((p) => p._id === consulta.versionId); if (!seleccion) throw new Error('Selecciona un libro.'); await contabilidadApi.exportar(entidadId, seleccion.codigo, filtroLibro(pageLibro)); });
  const modificarFila = (set: typeof setPartidas, indice: number, clave: string, valor: string | boolean) => set((rows) => rows.map((r, i) => i === indice ? { ...r, [clave]: valor } : r));
  const listas = { partidas: { rows: partidas, set: setPartidas, campos: camposPartida, vacio: partidaVacia() }, condiciones: { rows: condiciones, set: setCondiciones, campos: camposCondicion, vacio: { operador: 'EQ', tipoValor: 'TEXTO' } }, valores: { rows: valores, set: setValores, campos: camposValor, vacio: {} }, atributos: { rows: atributos, set: setAtributos, campos: [{ clave: 'nombre', etiqueta: 'Nombre del atributo' }, { clave: 'valor', etiqueta: 'Valor' }, { clave: 'tipoValor', etiqueta: 'Tipo', tipo: 'select' as const, opciones: ['TEXTO', 'NUMERO', 'BOOLEANO'].map((valor) => ({ valor, etiqueta: valor })) }], vacio: { tipoValor: 'TEXTO' } }, autorizaciones: { rows: autorizaciones, set: setAutorizaciones, campos: [{ clave: 'usuarioId', etiqueta: 'Identificador de usuario' }, { clave: 'acciones', etiqueta: 'Acciones autorizadas (separadas por coma)' }], vacio: {} } };
  const repetibles = Object.fromEntries(Object.entries(listas).map(([nombre, l]) => [nombre, { filas: l.rows.map((r, i) => ({ id: String(i), campos: opcionesCampos(l.campos, r) })), agregar: () => l.set((rows) => [...rows, l.vacio]), eliminar: (indice: number) => l.set((rows) => rows.filter((_r, i) => i !== indice)), cambiar: (i: number, c: string, v: string | boolean) => modificarFila(l.set, i, c, v) }])) as Record<keyof typeof listas, { filas: { id: string; campos: ReturnType<typeof prepararCampos> }[]; agregar: () => void; eliminar: (indice: number) => void; cambiar: (i: number, c: string, v: string | boolean) => void }>;
  const camposConsulta: CampoContable[] = [{ clave: 'versionId', etiqueta: 'Libro y revisión', tipo: 'select', opciones: detalle.parametros.filter((p) => p.tipo === 'LIBRO' && p.estado === 'APROBADO').map((p) => ({ valor: p._id, etiqueta: `${p.nombre} · v${p.version}` })) }, { clave: 'desde', etiqueta: 'Desde (UTC)', tipo: 'datetime-local' }, { clave: 'hasta', etiqueta: 'Hasta exclusivo (UTC)', tipo: 'datetime-local' }, { clave: 'terceroId', etiqueta: 'Tercero' }, { clave: 'centroCostos', etiqueta: 'Centro de costos' }, { clave: 'sucursal', etiqueta: 'Sucursal' }];
  return { abierto, cambiarAbierto: (open: boolean) => { if (!open) { generacion.current += 1; turno.current += 1; turnoBase.current += 1; setModal(null); } setAbierto(open); }, loading, ocupado, error, mensaje, seccion, seleccionarSeccion, entidadId, entidades: entidades.map((e) => ({ valor: e._id, etiqueta: `${e.razonSocial} · ${e.identificacionTributaria}` })), cambiarEntidad,
    recargar: () => { void cargarBase(); void cargarDetalle(); }, crearEntidad: () => crearFormulario('entidad'), editarPermisos, nuevaCuenta: () => crearFormulario('cuenta'), nuevoParametro: () => crearFormulario('parametro'), nuevoPeriodo: () => crearFormulario('periodo'), nuevaConciliacion: () => crearFormulario('conciliacion'), tipoParametro, tiposParametro: catalogo?.tiposParametro || [], cambiarTipoParametro: (s: string) => { if (catalogo?.tiposParametro.includes(s as TipoParametro)) setTipoParametro(s as TipoParametro); },
    tablas: { cuentas: tablaCuentasContables(detalle.cuentas), parametros: tablaParametrosContables(detalle.parametros), periodos: tablaPeriodosContables(detalle.periodos), conciliacion: tablaConciliacionContable(ajustes) }, accionTabla,
    modal: modal ? { titulo: modal.titulo, tipo: modal.tipo, campos: opcionesCampos(modal.tipo === 'reversa' ? [{ clave: 'motivo', etiqueta: 'Justificación de la reversión', tipo: 'textarea', requerido: true }, { clave: 'fechaContable', etiqueta: 'Fecha contable (UTC)', tipo: 'datetime-local', requerido: true }] : modal.tipo === 'transicion' || modal.tipo === 'retiro' ? [{ clave: 'motivo', etiqueta: 'Justificación', tipo: 'textarea', requerido: true }] : camposFormulario(modal.tipo, tipoParametro), modal.valores), esRegla: modal.tipo === 'parametro' && tipoParametro === 'REGLA', esPermisos: modal.tipo === 'permisos', accionesDisponibles: catalogo?.acciones.join(', ') || '', cambiar: (clave: string, valor: string | boolean) => setModal((m) => m ? { ...m, valores: { ...m.valores, [clave]: valor } } : null), cerrar: () => setModal(null), guardar } : null,
    repetibles, hecho: { campos: opcionesCampos(camposHecho, hecho), cambiar: (clave: string, valor: string | boolean) => { setHecho((v) => ({ ...v, [clave]: valor })); setSimulacion(null); }, simular, encolar, procesar, reintentar }, simulaciones: vistaSimulacionContable(simulacion), resultados,
    movimiento: { campos: opcionesCampos([{ clave: 'movimientoId', etiqueta: 'Movimiento existente de inventario' }, { clave: 'fechaContable', etiqueta: 'Fecha de contabilización (UTC)', tipo: 'datetime-local' }], movimiento), cambiar: (clave: string, valor: string | boolean) => setMovimiento((v) => ({ ...v, [clave]: valor })), solicitar: solicitarMovimiento },
    consulta: { campos: opcionesCampos(camposConsulta, consulta), cambiar: (clave: string, valor: string | boolean) => { setConsulta((v) => ({ ...v, [clave]: valor })); setLibro(null); setPageLibro(1); }, generar: () => consultarLibro(1), exportar, anterior: () => consultarLibro(pageLibro - 1), siguiente: () => consultarLibro(pageLibro + 1), anteriorDeshabilitado: !libro || pageLibro <= 1, siguienteDeshabilitado: !libro || pageLibro * libro.limit >= libro.total, pagina: `Página ${pageLibro} · ${libro?.total || 0} registros`, resumen: libro ? `${libro.libro.nombre} v${libro.libro.version} · ${libro.libro.moneda} · Débitos ${dineroContableCentavos(libro.totales.debitoCentavos)} · Créditos ${dineroContableCentavos(libro.totales.creditoCentavos)}` : '', saldos: libro?.saldosIniciales.map((s) => `${s.cuenta}: ${dineroContableCentavos(s.saldoCentavos)}`).join(' · ') || '', tabla: tablaLibroContable(libro) },
    accionLibro: (id: string) => setModal({ tipo: 'reversa', titulo: 'Reversar mediante un nuevo contra-asiento', id, valores: { fechaContable: ahora() } }),
    actividad: tablasActividadContable(actividad.solicitudes, actividad.auditorias),
    periodoConciliacion, cambiarPeriodoConciliacion: (id: string) => { turnoFiscal.current += 1; setAjustes([]); setPeriodoConciliacion(id); }, periodosConciliacion: detalle.periodos.map((p) => ({ valor: p._id, etiqueta: `${p.codigo} · ${p.estado}` })) };
}
export type ModeloContabilidadIntegral = ReturnType<typeof useContabilidadIntegral>;
