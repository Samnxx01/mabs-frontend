/**
 * Decide cómo cambia la contraseña provisional: un referido provisional (no invitado de Pipeline B) usa el enlace de
 * referido; el resto, la cuenta de cliente.
 */
export interface UsuarioProvisional { correo?: string; provisional?: boolean; rol?: string; role?: string; }

/** Usuario guardado en el navegador. @throws si no hay información del usuario. */
export function leerUsuarioGuardado(): UsuarioProvisional {
  const json = localStorage.getItem('user');
  if (!json) throw new Error('No se encontró información del usuario');
  return JSON.parse(json) as UsuarioProvisional;
}

export function prepararCambioProvisional(user: UsuarioProvisional, token: string, password: string) {
  const rol = String(user.rol || user.role || '').trim().toUpperCase();
  const esProvisionalReferido = user.provisional === true && rol !== 'INVITADO';
  return {
    esProvisionalReferido,
    endpoint: esProvisionalReferido ? `/api/referido/enlaceVer/${token}` : '/api/terceros/cuenta-cliente/activar-password',
    body: esProvisionalReferido ? { correo: user.correo, password } : { password },
  };
}
