import type { CuentaContable, ParametroContable, PeriodoContable, TablaVistaContable, SimulacionContable, LibroGenerado, SolicitudContable } from './contabilidadTipos';

/** Modelos de vista: formato, decisiones de estado y totales quedan fuera de JSX. */
export function dineroContableCentavos(valor: string | number): string {
  const n = BigInt(String(valor)); const signo = n < 0n ? '-' : ''; const a = n < 0n ? -n : n;
  return `${signo}${(a / 100n).toLocaleString('es-CO')},${String(a % 100n).padStart(2, '0')}`;
}
const fecha = (v: string) => new Date(v).toLocaleString('es-CO');
export function tablaCuentasContables(rows: CuentaContable[]): TablaVistaContable {
  return { columnas: ['Código', 'Nombre', 'Naturaleza', 'Nivel', 'Movimientos', 'Estado'], filas: rows.map((r) => ({ id: r._id, celdas: [r.codigo, r.nombre, r.naturaleza, String(r.nivel), r.permiteMovimientos ? 'Sí' : 'Agrupadora', r.activo ? 'Activa' : 'Inactiva'], acciones: [{ clave: 'editar', etiqueta: 'Editar' }] })) };
}
export function tablaParametrosContables(rows: ParametroContable[]): TablaVistaContable {
  return { columnas: ['Tipo', 'Código', 'Nombre', 'Versión', 'Estado', 'Desde', 'Hasta'], filas: rows.map((r) => ({ id: r._id, celdas: [r.tipo, r.codigo, r.nombre, String(r.version), r.estado, fecha(r.vigenteDesde), r.vigenteHasta ? fecha(r.vigenteHasta) : 'Abierta'], acciones: [
    { clave: 'clonar', etiqueta: 'Nueva versión' }, ...(r.tipo === 'REGLA' ? [{ clave: 'simular', etiqueta: 'Simular' }] : []), ...(r.estado === 'BORRADOR' ? [{ clave: 'aprobar', etiqueta: 'Aprobar' }] : []),
    ...(!r.vigenteHasta && r.estado !== 'RETIRADO' ? [{ clave: 'retirar', etiqueta: 'Desactivar' }] : [])] })) };
}
export function tablaPeriodosContables(rows: PeriodoContable[]): TablaVistaContable {
  const cambios: Record<string, { clave: string; etiqueta: string }[]> = {
    OPEN: [{ clave: 'estado:PRE_CLOSING', etiqueta: 'Preparar cierre' }], REOPENED: [{ clave: 'estado:PRE_CLOSING', etiqueta: 'Preparar cierre' }],
    PRE_CLOSING: [{ clave: 'estado:CLOSED', etiqueta: 'Cerrar' }, { clave: 'estado:REOPENED', etiqueta: 'Reabrir' }],
    CLOSED: [{ clave: 'estado:LOCKED', etiqueta: 'Bloquear' }, { clave: 'estado:REOPENED', etiqueta: 'Reabrir' }], LOCKED: [],
  };
  return { columnas: ['Periodo', 'Desde', 'Hasta exclusivo', 'Estado', 'Controles', 'Evidencia de cierre'], filas: rows.map((r) => ({ id: r._id,
    celdas: [r.codigo, fecha(r.desde), fecha(r.hasta), r.estado, r.controles.map((c) => `${c.codigo}: ${c.conforme ? 'conforme' : 'pendiente'}`).join(' · ') || 'Sin controles', r.evidenciaCierre ? 'Registrada' : 'Sin cierre'],
    acciones: [...(['OPEN', 'REOPENED', 'PRE_CLOSING'].includes(r.estado) ? [{ clave: 'control', etiqueta: 'Registrar control' }] : []), ...(cambios[r.estado] || [])] })) };
}
export function tablaConciliacionContable(rows: Record<string, unknown>[]): TablaVistaContable {
  return { columnas: ['Tipo', 'Concepto', 'Cuenta', 'Contable', 'Fiscal', 'Diferencia', 'Justificación', 'Fundamento'], filas: rows.map((r) => ({ id: String(r._id), celdas: [String(r.tipo), String(r.concepto), String(r.cuentaCodigo), dineroContableCentavos(String(r.valorContableCentavos)), dineroContableCentavos(String(r.valorFiscalCentavos)), dineroContableCentavos(String(r.diferenciaCentavos)), String(r.justificacion), String(r.fundamentoNormativo)], acciones: [] })) };
}
export function vistaSimulacionContable(resultado: SimulacionContable | null) {
  if (!resultado) return [];
  return resultado.planes.map((plan) => ({ titulo: `${plan.regla.codigo} · versión ${plan.regla.version}`, total: dineroContableCentavos(plan.totalCentavos), libros: plan.libros.map((l) => `${l.codigo} v${l.version}`).join(', ') || 'Sin libros asociados', tributos: plan.tributos.map((t) => `${t.codigo} · ${t.tratamiento}: ${dineroContableCentavos(t.valorFuncionalCentavos)}`).join(' · '),
    tabla: { columnas: ['Cuenta', 'Nombre', 'Débito', 'Crédito', 'Tercero', 'Centro de costos', 'Sucursal'], filas: plan.lineas.map((l, i) => ({ id: String(i), celdas: [l.cuenta, l.cuentaNombre, dineroContableCentavos(l.debito), dineroContableCentavos(l.credito), l.terceroId || '—', l.centroCostos || '—', l.sucursal || '—'], acciones: [] })) } as TablaVistaContable }));
}
export function tablaLibroContable(resultado: LibroGenerado | null): TablaVistaContable {
  if (!resultado) return { columnas: [], filas: [] };
  const disponibles = resultado.libro.agrupacion === 'DETALLE' ? ['fecha', 'comprobante', 'periodo', 'cuenta', 'terceroId', 'centroCostos', 'sucursal', 'debitoCentavos', 'creditoCentavos'] : ['grupo', 'debitoCentavos', 'creditoCentavos', 'saldoCentavos'];
  const columnas = resultado.libro.columnas.length ? resultado.libro.columnas.filter((k) => disponibles.includes(k)) : disponibles;
  return { columnas, filas: resultado.data.map((r, i) => ({ id: String(r.asientoId || i), celdas: columnas.map((k) => r[k] == null ? '—' : k.endsWith('Centavos') ? dineroContableCentavos(String(r[k])) : k === 'fecha' ? fecha(String(r[k])) : String(r[k])), acciones: r.asientoId ? [{ clave: 'reversar', etiqueta: 'Reversar asiento' }] : [] })) };
}
/** Actividad reciente: las causas de bloqueo sobreviven al estado local del formulario. */
export function tablasActividadContable(solicitudes: SolicitudContable[], auditorias: Record<string, unknown>[]) {
  return { solicitudes: { columnas: ['Hecho', 'Módulo', 'Evento', 'Estado', 'Motivo'], filas: solicitudes.map((r) => ({ id: r._id, celdas: [r.payload?.hechoId || '—', r.payload?.modulo || '—', r.payload?.evento || '—', r.status, r.lastError || '—'], acciones: ['blocked', 'failed'].includes(r.status) ? [{ clave: 'reintentar', etiqueta: 'Preparar reintento' }] : [] })) },
    auditorias: { columnas: ['Fecha', 'Acción', 'Recurso', 'Usuario'], filas: auditorias.map((r) => ({ id: String(r._id), celdas: [fecha(String(r.createdAt)), String(r.accion), String(r.entidadId), String(r.usuarioId)], acciones: [] })) } };
}
