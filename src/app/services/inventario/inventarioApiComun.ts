/**
 * Utilidades compartidas por las partes del servicio de inventario: query string y lectura de listas.
 */

export const buildQuery = (params: Record<string, string | number | undefined | null>): string => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `?${text}` : '';
};

/** Respuestas `{ ok, data }`; si `data` no es arreglo, devuelve `[]` para no romper `.length` / `.map` en UI. */
export const listaDesdeResp = <T>(resp: unknown): T[] => {
  if (!resp || typeof resp !== 'object') return [];
  const d = (resp as { data?: unknown }).data;
  return Array.isArray(d) ? (d as T[]) : [];
};
