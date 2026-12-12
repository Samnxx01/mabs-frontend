// Convierte la respuesta de un endpoint en filas y columnas tabulables.

export type FilaRespuesta = Record<string, unknown>;

/** Busca el arreglo de registros en la respuesta o en sus propiedades habituales. */
export const extraerFilas = (response: unknown): FilaRespuesta[] => {
  if (Array.isArray(response)) return response as FilaRespuesta[];
  if (!response || typeof response !== 'object') return [];
  const object = response as Record<string, unknown>;
  for (const key of ['data', 'items', 'rows', 'results', 'registros']) {
    if (Array.isArray(object[key])) return object[key] as FilaRespuesta[];
  }
  return [];
};

/** Columnas presentes en las primeras 50 filas, en orden de aparición. */
export const columnasDeFilas = (rows: FilaRespuesta[]): string[] => {
  const keys = new Set<string>();
  rows.slice(0, 50).forEach((row) => Object.keys(row || {}).forEach((key) => keys.add(key)));
  return [...keys];
};

/** Texto de una celda. */
export const textoCelda = (value: unknown): string => {
  if (value == null) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};
