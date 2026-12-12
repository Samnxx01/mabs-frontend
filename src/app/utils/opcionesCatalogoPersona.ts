/** Convierte las respuestas de los catálogos de perfil en opciones `{ id, label }` para los selectores. */

/** Opción de un selector de catálogo. */
interface Opcion {
  id: string;
  label: string;
}

/** Fila de catálogo tal como llega del servidor (los campos varían por catálogo y pueden faltar). */
type FilaCatalogo = Record<string, unknown> | null | undefined;

/** Descarta las filas sin identificador. */
const conId = (opciones: Opcion[]): Opcion[] => opciones.filter((x) => x.id);

/** @param respuesta Respuesta del catálogo de tipos de documento. */
export const opcionesTiposDocumento = (respuesta: unknown): Opcion[] =>
  conId(((respuesta as Record<string, FilaCatalogo[] | undefined> | null | undefined)?.tipos ?? []).map((t) => ({ id: String(t?.iud || t?._id || ''), label: String(t?.nombreDocumento || t?.tipos || '') })));

/** @param respuesta Respuesta del catálogo de géneros. */
export const opcionesGeneros = (respuesta: unknown): Opcion[] =>
  conId(((respuesta as Record<string, FilaCatalogo[] | undefined> | null | undefined)?.generos ?? []).map((g) => ({ id: String(g?.id || g?._id || ''), label: String(g?.nombre_genero || '') })));

/** @param respuesta Respuesta del catálogo de nacionalidades. */
export const opcionesNacionalidades = (respuesta: unknown): Opcion[] =>
  conId(((respuesta as Record<string, FilaCatalogo[] | undefined> | null | undefined)?.nacionalidades ?? []).map((n) => ({ id: String(n?.iud || n?._id || ''), label: String(n?.naciondalidadss || n?.siglaNaciona || '') })));

/** @param respuesta Respuesta del catálogo de prefijos telefónicos. */
export const opcionesPrefijos = (respuesta: unknown): Opcion[] =>
  conId(((respuesta as Record<string, FilaCatalogo[] | undefined> | null | undefined)?.prefijos ?? []).map((p) => ({ id: String(p?.iud || p?._id || ''), label: String(p?.prefijoTelefonicoPais || '') })));
