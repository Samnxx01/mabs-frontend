/**
 * Utilidades para leer datos de forma abierta (respuestas de la API, filas, nodos de árbol)
 * sin recurrir a `any`. Solo lectura: nunca lanzan ni mutan el valor recibido.
 */

/** Objeto de forma abierta; cada valor debe estrecharse antes de usarse. */
export type ObjetoAbierto = Record<string, unknown>;

/** Devuelve el valor como objeto abierto o `{}` si no es un objeto (equivale al `?.` sobre `any`). */
export const comoObjeto = (valor: unknown): ObjetoAbierto =>
  valor !== null && typeof valor === 'object' ? (valor as ObjetoAbierto) : {};

/** Devuelve el valor como lista de elementos desconocidos o `[]` si no es un arreglo. */
export const comoLista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

/** Lee una propiedad anidada (`a.b.c`) de forma segura; `undefined` si algún tramo no es un objeto. */
export const leerProp = (valor: unknown, ...ruta: string[]): unknown => {
  let actual: unknown = valor;
  for (const clave of ruta) {
    if (actual === null || actual === undefined || (typeof actual !== 'object' && typeof actual !== 'function')) {
      return undefined;
    }
    actual = (actual as ObjetoAbierto)[clave];
  }
  return actual;
};

/** Mensaje legible de un valor capturado en `catch`, o `respaldo` si no trae mensaje. */
export const mensajeDeError = (error: unknown, respaldo = ''): string => {
  if (error instanceof Error && error.message) return error.message;
  const mensaje = leerProp(error, 'message');
  return typeof mensaje === 'string' && mensaje ? mensaje : respaldo;
};
