/** Convierte las respuestas de los catálogos de perfil en opciones `{ id, label }` para los selectores. */

/** Opción de un selector de catálogo. */
interface Opcion {
  id: string;
  label: string;
}

/** Descarta las filas sin identificador. */
const conId = (opciones: Opcion[]): Opcion[] => opciones.filter((x) => x.id);

/** @param respuesta Respuesta del catálogo de tipos de documento. */
export const opcionesTiposDocumento = (respuesta: any): Opcion[] =>
  conId((respuesta?.tipos ?? []).map((t: any) => ({ id: String(t?.iud || t?._id || ''), label: String(t?.nombreDocumento || t?.tipos || '') })));

/** @param respuesta Respuesta del catálogo de géneros. */
export const opcionesGeneros = (respuesta: any): Opcion[] =>
  conId((respuesta?.generos ?? []).map((g: any) => ({ id: String(g?.id || g?._id || ''), label: String(g?.nombre_genero || '') })));

/** @param respuesta Respuesta del catálogo de nacionalidades. */
export const opcionesNacionalidades = (respuesta: any): Opcion[] =>
  conId((respuesta?.nacionalidades ?? []).map((n: any) => ({ id: String(n?.iud || n?._id || ''), label: String(n?.naciondalidadss || n?.siglaNaciona || '') })));

/** @param respuesta Respuesta del catálogo de prefijos telefónicos. */
export const opcionesPrefijos = (respuesta: any): Opcion[] =>
  conId((respuesta?.prefijos ?? []).map((p: any) => ({ id: String(p?.iud || p?._id || ''), label: String(p?.prefijoTelefonicoPais || '') })));
