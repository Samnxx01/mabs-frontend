import { type TipoLimiteRegistros, type TipoSecuenciaEmision } from '@/app/services/billingSecuencialService';
import { type FacturacionSoporteDocumentoCatalogo } from '@/app/services/facturacionSoporteDocumentoService';
import { formatDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

import { normalizarClasificacionEmision, type ClasificacionEmision } from '@/app/utils/tiposSecuenciaClasificacion';

/** Tipos, constantes y utilidades de VentaWompiSecuenciaModal, separados del componente y de su hook. */
export type CodigoReferenciaVenta = string;


export const esTipoSecuenciaVenta = (row: DocumentoSoporteTipoConfig): boolean =>
  String(row.dominioSecuencia || '').trim().toUpperCase() === 'VENTA' && row.activo !== false;


export const filtrarTiposSecuenciaVenta = (rows: DocumentoSoporteTipoConfig[]): DocumentoSoporteTipoConfig[] =>
  rows
    .filter(esTipoSecuenciaVenta)
    .sort((a, b) => {
      const labelA = String(a.nombre || a.codigo);
      const labelB = String(b.nombre || b.codigo);
      return labelA.localeCompare(labelB, 'es');
    });


export const etiquetaTipo = (row: Pick<DocumentoSoporteTipoConfig, 'nombre' | 'codigo'>): string =>
  String(row.nombre || row.codigo || '').trim() || 'Sin nombre';


export const etiquetaCatalogo = (row: Pick<FacturacionSoporteDocumentoCatalogo, 'nombre' | 'codigo'>): string =>
  String(row.nombre || row.codigo || '').trim() || 'Sin nombre';


export const validarCodigoRespuestaApi = (
  respuesta: Pick<DocumentoSoporteTipoConfig, 'codigo'> | null | undefined,
  codigoEsperado: string,
  accion: string,
): void => {
  const codigoResp = String(respuesta?.codigo || '').trim().toUpperCase();
  if (codigoResp && codigoResp !== codigoEsperado) {
    throw new Error(`${accion} no coincidió con el tipo seleccionado (${codigoEsperado}).`);
  }
};


export const normalizarTipoLimite = (value: unknown): TipoLimiteRegistros =>
  String(value || '').trim().toUpperCase() === 'SIN_LIMITE' ? 'SIN_LIMITE' : 'CON_LIMITE';


export const normalizarTipoSecuencia = (
  value: unknown,
  opciones: ClasificacionEmision[] = [],
): TipoSecuenciaEmision => (
  normalizarClasificacionEmision(value, opciones) as TipoSecuenciaEmision
);


export const metaDesdeConfig = (row: DocumentoSoporteTipoConfig | null): {
  titulo: string;
  descripcion: string;
  previewLabel: string;
  placeholderPrefijo: string;
} => {
  const nombre = row ? etiquetaTipo(row) : 'Secuencia';
  const prefijo = String(row?.prefijo || '').trim().toUpperCase() || 'DOC';
  const ejemplo = formatDocNumero({ prefijo, padding: row?.padding ?? 6 }, 1);
  return {
    titulo: `Secuencia ${nombre}`,
    descripcion: String(row?.descripcion || '').trim()
      || `Formato ${ejemplo}. La secuencia avanza automáticamente al emitir.`,
    previewLabel: 'Vista previa del próximo documento',
    placeholderPrefijo: prefijo,
  };
};


export const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `wompi-seq-${Date.now()}`;


export const clampSequenceDigits = (value: unknown): number =>
  Math.max(1, Math.min(12, Number(value) || 6));


export const toContadorNoNegativo = (...values: unknown[]): number => {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  }
  return 0;
};


export const capacidadMaximaSecuencia = (padding: number): number =>
  Math.pow(10, clampSequenceDigits(padding)) - 1;


export const derivarPrefijoDesdeCodigo = (codigo: string): string => {
  const segmento = String(codigo || '').split('_').filter(Boolean)[0] || String(codigo || '');
  const prefijo = String(segmento).trim().toUpperCase().slice(0, 6);
  return prefijo || 'DOC';
};


export const defaultConfig = (row?: Partial<DocumentoSoporteTipoConfig>): DocumentoSoporteTipoConfig => {
  const limite = normalizarTipoLimite(row?.tipoLimiteRegistros);
  const maxGuardado = Number(row?.maxRegistrosSecuencia);
  return {
    id: newId(),
    codigo: String(row?.codigo || '').trim().toUpperCase(),
    nombre: row?.nombre ?? '',
    descripcion: row?.descripcion ?? '',
    dominioSecuencia: 'VENTA',
    prefijo: String(row?.prefijo || derivarPrefijoDesdeCodigo(String(row?.codigo || ''))).trim().toUpperCase(),
    padding: clampSequenceDigits(row?.padding ?? 6),
    siguiente: Math.max(0, Number(row?.siguiente) ?? 0),
    tipoSecuencia: normalizarTipoSecuencia(row?.tipoSecuencia),
    tipoLimiteRegistros: limite,
    maxRegistrosSecuencia: Number.isFinite(maxGuardado) && maxGuardado >= 1
      ? Math.floor(maxGuardado)
      : 1000,
    activo: true,
    sincronizacionAutomatica: row?.sincronizacionAutomatica !== false,
  };
};


export type NuevoTipoDraft = {
  codigo: string;
  codigoOriginal: string;
  nombre: string;
  descripcion: string;
  prefijo: string;
  tipoSecuencia: TipoSecuenciaEmision;
  clasificacionEmisionId: string;
};


export const VALOR_NUEVO_TIPO_MODAL = '__nuevo__';


export const blankNuevoTipoDraft = (): NuevoTipoDraft => ({
  codigo: '',
  codigoOriginal: '',
  nombre: '',
  descripcion: '',
  prefijo: '',
  tipoSecuencia: '',
  clasificacionEmisionId: '',
});


export const blankClasificacionDraft = (): { nombre: string; etiqueta: string } => ({
  nombre: '',
  etiqueta: '',
});


export const mergeTiposModalOpciones = (
  enriquecidos: DocumentoSoporteTipoConfig[],
  catalogo: FacturacionSoporteDocumentoCatalogo[],
): DocumentoSoporteTipoConfig[] => {
  const map = new Map<string, DocumentoSoporteTipoConfig>();
  for (const row of enriquecidos) {
    const codigo = String(row.codigo || '').trim().toUpperCase();
    if (codigo) map.set(codigo, row);
  }
  for (const row of catalogo) {
    const codigo = String(row.codigo || '').trim().toUpperCase();
    if (!codigo || map.has(codigo)) continue;
    map.set(codigo, defaultConfig({
      codigo,
      nombre: row.nombre ?? '',
      descripcion: row.descripcion ?? '',
      tipoSecuencia: row.tipoSecuencia ?? undefined,
      clasificacionEmisionId: row.clasificacionEmisionId ?? row.clasificacionEmisionSecuencialId ?? undefined,
    }));
  }
  return [...map.values()].sort((a, b) => etiquetaTipo(a).localeCompare(etiquetaTipo(b), 'es'));
};


export const draftDesdeConfig = (
  row: DocumentoSoporteTipoConfig,
  clasificaciones: ClasificacionEmision[] = [],
): NuevoTipoDraft => {
  const tipoSecuencia = normalizarTipoSecuencia(row.tipoSecuencia, clasificaciones);
  const clasificacionPorId = clasificaciones.find(
    (op) => op.id === Number(row.clasificacionEmisionId),
  );
  const clasificacionPorNombre = clasificaciones.find((op) => op.nombre === tipoSecuencia);
  const clasificacion = clasificacionPorId || clasificacionPorNombre;
  return {
    codigo: String(row.codigo || '').trim().toUpperCase(),
    codigoOriginal: String(row.codigo || '').trim().toUpperCase(),
    nombre: String(row.nombre || '').trim(),
    descripcion: String(row.descripcion || '').trim(),
    prefijo: String(row.prefijo || '').trim().toUpperCase(),
    tipoSecuencia: clasificacion?.nombre || tipoSecuencia,
    clasificacionEmisionId: String(
      row.clasificacionEmisionId || clasificacion?.id || '',
    ).trim(),
  };
};


export type FilaResumenSecuencia = {
  codigo: string;
  nombre: string;
  prefijo: string;
  contador: number;
  proximo: number;
  emisionesBd: number;
  parametrizado: boolean;
  preview: string;
};


export const filaResumenDesdeTipo = (row: DocumentoSoporteTipoConfig): FilaResumenSecuencia => {
  const codigo = String(row.codigo || '').trim().toUpperCase();
  const prefijo = String(row.prefijo || derivarPrefijoDesdeCodigo(codigo)).trim().toUpperCase();
  const padding = clampSequenceDigits(row.padding ?? 6);
  const contador = toContadorNoNegativo(row.secuencia, row.siguiente);
  // El contador refleja el último consecutivo emitido; próximo = contador + 1.
  const proximoConfig = Number(row.proximoConsecutivo);
  const proximo = Number.isFinite(proximoConfig) && proximoConfig >= 0
    ? Math.floor(proximoConfig)
    : contador + 1;
  const emisionesBd = Math.max(0, Number(row.totalRecepciones) || 0);
  return {
    codigo,
    nombre: etiquetaTipo(row),
    prefijo,
    contador,
    proximo,
    emisionesBd,
    parametrizado: Boolean(String(row.billingSecuencialId || '').trim()),
    preview: formatDocNumero({ prefijo, padding }, proximo),
  };
};


export const resolverMaxRegistrosEfectivo = (
  padding: number,
  tipoLimite: TipoLimiteRegistros,
  maxRegistros?: number | null,
): number | null => {
  if (tipoLimite === 'SIN_LIMITE') return null;
  const capPadding = capacidadMaximaSecuencia(padding);
  const maxConfig = Number(maxRegistros);
  if (!Number.isFinite(maxConfig) || maxConfig < 1) return capPadding;
  return Math.min(Math.floor(maxConfig), capPadding);
};


export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
  /** Código de secuencia al abrir (opcional; si no existe se usa el primero disponible). */
  tipoInicial?: CodigoReferenciaVenta;
  codigoRestringido?: CodigoReferenciaVenta;
};
