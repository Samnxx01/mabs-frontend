/**
 * Reglas puras de la edición de usuarios: reconocer la propia cuenta (su rol no se cambia desde la interfaz),
 * enviar solo lo que la pantalla cambió y mostrar el motivo del rechazo del servidor.
 */

type Cuenta = { iud?: unknown; _id?: unknown; id?: unknown; correo?: unknown; email?: unknown } | null | undefined;

const ids = (cuenta: Cuenta): string[] => [cuenta?.iud, cuenta?._id, cuenta?.id]
  .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
  .map((v) => v.trim());

const correo = (cuenta: Cuenta): string => String(cuenta?.correo || cuenta?.email || '').trim().toLowerCase();

/**
 * true si la fila editada es la cuenta de la sesión. Compara cualquier id y, como las listas pueden traer formatos
 * de id distintos, también el correo (único por usuario).
 */
export const esCuentaPropia = (sesion: unknown, usuario: unknown): boolean => {
  const a = sesion as Cuenta;
  const b = usuario as Cuenta;
  const idsSesion = ids(a);
  if (ids(b).some((id) => idsSesion.includes(id))) return true;
  return correo(a) !== '' && correo(a) === correo(b);
};

/**
 * Campos del formulario que difieren de su valor inicial. Los vacíos no se envían (significan «no cambiar»).
 * @param form Borrador actual.
 * @param inicial Valores con los que se abrió el formulario.
 */
export const camposCambiados = (
  form: Record<string, string>,
  inicial: Record<string, string>,
): Record<string, string> => Object.fromEntries(
  Object.entries(form).filter(([campo, valor]) => valor !== '' && valor !== (inicial[campo] ?? '')),
);

/** Motivo del rechazo tal como lo envió el servidor, sin el prefijo `[status]` que agrega el cliente HTTP. */
export const motivoDelError = (error: unknown, porDefecto: string): string =>
  String((error as { message?: unknown } | null | undefined)?.message || '').replace(/^\[\d+\]\s*/, '') || porDefecto;
