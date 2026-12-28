/**
 * Reglas puras de la selección de resoluciones consultadas en la DIAN (GetNumberingRange) antes de importarlas.
 * Sin React, HTTP ni almacenamiento. La regla real (duplicados, ambiente, clave técnica) la decide el backend.
 * EN: Pure selection rules for DIAN-queried numbering resolutions before import.
 */

/** Ambientes que se pueden consultar (QA = HABILITACION). EN: Queryable environments. */
export type AmbienteDian = 'PRODUCCION' | 'HABILITACION';

/** Opciones del selector de ambiente. EN: Environment selector options. */
export const AMBIENTES_CONSULTA_DIAN: ReadonlyArray<{ valor: AmbienteDian; etiqueta: string }> = [
  { valor: 'PRODUCCION', etiqueta: 'Producción' },
  { valor: 'HABILITACION', etiqueta: 'QA (habilitación)' },
];

/** Rango devuelto por el backend (sin clave técnica). EN: Range as returned by the backend (no technical key). */
export interface RangoDian {
  id: string;
  numeroResolucion: string;
  fechaResolucion: string;
  prefijo: string;
  rangoDesde: number;
  rangoHasta: number;
  vigenciaDesde: string;
  vigenciaHasta: string;
  ambiente: AmbienteDian;
  claveTecnicaDisponible: boolean;
  yaRegistrada: boolean;
  registradaComo: string | null;
}

/** Selección por id de rango: tipo de documento elegido. EN: Selection by range id. */
export type SeleccionRangos = Record<string, { marcado: boolean; tipoDocumento: string }>;

/** Tipo de documento por defecto de un rango (la DIAN no lo informa): factura de venta. EN: Default document type. */
export const TIPO_POR_DEFECTO = 'FACTURA_VENTA';

/**
 * Selección inicial: nada marcado, cada rango con el tipo por defecto.
 * EN: Initial selection: nothing checked.
 */
export function seleccionInicial(rangos: RangoDian[]): SeleccionRangos {
  return Object.fromEntries(rangos.map((r) => [r.id, { marcado: false, tipoDocumento: TIPO_POR_DEFECTO }]));
}

/**
 * Marca o desmarca un rango; los ya registrados no se pueden marcar.
 * EN: Toggles a range; already registered ranges cannot be checked.
 */
export function alternarRango(sel: SeleccionRangos, rango: RangoDian): SeleccionRangos {
  if (rango.yaRegistrada) return sel;
  const actual = sel[rango.id] ?? { marcado: false, tipoDocumento: TIPO_POR_DEFECTO };
  return { ...sel, [rango.id]: { ...actual, marcado: !actual.marcado } };
}

/** Cambia el tipo de documento de un rango. EN: Changes a range document type. */
export function cambiarTipoRango(sel: SeleccionRangos, id: string, tipoDocumento: string): SeleccionRangos {
  const actual = sel[id] ?? { marcado: false, tipoDocumento: TIPO_POR_DEFECTO };
  return { ...sel, [id]: { ...actual, tipoDocumento } };
}

/** Marca todos los importables, o desmarca todos si ya estaban todos marcados. EN: Select all / none. */
export function alternarTodos(sel: SeleccionRangos, rangos: RangoDian[]): SeleccionRangos {
  const importables = rangos.filter((r) => !r.yaRegistrada);
  const todos = importables.length > 0 && importables.every((r) => sel[r.id]?.marcado);
  const nueva = { ...sel };
  for (const r of importables) nueva[r.id] = { ...(sel[r.id] ?? { tipoDocumento: TIPO_POR_DEFECTO }), marcado: !todos };
  return nueva;
}

/**
 * Cuerpo de la importación: solo id y tipo de los rangos marcados que no estén registrados.
 * EN: Import body items: id and type of checked, non-registered ranges.
 */
export function armarSeleccion(sel: SeleccionRangos, rangos: RangoDian[]): Array<{ id: string; tipoDocumento: string }> {
  return rangos
    .filter((r) => !r.yaRegistrada && sel[r.id]?.marcado)
    .map((r) => ({ id: r.id, tipoDocumento: sel[r.id].tipoDocumento }));
}

/** Motivos de omisión con texto visible. EN: Visible omission reasons. */
const MOTIVOS: Record<string, string> = {
  YA_REGISTRADA: 'ya estaba registrada',
  NO_DEVUELTA_POR_DIAN: 'la DIAN ya no la devolvió',
  REPETIDA_EN_SELECCION: 'estaba repetida en la selección',
};

/**
 * Mensaje de resultado de la importación.
 * EN: Import result message.
 */
export function textoResultadoImportacion(r: { importadas: number; omitidas: Array<{ id: string; motivo: string }> }): string {
  const partes = [r.importadas === 1 ? '1 resolución importada' : `${r.importadas} resoluciones importadas`];
  if (r.importadas > 0) partes.push('quedan inactivas: actívelas y enlace su secuencia antes de emitir');
  for (const o of r.omitidas) partes.push(`${o.id.split('|').slice(0, 2).join(' ')} omitida: ${MOTIVOS[o.motivo] ?? o.motivo}`);
  return `${partes.join('. ')}.`;
}
