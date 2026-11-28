/**
 * @module
 * Numeración de documentos soporte (prefijo + consecutivo). Movida tal cual desde InventarioDocumentoSoporteConfigModal.
 * Funciones puras.
 */

/** Campos de un tipo de documento soporte que intervienen en la numeración. */
export type TipoNumeracion = {
  codigo: string;
  prefijo: string;
  padding: number;
  siguiente: number;
  activo: boolean;
};

/** Dígitos del consecutivo, entre 1 y 12 (6 si no es válido). */
export const clampSequenceDigits = (value: unknown): number => Math.max(1, Math.min(12, Number(value) || 6));

/** Número con formato PREFIJO-000001. */
export const formatDocNumero = (cfg: Pick<TipoNumeracion, 'prefijo' | 'padding'>, n: number): string => {
  const pref = String(cfg.prefijo || '').trim();
  const pad = clampSequenceDigits(cfg.padding);
  const num = Math.max(0, Number(n) || 0);
  return `${pref}-${String(num).padStart(pad, '0')}`;
};

/** Etiqueta de un tipo con su siguiente número. */
export const labelDocumentoSoporte = (tipo: Pick<TipoNumeracion, 'codigo' | 'prefijo' | 'padding' | 'siguiente'>): string =>
  `${tipo.codigo} · ${formatDocNumero(tipo, tipo.siguiente)}`;

/** Siguiente número del código (prefiere el tipo activo), sin consumirlo. */
export const nextDocNumero = <T extends TipoNumeracion>(
  codigo: string,
  rows: T[],
): { numero: string; tipo: T | null } => {
  const all = Array.isArray(rows) ? rows : [];
  const tipo = all.find((t) => t.codigo === codigo && t.activo) ?? all.find((t) => t.codigo === codigo) ?? null;
  if (!tipo) return { numero: '', tipo: null };
  return { numero: formatDocNumero(tipo, tipo.siguiente), tipo };
};

/** Devuelve el número actual y una copia de las filas con el consecutivo avanzado. */
export const consumeDocNumero = <T extends TipoNumeracion>(
  codigo: string,
  rows: T[],
): { numero: string; rows: T[] } => {
  const all = Array.isArray(rows) ? rows.map((row) => ({ ...row })) : [];
  const idx = all.findIndex((t) => t.codigo === codigo);
  if (idx < 0) return { numero: '', rows: all };
  const tipo = all[idx];
  const numero = formatDocNumero(tipo, tipo.siguiente);
  all[idx] = { ...tipo, siguiente: Math.max(1, Number(tipo.siguiente || 1)) + 1 };
  return { numero, rows: all };
};
