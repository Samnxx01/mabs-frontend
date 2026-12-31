/**
 * @module
 * Regla de base inicial que rige al abrir turno (viene de la política de caja). Funciones puras: texto para el cajero
 * y base sugerida. La validación definitiva la hace el backend al abrir el turno.
 * EN: Opening-cash rule helpers (pure).
 */

/** Respuesta de `GET /api/pos/cajas/{id}/reglas-apertura`. */
export interface ReglaAperturaPos {
  politica: { codigo: string; version: number; nombre: string } | null;
  baseModo: 'LIBRE' | 'FIJA' | 'RANGO' | string;
  baseFija: number | null;
  baseMinima: number | null;
  baseMaxima: number | null;
}

const pesos = (n: number | null | undefined) => `$ ${Number(n ?? 0).toLocaleString('es-CO')}`;

/** Frase que explica la base exigida; null si no hay política o la base es libre. */
export const textoReglaApertura = (regla: ReglaAperturaPos | null): string | null => {
  if (!regla?.politica) return null;
  const origen = `Política ${regla.politica.nombre || regla.politica.codigo} (versión ${regla.politica.version})`;
  if (regla.baseModo === 'FIJA') return `${origen}: la base debe ser exactamente ${pesos(regla.baseFija)}.`;
  if (regla.baseModo === 'RANGO') {
    if (regla.baseMinima !== null && regla.baseMaxima !== null) return `${origen}: la base debe estar entre ${pesos(regla.baseMinima)} y ${pesos(regla.baseMaxima)}.`;
    if (regla.baseMinima !== null) return `${origen}: la base mínima es ${pesos(regla.baseMinima)}.`;
    if (regla.baseMaxima !== null) return `${origen}: la base máxima es ${pesos(regla.baseMaxima)}.`;
  }
  return `${origen}: base libre.`;
};

/**
 * Base que conviene mostrar: la fija si hay valor fijo; la mínima si la actual queda fuera del rango;
 * si no, la que ya escribió el cajero.
 */
export const baseSugerida = (regla: ReglaAperturaPos | null, baseActual: string): string => {
  if (!regla?.politica) return baseActual;
  const actual = Number(baseActual) || 0;
  if (regla.baseModo === 'FIJA' && regla.baseFija !== null) return String(regla.baseFija);
  if (regla.baseModo === 'RANGO') {
    if (regla.baseMinima !== null && actual < regla.baseMinima) return String(regla.baseMinima);
    if (regla.baseMaxima !== null && actual > regla.baseMaxima) return String(regla.baseMaxima);
  }
  return baseActual;
};
