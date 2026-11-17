/**
 * Ofuscación de ids para cualquier salida a consola: se ve el inicio y el final (suficiente para distinguir
 * un registro de otro) y el resto se oculta. Detecta ObjectId (24 hex) y UUID por su valor, no por el nombre
 * del campo, así no depende de cómo se llame la propiedad.
 */
const ENCRYPTED_PUBLIC_ID = /^pid2_[A-Za-z0-9_-]{38}$/;
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export const esIdOfuscable = (valor: unknown): valor is string =>
  typeof valor === 'string' && (ENCRYPTED_PUBLIC_ID.test(valor) || OBJECT_ID.test(valor) || UUID.test(valor));

export const ofuscarId = (valor: string): string => `${valor.slice(0, 3)}…${valor.slice(-3)}`;

/** Copia profunda con todos los ids ofuscados; el resto de valores queda igual. */
export const ofuscarIdsEn = <T>(valor: T, profundidad = 0): T => {
  if (profundidad > 8) return valor;
  if (esIdOfuscable(valor)) return ofuscarId(valor) as unknown as T;
  if (Array.isArray(valor)) return valor.map((item) => ofuscarIdsEn(item, profundidad + 1)) as unknown as T;
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).map(([clave, item]) => [clave, ofuscarIdsEn(item, profundidad + 1)]),
    ) as unknown as T;
  }
  return valor;
};
