const CLAVE_AVISO_REDIRECCION = 'mabs_aviso_redireccion';

/** Guarda el motivo de una redireccion que recarga la pagina, para mostrarlo al llegar al inicio. */
export const guardarAvisoRedireccion = (mensaje: string): void => {
  try {
    sessionStorage.setItem(CLAVE_AVISO_REDIRECCION, mensaje);
  } catch {
    /* sessionStorage no disponible: la redireccion igual ocurre */
  }
};

/** Lee y borra el aviso pendiente (una sola vez). */
export const consumirAvisoRedireccion = (): string | null => {
  try {
    const mensaje = sessionStorage.getItem(CLAVE_AVISO_REDIRECCION);
    if (mensaje) sessionStorage.removeItem(CLAVE_AVISO_REDIRECCION);
    return mensaje || null;
  } catch {
    return null;
  }
};
