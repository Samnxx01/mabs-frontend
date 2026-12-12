// Reglas puras para relacionar estados de flujo con un tipo de movimiento (INVENTORY_LEDGER):
// normalización de ids, armado de payloads y validaciones. Sin React ni HTTP.
import type {
  EstadoOrdenCompraConfig,
  InventarioCausalAjuste,
  InventarioTipoMovimiento,
  TipoMovimientoEstadoRelacion,
} from '@/app/services/inventarioService';

/** Id de un estado, venga como documento o como cadena. Devuelve '' si no hay. */
export const estadoId = (estado: EstadoOrdenCompraConfig | string | null | undefined): string => (
  typeof estado === 'string' ? estado : String(estado?._id || estado?.iud || '')
);

/** Valida el borrador de la relación. Devuelve el mensaje de error o null si es válido. */
export const errorRelacion = (borrador: EstadoOrdenCompraConfig): string | null => {
  if (!borrador.codigo) return 'Seleccione un estado.';
  if (!borrador.causalIds?.length) return 'Seleccione al menos una causal.';
  return null;
};

/**
 * Aplica el borrador a la lista de estados. Si el borrador es estado inicial, retira sus causales
 * de los demás estados (una causal solo puede tener un inicial).
 */
export const aplicarRelacionAEstados = (
  rows: EstadoOrdenCompraConfig[],
  borrador: EstadoOrdenCompraConfig,
): EstadoOrdenCompraConfig[] => rows.map((row) => {
  const causalIds = borrador.causalIds || [];
  if (borrador.esEstadoInicial && row.codigo !== borrador.codigo && causalIds.some((causalId) => row.causalIds?.includes(causalId))) {
    return { ...row, causalIds: (row.causalIds || []).filter((causalId) => !causalIds.includes(causalId)) };
  }
  return row.codigo === borrador.codigo ? { ...row, ...borrador } : row;
});

/** Combina el catálogo guardado (con ids) con los datos locales de cada estado, conservando los ids del servidor. */
export const estadosConIds = (
  catalogoGuardado: EstadoOrdenCompraConfig[],
  locales: EstadoOrdenCompraConfig[],
): EstadoOrdenCompraConfig[] => catalogoGuardado.map((estado) => ({
  ...estado,
  ...(locales.find((row) => row.codigo === estado.codigo) || {}),
  _id: estado._id,
  iud: estado.iud,
}));

/**
 * Agrupa las causales seleccionadas por el tipo de movimiento al que pertenecen.
 * Lanza si alguna causal no tiene tipo configurado.
 */
export const agruparCausalesPorTipo = (
  causalIdsSeleccionadas: string[],
  causales: InventarioCausalAjuste[],
  tiposMovimiento: InventarioTipoMovimiento[],
): Map<string, string[]> => {
  const causalesPorTipo = new Map<string, string[]>();
  for (const causalId of causalIdsSeleccionadas) {
    const causal = causales.find((item) => String(item._id || item.iud || '') === causalId);
    const referencia = causal?.tipoMovimientoId;
    const referenciaCruda = typeof referencia === 'string'
      ? referencia
      : String(referencia?._id || referencia?.iud || causal?.tipoMovimientoReferenciaId || '');
    const tipoCatalogo = tiposMovimiento.find((tipo) => (
      String(tipo.iud || tipo._id || '') === referenciaCruda
      || String(tipo.iud || tipo._id || '') === String(causal?.tipoMovimientoReferenciaId || '')
    ));
    const tipoIdCausal = String(tipoCatalogo?.iud || tipoCatalogo?._id || referenciaCruda || '');
    if (!tipoIdCausal) throw new Error(`La causal ${causal?.nombre || causalId} no tiene tipo de movimiento configurado.`);
    causalesPorTipo.set(tipoIdCausal, [...(causalesPorTipo.get(tipoIdCausal) || []), causalId]);
  }
  return causalesPorTipo;
};

/**
 * Payload de relaciones de un tipo de movimiento: conserva las existentes (salvo la del estado actual)
 * y añade la del borrador.
 */
export const relacionesConEstadoActual = ({ existentes, borrador, estadoActual, destino, causalIds }: {
  existentes: TipoMovimientoEstadoRelacion[];
  borrador: EstadoOrdenCompraConfig;
  estadoActual: EstadoOrdenCompraConfig;
  destino: EstadoOrdenCompraConfig | null | undefined;
  causalIds: string[];
}): TipoMovimientoEstadoRelacion[] => {
  const actualId = estadoId(estadoActual);
  const normalizadas = existentes.map((item) => ({
    tipoEstadoId: estadoId(item.tipoEstadoId),
    causalIds: (item.causalIds || []).map((causal) => typeof causal === 'string' ? causal : String(causal._id || causal.iud || '')),
    esInicial: item.esInicial === true,
    permiteEditar: item.permiteEditar === true,
    permiteConfirmar: item.permiteConfirmar === true,
    estadoDestinoId: estadoId(item.estadoDestinoId),
    aplicaKardex: item.aplicaKardex === true,
    generaComprobanteContable: item.generaComprobanteContable === true,
    activo: item.activo !== false,
  }));
  const sinActual = normalizadas
    .filter((item) => item.tipoEstadoId !== actualId)
    .map((item) => borrador.esEstadoInicial
      ? { ...item, causalIds: item.causalIds.filter((id) => !causalIds.includes(id)) }
      : item);
  return [...sinActual, {
    tipoEstadoId: actualId,
    causalIds,
    esInicial: borrador.esEstadoInicial === true,
    permiteEditar: borrador.permiteEditarOrden === true,
    permiteConfirmar: borrador.permiteConfirmarOrden === true,
    estadoDestinoId: destino ? estadoId(destino) : null,
    aplicaKardex: borrador.aplicaKardex === true,
    generaComprobanteContable: borrador.generaComprobanteContable === true,
    activo: true,
  }];
};

/** Opciones del multiselector de causales, indicando el tipo actual cuando la causal pertenece a otro. */
export const opcionesCausales = (
  causales: InventarioCausalAjuste[],
  tiposMovimiento: InventarioTipoMovimiento[],
  tipoMovimientoId: string,
): Array<{ value: string; label: string; hint: string | undefined }> => causales
  .filter((causal) => causal.estado)
  .map((causal) => {
    const relacionado = typeof causal.tipoMovimientoId === 'string'
      ? causal.tipoMovimientoId
      : String(causal.tipoMovimientoId?._id || causal.tipoMovimientoId?.iud || causal.tipoMovimientoReferenciaId || '');
    const id = String(causal._id || causal.iud || '');
    const tipoActual = causal.tipoMovimiento?.codigo || tiposMovimiento.find((tipo) => String(tipo._id || tipo.iud || '') === relacionado)?.codigo;
    return {
      value: id,
      label: `${causal.nombre} (${causal.codigo})`,
      hint: relacionado && relacionado !== tipoMovimientoId ? `tipo actual: ${tipoActual || 'otro'}` : undefined,
    };
  })
  .filter((opcion) => Boolean(opcion.value));
