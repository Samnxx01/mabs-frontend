/**
 * Lectura segura de datos de forma abierta para los servicios de gobernanza.
 *
 * Es el mismo contrato que `comun/objetoAbierto`, mantenido junto al resto de `services/gobernanza/`
 * a propósito: las pruebas de arnés (formulario, proveedores) ejecutan de verdad solo los módulos bajo esa
 * carpeta y sustituyen cualquier otro import por un doble que devuelve `undefined`, lo que falsearía el
 * comportamiento de estos servicios.
 */

/** Objeto de forma abierta; cada valor debe estrecharse antes de usarse. */
export type ObjetoAbierto = Record<string, unknown>;

/** Devuelve el valor como objeto abierto o `{}` si no es un objeto. */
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
