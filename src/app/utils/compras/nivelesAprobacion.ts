/**
 * Reglas puras del editor de niveles de aprobación de devoluciones (sin React, HTTP ni storage).
 * Un nivel = { orden, rolIds, minimoAprobadores }; el orden se recalcula siempre 1..n para que no queden huecos.
 * EN: Pure rules for the approval-levels editor.
 */

/** Nivel de aprobación tal como lo guarda el backend. */
export interface NivelAprobacion {
  orden: number;
  rolIds: string[];
  minimoAprobadores: number;
}

const idTexto = (v: unknown): string => {
  if (v && typeof v === 'object') {
    const o = v as { iud?: unknown; _id?: unknown; id?: unknown };
    return String(o.iud ?? o._id ?? o.id ?? '').trim();
  }
  return v === null || v === undefined ? '' : String(v).trim();
};

/** Recalcula el orden 1..n. */
const reordenar = (niveles: NivelAprobacion[]): NivelAprobacion[] => niveles.map((n, i) => ({ ...n, orden: i + 1 }));

/**
 * Convierte lo recibido (arreglo, texto JSON heredado o vacío) en niveles válidos para el editor.
 * @param valor Valor del campo `niveles` de la regla.
 */
export function normalizarNiveles(valor: unknown): NivelAprobacion[] {
  let lista: unknown = valor;
  if (typeof lista === 'string') {
    try { lista = JSON.parse(lista || '[]'); } catch { lista = []; }
  }
  if (!Array.isArray(lista)) return [];
  const niveles = lista
    .filter((n): n is Record<string, unknown> => Boolean(n) && typeof n === 'object')
    .sort((a, b) => Number(a.orden) - Number(b.orden))
    .map((n) => ({
      orden: Number(n.orden) || 1,
      rolIds: [...new Set((Array.isArray(n.rolIds) ? n.rolIds : []).map(idTexto).filter(Boolean))],
      minimoAprobadores: Math.max(1, Math.floor(Number(n.minimoAprobadores) || 1)),
    }));
  return reordenar(niveles);
}

/** Agrega un nivel vacío al final. */
export const agregarNivel = (niveles: NivelAprobacion[]): NivelAprobacion[] =>
  reordenar([...niveles, { orden: niveles.length + 1, rolIds: [], minimoAprobadores: 1 }]);

/** Quita el nivel de la posición indicada y reordena. */
export const quitarNivel = (niveles: NivelAprobacion[], indice: number): NivelAprobacion[] =>
  reordenar(niveles.filter((_, i) => i !== indice));

/** Marca o desmarca un rol en un nivel. */
export const alternarRolNivel = (niveles: NivelAprobacion[], indice: number, rolId: string): NivelAprobacion[] =>
  niveles.map((n, i) => (i !== indice ? n : {
    ...n,
    rolIds: n.rolIds.includes(rolId) ? n.rolIds.filter((r) => r !== rolId) : [...n.rolIds, rolId],
  }));

/** Cambia el mínimo de aprobadores (entero ≥ 1). */
export const cambiarMinimoNivel = (niveles: NivelAprobacion[], indice: number, valor: string): NivelAprobacion[] =>
  niveles.map((n, i) => (i !== indice ? n : { ...n, minimoAprobadores: Math.max(1, Math.floor(Number(valor) || 1)) }));

/** Marca o desmarca un rol en una lista simple (rol aprobador por defecto). */
export const alternarRol = (rolIds: string[], rolId: string): string[] =>
  (rolIds.includes(rolId) ? rolIds.filter((r) => r !== rolId) : [...rolIds, rolId]);

/**
 * Valida los niveles antes de guardar.
 * @returns Mensaje de error o null si son válidos.
 */
export function validarNiveles(niveles: NivelAprobacion[]): string | null {
  if (!niveles.length) return 'Agregue al menos un nivel de aprobación.';
  const sinRol = niveles.find((n) => !n.rolIds.length);
  if (sinRol) return `El nivel ${sinRol.orden} necesita al menos un rol aprobador.`;
  return null;
}
